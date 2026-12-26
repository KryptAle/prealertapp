//! Capa de persistencia: esquema SQLite, guardado con detección de cambios y
//! lectura reconstruyendo el documento que consume la interfaz.
//!
//! Decisiones pensadas para la sincronización futura (fase 3):
//! - identidad estable (`id` uuid) separada del código visible (`code`);
//! - `updated_at` + `updated_seq` solo cambian cuando el registro cambia de
//!   verdad, gracias a una huella (`fingerprint`) por fila;
//! - los borrados son tumbas (`deleted = 1`), nunca `DELETE`, para que no
//!   resuciten al fusionar con otro dispositivo;
//! - las imágenes viven fuera, en blobs direccionados por contenido.

use crate::blobs;
use crate::model::{AppStateDoc, Direccion, Envio, Fila, Marketplace, Producto, VolumenDetalle};
use crate::sync::{
    self, DireccionRow, Entity, EnvioRow, FilaRow, MarketplaceRow, MergeReport, ProductoRow, RemoteOp,
};
use crate::{Result};
use chrono::{SecondsFormat, Utc};
use rusqlite::{params, Connection, OptionalExtension};
use serde::Serialize;
use sha2::{Digest, Sha256};
use std::collections::{HashMap, HashSet};
use std::path::Path;

const SCHEMA: &str = r#"
CREATE TABLE IF NOT EXISTS meta (
    key        TEXT PRIMARY KEY,
    value      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS blobs (
    hash       TEXT PRIMARY KEY,
    mime       TEXT NOT NULL,
    bytes      INTEGER NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS envios (
    id              TEXT PRIMARY KEY,
    code            TEXT NOT NULL,
    tracking        TEXT NOT NULL DEFAULT '',
    guia_casillero  TEXT NOT NULL DEFAULT '',
    casillero       TEXT NOT NULL DEFAULT 'Sin registrar',
    tienda          TEXT NOT NULL DEFAULT 'Sin registrar',
    tipo            TEXT NOT NULL DEFAULT 'Sin definir',
    fecha_pedido    TEXT NOT NULL DEFAULT '',
    fecha_casillero TEXT NOT NULL DEFAULT '',
    fecha_envio     TEXT NOT NULL DEFAULT '',
    fecha_entrega   TEXT NOT NULL DEFAULT '',
    peso            REAL,
    volumen         REAL,
    costo_usd       REAL,
    tasa_bcv        REAL,
    tasa_usdt       REAL,
    notas           TEXT NOT NULL DEFAULT '',
    prealertado     INTEGER NOT NULL DEFAULT 0,
    prealerta_fecha TEXT NOT NULL DEFAULT '',
    archivado       INTEGER NOT NULL DEFAULT 0,
    eliminado_en    TEXT NOT NULL DEFAULT '',
    fingerprint     TEXT NOT NULL DEFAULT '',
    updated_at      TEXT NOT NULL DEFAULT '',
    updated_seq     INTEGER NOT NULL DEFAULT 0,
    deleted         INTEGER NOT NULL DEFAULT 0,
    fecha_tasa      TEXT NOT NULL DEFAULT '',
    volumen_detalle TEXT,
    trackings_consolidados TEXT NOT NULL DEFAULT '[]',
    consolidado_en  TEXT NOT NULL DEFAULT '',
    pagado          INTEGER NOT NULL DEFAULT 0,
    pago_referencia TEXT NOT NULL DEFAULT '',
    pago_captura    TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS productos (
    id          TEXT PRIMARY KEY,
    envio_id    TEXT NOT NULL,
    nombre      TEXT NOT NULL DEFAULT '',
    valor       REAL,
    cant        REAL,
    venta       REAL,
    estado_llegada TEXT NOT NULL DEFAULT '',
    orden       INTEGER NOT NULL DEFAULT 0,
    imagen_hash TEXT,
    fingerprint TEXT NOT NULL DEFAULT '',
    updated_at  TEXT NOT NULL DEFAULT '',
    updated_seq INTEGER NOT NULL DEFAULT 0,
    deleted     INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS direcciones (
    id          TEXT PRIMARY KEY,
    nombre      TEXT NOT NULL DEFAULT '',
    subtitulo   TEXT NOT NULL DEFAULT '',
    orden       INTEGER NOT NULL DEFAULT 0,
    fingerprint TEXT NOT NULL DEFAULT '',
    updated_at  TEXT NOT NULL DEFAULT '',
    updated_seq INTEGER NOT NULL DEFAULT 0,
    deleted     INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS marketplaces (
    id          TEXT PRIMARY KEY,
    nombre      TEXT NOT NULL DEFAULT '',
    pais        TEXT NOT NULL DEFAULT '',
    orden       INTEGER NOT NULL DEFAULT 0,
    fingerprint TEXT NOT NULL DEFAULT '',
    updated_at  TEXT NOT NULL DEFAULT '',
    updated_seq INTEGER NOT NULL DEFAULT 0,
    deleted     INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS direccion_filas (
    id          TEXT PRIMARY KEY,
    dir_id      TEXT NOT NULL,
    k           TEXT NOT NULL DEFAULT '',
    v           TEXT NOT NULL DEFAULT '',
    orden       INTEGER NOT NULL DEFAULT 0,
    fingerprint TEXT NOT NULL DEFAULT '',
    updated_at  TEXT NOT NULL DEFAULT '',
    updated_seq INTEGER NOT NULL DEFAULT 0,
    deleted     INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_productos_envio ON productos(envio_id);
CREATE INDEX IF NOT EXISTS idx_filas_dir ON direccion_filas(dir_id);
CREATE INDEX IF NOT EXISTS idx_envios_seq ON envios(updated_seq);
CREATE INDEX IF NOT EXISTS idx_productos_seq ON productos(updated_seq);
"#;

/// Resultado de un guardado: lo que el frontend puede mostrar o registrar.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveReport {
    pub seq: i64,
    pub cambios: usize,
    pub envios: usize,
    pub productos: usize,
    pub direcciones: usize,
}

pub fn open(path: &Path) -> Result<Connection> {
    let conn = Connection::open(path)?;
    conn.execute_batch("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;")?;
    Ok(conn)
}

pub fn init(conn: &Connection) -> Result<()> {
    conn.execute_batch(SCHEMA)?;
    migrate(conn)?;
    Ok(())
}

/// Añade columnas nuevas a bases creadas por versiones anteriores.
/// `ALTER TABLE` falla si la columna ya existe; ese caso se ignora.
fn migrate(conn: &Connection) -> Result<()> {
    for table in ["envios", "productos", "direcciones", "direccion_filas", "marketplaces"] {
        let sql = format!("ALTER TABLE {table} ADD COLUMN device_id TEXT NOT NULL DEFAULT ''");
        let _ = conn.execute(&sql, []);
    }
    let _ = conn.execute(
        "ALTER TABLE envios ADD COLUMN archivado INTEGER NOT NULL DEFAULT 0",
        [],
    );
    let _ = conn.execute("ALTER TABLE envios ADD COLUMN volumen REAL", []);
    let _ = conn.execute(
        "ALTER TABLE envios ADD COLUMN eliminado_en TEXT NOT NULL DEFAULT ''",
        [],
    );
    let _ = conn.execute(
        "ALTER TABLE envios ADD COLUMN guia_casillero TEXT NOT NULL DEFAULT ''",
        [],
    );
    let _ = conn.execute(
        "ALTER TABLE envios ADD COLUMN fecha_tasa TEXT NOT NULL DEFAULT ''",
        [],
    );
    let _ = conn.execute("ALTER TABLE envios ADD COLUMN volumen_detalle TEXT", []);
    let _ = conn.execute(
        "ALTER TABLE envios ADD COLUMN trackings_consolidados TEXT NOT NULL DEFAULT '[]'",
        [],
    );
    let _ = conn.execute(
        "ALTER TABLE envios ADD COLUMN consolidado_en TEXT NOT NULL DEFAULT ''",
        [],
    );
    let _ = conn.execute("ALTER TABLE productos ADD COLUMN venta REAL", []);
    let _ = conn.execute(
        "ALTER TABLE envios ADD COLUMN pagado INTEGER NOT NULL DEFAULT 0",
        [],
    );
    let _ = conn.execute(
        "ALTER TABLE envios ADD COLUMN pago_referencia TEXT NOT NULL DEFAULT ''",
        [],
    );
    let _ = conn.execute(
        "ALTER TABLE envios ADD COLUMN pago_captura TEXT NOT NULL DEFAULT ''",
        [],
    );
    let _ = conn.execute(
        "ALTER TABLE productos ADD COLUMN estado_llegada TEXT NOT NULL DEFAULT ''",
        [],
    );
    Ok(())
}

/* ------------------------------------------------------------------ meta */

fn meta_get(conn: &Connection, key: &str) -> Result<Option<String>> {
    let v = conn
        .query_row("SELECT value FROM meta WHERE key = ?1", params![key], |r| {
            r.get::<_, String>(0)
        })
        .optional()?;
    Ok(v)
}

fn meta_set(conn: &Connection, key: &str, value: &str) -> Result<()> {
    conn.execute(
        "INSERT INTO meta(key, value) VALUES(?1, ?2)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        params![key, value],
    )?;
    Ok(())
}

/// Identificador estable de esta instalación (se crea la primera vez).
pub fn device_id(conn: &Connection) -> Result<String> {
    if let Some(v) = meta_get(conn, "device_id")? {
        return Ok(v);
    }
    let v = uuid::Uuid::now_v7().to_string();
    meta_set(conn, "device_id", &v)?;
    Ok(v)
}

pub fn current_seq(conn: &Connection) -> Result<i64> {
    Ok(meta_get(conn, "seq")?
        .and_then(|s| s.parse::<i64>().ok())
        .unwrap_or(0))
}

/* ------------------------------------------------------------ huellas */

fn hex(bytes: &[u8]) -> String {
    let mut out = String::with_capacity(bytes.len() * 2);
    for b in bytes {
        use std::fmt::Write;
        let _ = write!(out, "{b:02x}");
    }
    out
}

fn fingerprint(parts: &[String]) -> String {
    let mut h = Sha256::new();
    for p in parts {
        h.update(p.as_bytes());
        h.update([0u8]);
    }
    hex(&h.finalize())
}

fn envio_campos_base(e: &Envio) -> Vec<String> {
    vec![
        e.code.clone(),
        e.tracking.clone(),
        e.guia_casillero.clone(),
        e.casillero.clone(),
        e.tienda.clone(),
        e.tipo.clone(),
        e.fecha_pedido.clone(),
        e.fecha_casillero.clone(),
        e.fecha_envio.clone(),
        e.fecha_entrega.clone(),
        e.fecha_tasa.clone(),
        format!("{:?}", e.peso),
        format!("{:?}", e.volumen),
        format!("{:?}", e.volumen_detalle),
        format!("{:?}", e.trackings_consolidados),
        e.consolidado_en.clone(),
        format!("{:?}", e.costo_usd),
        format!("{:?}", e.tasa_bcv),
        format!("{:?}", e.tasa_usdt),
        e.notas.clone(),
        e.prealertado.to_string(),
        e.prealerta_fecha.clone(),
        e.archivado.to_string(),
        e.eliminado_en.clone(),
    ]
}

fn envio_fingerprint(e: &Envio) -> String {
    let mut campos = envio_campos_base(e);
    campos.extend([
        e.pagado.to_string(),
        e.pago_referencia.clone(),
        e.pago_captura.clone(),
    ]);
    fingerprint(&campos)
}

/// Huella de 1.3.37, sin los campos de pago: permite adoptar el formato nuevo
/// sin marcar todos los envíos como editados ni pisar cambios de otro equipo.
fn envio_fingerprint_v137(e: &Envio) -> String {
    fingerprint(&envio_campos_base(e))
}

/// Huella de 1.3.28, sin los dos campos nuevos de consolidación. Permite
/// actualizar la huella almacenada sin marcar como editados todos los envíos.
fn envio_fingerprint_v128(e: &Envio) -> String {
    fingerprint(&[
        e.code.clone(),
        e.tracking.clone(),
        e.guia_casillero.clone(),
        e.casillero.clone(),
        e.tienda.clone(),
        e.tipo.clone(),
        e.fecha_pedido.clone(),
        e.fecha_casillero.clone(),
        e.fecha_envio.clone(),
        e.fecha_entrega.clone(),
        e.fecha_tasa.clone(),
        format!("{:?}", e.peso),
        format!("{:?}", e.volumen),
        format!("{:?}", e.volumen_detalle),
        format!("{:?}", e.costo_usd),
        format!("{:?}", e.tasa_bcv),
        format!("{:?}", e.tasa_usdt),
        e.notas.clone(),
        e.prealertado.to_string(),
        e.prealerta_fecha.clone(),
        e.archivado.to_string(),
        e.eliminado_en.clone(),
    ])
}

fn volumen_detalle_json(v: &Option<VolumenDetalle>) -> Option<String> {
    v.as_ref().and_then(|d| serde_json::to_string(d).ok())
}

fn parse_volumen_detalle(raw: Option<String>) -> Option<VolumenDetalle> {
    raw.and_then(|s| {
        if s.trim().is_empty() {
            None
        } else {
            serde_json::from_str(&s).ok()
        }
    })
}

fn trackings_consolidados_json(v: &[String]) -> String {
    serde_json::to_string(v).unwrap_or_else(|_| "[]".into())
}

fn parse_trackings_consolidados(raw: Option<String>) -> Vec<String> {
    raw.and_then(|s| serde_json::from_str::<Vec<String>>(&s).ok())
        .unwrap_or_default()
}

fn producto_fingerprint(p: &Producto, hash: Option<&str>) -> String {
    let mut campos = producto_campos_base(p, hash);
    campos.push(p.estado_llegada.clone());
    fingerprint(&campos)
}

fn producto_campos_base(p: &Producto, hash: Option<&str>) -> Vec<String> {
    vec![
        p.nombre.clone(),
        format!("{:?}", p.valor),
        format!("{:?}", p.cant),
        format!("{:?}", p.venta),
        hash.unwrap_or("").to_string(),
    ]
}

/// Huella de 1.3.37, sin la verificación por producto.
fn producto_fingerprint_v137(p: &Producto, hash: Option<&str>) -> String {
    fingerprint(&producto_campos_base(p, hash))
}

fn fila_fingerprint(f: &Fila) -> String {
    fingerprint(&[f.k.clone(), f.v.clone()])
}

/* ------------------------------------------------------------- guardar */

pub fn save_state(conn: &mut Connection, blobs_dir: &Path, doc: &AppStateDoc) -> Result<SaveReport> {
    let device = device_id(conn)?;
    let tx = conn.transaction()?;
    // La secuencia se calcula como “siguiente”, pero solo se persiste si el
    // guardado registró algún cambio real: un guardado idéntico no debe
    // consumir un número ni hacer creer a la sincronización que hubo edición.
    let current = current_seq(&tx)?;
    let seq = current + 1;
    let now = Utc::now().to_rfc3339_opts(SecondsFormat::Millis, true);
    let mut cambios = 0usize;

    // Las huellas se leen una sola vez por tabla: un guardado completo pasa
    // de cientos de SELECT (uno por fila) a 6 consultas en total.
    let mut fp_envios = cargar_fingerprints(&tx, "envios")?;
    let mut fp_productos = cargar_fingerprints(&tx, "productos")?;
    let mut fp_direcciones = cargar_fingerprints(&tx, "direcciones")?;
    let mut fp_filas = cargar_fingerprints(&tx, "direccion_filas")?;
    let mut fp_marketplaces = cargar_fingerprints(&tx, "marketplaces")?;
    let mut hashes_imagen = cargar_hashes_imagen(&tx)?;

    /* ---------- envíos y sus productos ---------- */
    for e in doc.envios.iter() {
        if e.id.is_empty() {
            continue;
        }

        let fp = envio_fingerprint(e);
        let previo = fp_envios.get(&e.id).cloned();
        let cambio = previo.as_deref() != Some(fp.as_str());
        let pago_sin_datos = !e.pagado && e.pago_referencia.is_empty() && e.pago_captura.is_empty();
        let solo_migracion_anterior = cambio && pago_sin_datos
            && (previo.as_deref() == Some(envio_fingerprint_v137(e).as_str())
                || (e.trackings_consolidados.is_empty()
                    && e.consolidado_en.is_empty()
                    && previo.as_deref() == Some(envio_fingerprint_v128(e).as_str())));
        if solo_migracion_anterior {
            // Sólo cambió el formato de la huella: no tocar versión ni fecha.
            tx.execute(
                "UPDATE envios SET fingerprint = ?1 WHERE id = ?2",
                params![fp, e.id],
            )?;
            fp_envios.insert(e.id.clone(), fp.clone());
        } else if cambio {
            fp_envios.insert(e.id.clone(), fp.clone());
            tx.execute(
                "INSERT INTO envios (
                    id, code, tracking, casillero, tienda, tipo,
                    fecha_pedido, fecha_casillero, fecha_envio, fecha_entrega,
                    peso, volumen, costo_usd, tasa_bcv, tasa_usdt, notas,
                    prealertado, prealerta_fecha,
                    fingerprint, updated_at, updated_seq, archivado, eliminado_en, guia_casillero,
                    fecha_tasa, volumen_detalle, trackings_consolidados, consolidado_en,
                    pagado, pago_referencia, pago_captura, deleted
                 ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10,
                           ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22, ?23, ?24, ?25, ?26,
                           ?27, ?28, ?29, ?30, ?31, 0)
                 ON CONFLICT(id) DO UPDATE SET
                    code = excluded.code, tracking = excluded.tracking,
                    casillero = excluded.casillero, tienda = excluded.tienda,
                    tipo = excluded.tipo,
                    fecha_pedido = excluded.fecha_pedido,
                    fecha_casillero = excluded.fecha_casillero,
                    fecha_envio = excluded.fecha_envio,
                    fecha_entrega = excluded.fecha_entrega,
                    peso = excluded.peso, volumen = excluded.volumen,
                    costo_usd = excluded.costo_usd,
                    tasa_bcv = excluded.tasa_bcv, tasa_usdt = excluded.tasa_usdt,
                    notas = excluded.notas, prealertado = excluded.prealertado,
                    prealerta_fecha = excluded.prealerta_fecha,
                    archivado = excluded.archivado,
                    eliminado_en = excluded.eliminado_en,
                    guia_casillero = excluded.guia_casillero,
                    fecha_tasa = excluded.fecha_tasa,
                    volumen_detalle = excluded.volumen_detalle,
                    trackings_consolidados = excluded.trackings_consolidados,
                    consolidado_en = excluded.consolidado_en,
                    pagado = excluded.pagado,
                    pago_referencia = excluded.pago_referencia,
                    pago_captura = excluded.pago_captura,
                    fingerprint = excluded.fingerprint,
                    updated_at = excluded.updated_at,
                    updated_seq = excluded.updated_seq,
                    deleted = 0",
                params![
                    e.id,
                    e.code,
                    e.tracking,
                    e.casillero,
                    e.tienda,
                    e.tipo,
                    e.fecha_pedido,
                    e.fecha_casillero,
                    e.fecha_envio,
                    e.fecha_entrega,
                    e.peso,
                    e.volumen,
                    e.costo_usd,
                    e.tasa_bcv,
                    e.tasa_usdt,
                    e.notas,
                    i64::from(e.prealertado),
                    e.prealerta_fecha,
                    fp,
                    now,
                    seq,
                    i64::from(e.archivado),
                    e.eliminado_en,
                    e.guia_casillero,
                    e.fecha_tasa,
                    volumen_detalle_json(&e.volumen_detalle),
                    trackings_consolidados_json(&e.trackings_consolidados),
                    e.consolidado_en,
                    i64::from(e.pagado),
                    e.pago_referencia,
                    e.pago_captura
                ],
            )?;
            cambios += 1;
        }

        let _ = &e.id;

        for (orden, p) in e.productos.iter().enumerate() {
            if p.id.is_empty() {
                continue;
            }

            // La imagen se materializa como blob y solo se guarda el hash.
            let hash = if blobs::is_data_url(&p.imagen) {
                let saved = blobs::save_data_url(blobs_dir, &p.imagen)?;
                tx.execute(
                    "INSERT OR IGNORE INTO blobs(hash, mime, bytes, created_at)
                     VALUES(?1, ?2, ?3, ?4)",
                    params![saved.hash, saved.mime, saved.bytes, now],
                )?;
                Some(saved.hash)
            } else {
                // Sin imagen nueva se conserva la que ya hubiera: si el blob aun no
                // se ha descargado, borrarlo aqui propagaria la perdida a todos los
                // equipos en la siguiente sincronizacion.
                hashes_imagen.get(&p.id).cloned().flatten()
            };

            let pfp = producto_fingerprint(p, hash.as_deref());
            let cambio = fp_productos.get(&p.id).map(|s| s.as_str()) != Some(pfp.as_str());
            let solo_migracion_anterior = cambio && p.estado_llegada.is_empty()
                && fp_productos.get(&p.id).map(|s| s.as_str())
                    == Some(producto_fingerprint_v137(p, hash.as_deref()).as_str());
            if solo_migracion_anterior {
                // Sólo cambió el formato de la huella: no tocar versión ni fecha.
                tx.execute(
                    "UPDATE productos SET fingerprint = ?1 WHERE id = ?2",
                    params![pfp, p.id],
                )?;
                fp_productos.insert(p.id.clone(), pfp.clone());
            } else if cambio {
                fp_productos.insert(p.id.clone(), pfp.clone());
                hashes_imagen.insert(p.id.clone(), hash.clone());
                tx.execute(
                    "INSERT INTO productos (
                        id, envio_id, nombre, valor, cant, venta, orden, imagen_hash,
                        fingerprint, updated_at, updated_seq, estado_llegada, deleted
                     ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 0)
                     ON CONFLICT(id) DO UPDATE SET
                        envio_id = excluded.envio_id, nombre = excluded.nombre,
                        valor = excluded.valor, cant = excluded.cant, venta = excluded.venta,
                        orden = excluded.orden, imagen_hash = excluded.imagen_hash,
                        fingerprint = excluded.fingerprint,
                        updated_at = excluded.updated_at,
                        updated_seq = excluded.updated_seq,
                        estado_llegada = excluded.estado_llegada,
                        deleted = 0",
                    params![
                        p.id,
                        e.id,
                        p.nombre,
                        p.valor,
                        p.cant,
                        p.venta,
                        orden as i64,
                        hash,
                        pfp,
                        now,
                        seq,
                        p.estado_llegada
                    ],
                )?;
                cambios += 1;
            }
        }

        // Productos que ya no están en el documento: tumba.
        let keep: HashSet<&str> = e.productos.iter().map(|p| p.id.as_str()).collect();
        let vivos = live_ids(&tx, "SELECT id FROM productos WHERE envio_id = ?1 AND deleted = 0", params![e.id])?;
        for id in vivos {
            if !keep.contains(id.as_str()) {
                tx.execute(
                    "UPDATE productos SET deleted = 1, fingerprint = '', updated_at = ?1, updated_seq = ?2
                     WHERE id = ?3",
                    params![now, seq, id],
                )?;
                cambios += 1;
            }
        }
    }

    /* ---------- envíos eliminados ---------- */
    let envios_keep: HashSet<&str> = doc.envios.iter().map(|e| e.id.as_str()).collect();
    let envios_vivos = live_ids(&tx, "SELECT id FROM envios WHERE deleted = 0", params![])?;
    for id in envios_vivos {
        if !envios_keep.contains(id.as_str()) {
            tx.execute(
                "UPDATE envios SET deleted = 1, fingerprint = '', updated_at = ?1, updated_seq = ?2
                 WHERE id = ?3",
                params![now, seq, id],
            )?;
            tx.execute(
                "UPDATE productos SET deleted = 1, fingerprint = '', updated_at = ?1, updated_seq = ?2
                 WHERE envio_id = ?3 AND deleted = 0",
                params![now, seq, id],
            )?;
            cambios += 1;
        }
    }

    /* ---------- direcciones ---------- */
    for (orden, d) in doc.direcciones.iter().enumerate() {
        if d.id.is_empty() {
            continue;
        }
        let fp = fingerprint(&[d.nombre.clone(), d.subtitulo.clone()]);
        let cambio = fp_direcciones.get(&d.id).map(|s| s.as_str()) != Some(fp.as_str());
        if cambio {
            fp_direcciones.insert(d.id.clone(), fp.clone());
            tx.execute(
                "INSERT INTO direcciones (id, nombre, subtitulo, orden, fingerprint, updated_at, updated_seq, deleted)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 0)
                 ON CONFLICT(id) DO UPDATE SET
                    nombre = excluded.nombre, subtitulo = excluded.subtitulo,
                    orden = excluded.orden, fingerprint = excluded.fingerprint,
                    updated_at = excluded.updated_at, updated_seq = excluded.updated_seq,
                    deleted = 0",
                params![d.id, d.nombre, d.subtitulo, orden as i64, fp, now, seq],
            )?;
            cambios += 1;
        }

        for (i, f) in d.filas.iter().enumerate() {
            // Las filas no traen id propio en el documento: se derivan de
            // (direccion, posición de forma estable) para poder sincronizarlas.
            let fila_id = format!("{}#{}", d.id, i);
            let ffp = fila_fingerprint(f);
            let cambio = fp_filas.get(&fila_id).map(|s| s.as_str()) != Some(ffp.as_str());
            if cambio {
                fp_filas.insert(fila_id.clone(), ffp.clone());
                tx.execute(
                    "INSERT INTO direccion_filas (id, dir_id, k, v, orden, fingerprint, updated_at, updated_seq, deleted)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 0)
                     ON CONFLICT(id) DO UPDATE SET
                        dir_id = excluded.dir_id, k = excluded.k, v = excluded.v,
                        orden = excluded.orden, fingerprint = excluded.fingerprint,
                        updated_at = excluded.updated_at, updated_seq = excluded.updated_seq,
                        deleted = 0",
                    params![fila_id, d.id, f.k, f.v, i as i64, ffp, now, seq],
                )?;
                cambios += 1;
            }
        }

        let keep: HashSet<String> = (0..d.filas.len()).map(|i| format!("{}#{}", d.id, i)).collect();
        let vivos = live_ids(&tx, "SELECT id FROM direccion_filas WHERE dir_id = ?1 AND deleted = 0", params![d.id])?;
        for id in vivos {
            if !keep.contains(&id) {
                tx.execute(
                    "UPDATE direccion_filas SET deleted = 1, fingerprint = '', updated_at = ?1, updated_seq = ?2
                     WHERE id = ?3",
                    params![now, seq, id],
                )?;
                cambios += 1;
            }
        }
    }

    let dirs_keep: HashSet<&str> = doc.direcciones.iter().map(|d| d.id.as_str()).collect();
    let dirs_vivas = live_ids(&tx, "SELECT id FROM direcciones WHERE deleted = 0", params![])?;
    for id in dirs_vivas {
        if !dirs_keep.contains(id.as_str()) {
            tx.execute(
                "UPDATE direcciones SET deleted = 1, fingerprint = '', updated_at = ?1, updated_seq = ?2
                 WHERE id = ?3",
                params![now, seq, id],
            )?;
            tx.execute(
                "UPDATE direccion_filas SET deleted = 1, fingerprint = '', updated_at = ?1, updated_seq = ?2
                 WHERE dir_id = ?3 AND deleted = 0",
                params![now, seq, id],
            )?;
            cambios += 1;
        }
    }

    // Marca de dispositivo para las filas escritas en este guardado.
    for table in ["envios", "productos", "direcciones", "direccion_filas", "marketplaces"] {
        tx.execute(
            &format!("UPDATE {table} SET device_id = ?1 WHERE updated_seq = ?2 AND device_id = ''"),
            params![device, seq],
        )?;
    }

    /* ---------- marketplaces ---------- */
    for (orden, m) in doc.marketplaces.iter().enumerate() {
        if m.id.is_empty() {
            continue;
        }
        let fp = fingerprint(&[m.nombre.clone(), m.pais.clone()]);
        let cambio = fp_marketplaces.get(&m.id).map(|s| s.as_str()) != Some(fp.as_str());
        if cambio {
            fp_marketplaces.insert(m.id.clone(), fp.clone());
            tx.execute(
                "INSERT INTO marketplaces (id, nombre, pais, orden, fingerprint, updated_at, updated_seq, deleted)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 0)
                 ON CONFLICT(id) DO UPDATE SET
                    nombre = excluded.nombre, pais = excluded.pais,
                    orden = excluded.orden, fingerprint = excluded.fingerprint,
                    updated_at = excluded.updated_at, updated_seq = excluded.updated_seq,
                    deleted = 0",
                params![m.id, m.nombre, m.pais, orden as i64, fp, now, seq],
            )?;
            cambios += 1;
        }
    }

    let mks_keep: HashSet<&str> = doc.marketplaces.iter().map(|m| m.id.as_str()).collect();
    let mks_vivas = live_ids(&tx, "SELECT id FROM marketplaces WHERE deleted = 0", params![])?;
    for id in mks_vivas {
        if !mks_keep.contains(id.as_str()) {
            tx.execute(
                "UPDATE marketplaces SET deleted = 1, fingerprint = '', updated_at = ?1, updated_seq = ?2
                 WHERE id = ?3",
                params![now, seq, id],
            )?;
            cambios += 1;
        }
    }

    meta_set(&tx, "initialized", "1")?;
    if cambios > 0 {
        meta_set(&tx, "seq", &seq.to_string())?;
    }
    tx.commit()?;

    Ok(SaveReport {
        seq: if cambios > 0 { seq } else { current },
        cambios,
        envios: doc.envios.len(),
        productos: doc.envios.iter().map(|e| e.productos.len()).sum(),
        direcciones: doc.direcciones.len(),
    })
}

fn live_ids(
    conn: &Connection,
    sql: &str,
    params: impl rusqlite::Params,
) -> Result<Vec<String>> {
    let mut stmt = conn.prepare(sql)?;
    let rows = stmt.query_map(params, |r| r.get::<_, String>(0))?;
    let mut out = Vec::new();
    for row in rows {
        out.push(row?);
    }
    Ok(out)
}

/// Lee todas las huellas de una tabla en una sola consulta.
fn cargar_fingerprints(conn: &Connection, tabla: &str) -> Result<HashMap<String, String>> {
    let mut stmt = conn.prepare(&format!("SELECT id, fingerprint FROM {tabla}"))?;
    let filas = stmt.query_map([], |r| Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?)))?;
    let mut mapa = HashMap::new();
    for fila in filas {
        let (id, fp) = fila?;
        mapa.insert(id, fp);
    }
    Ok(mapa)
}

/// Hashes de imagen ya guardados por producto (para no consultar fila a fila).
fn cargar_hashes_imagen(conn: &Connection) -> Result<HashMap<String, Option<String>>> {
    let mut stmt = conn.prepare("SELECT id, imagen_hash FROM productos")?;
    let filas = stmt.query_map([], |r| {
        Ok((r.get::<_, String>(0)?, r.get::<_, Option<String>>(1)?))
    })?;
    let mut mapa = HashMap::new();
    for fila in filas {
        let (id, hash) = fila?;
        mapa.insert(id, hash);
    }
    Ok(mapa)
}

/* --------------------------------------------------------------- leer */

pub fn load_state(conn: &Connection, blobs_dir: &Path) -> Result<Option<AppStateDoc>> {
    // Si nunca se ha guardado, la app debe usar la semilla; si el usuario
    // borró todo, la base existe y está vacía a propósito.
    if meta_get(conn, "initialized")?.is_none() {
        return Ok(None);
    }

    let mut mimes: HashMap<String, String> = HashMap::new();
    {
        let mut stmt = conn.prepare("SELECT hash, mime FROM blobs")?;
        let rows = stmt.query_map([], |r| Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?)))?;
        for row in rows {
            let (h, m) = row?;
            mimes.insert(h, m);
        }
    }

    let mut envios: Vec<Envio> = Vec::new();
    {
        let mut stmt = conn.prepare(
            "SELECT id, code, tracking, casillero, tienda, tipo,
                    fecha_pedido, fecha_casillero, fecha_envio, fecha_entrega,
                    peso, volumen, costo_usd, tasa_bcv, tasa_usdt, notas,
                    prealertado, prealerta_fecha, archivado, eliminado_en, guia_casillero,
                    fecha_tasa, volumen_detalle, trackings_consolidados, consolidado_en,
                    pagado, pago_referencia, pago_captura
             FROM envios
             WHERE deleted = 0
             ORDER BY fecha_pedido DESC, code DESC",
        )?;
        let rows = stmt.query_map([], |r| {
            Ok(Envio {
                id: r.get(0)?,
                code: r.get(1)?,
                tracking: r.get(2)?,
                casillero: r.get(3)?,
                tienda: r.get(4)?,
                tipo: r.get(5)?,
                fecha_pedido: r.get(6)?,
                fecha_casillero: r.get(7)?,
                fecha_envio: r.get(8)?,
                fecha_entrega: r.get(9)?,
                peso: r.get(10)?,
                volumen: r.get(11)?,
                costo_usd: r.get(12)?,
                tasa_bcv: r.get(13)?,
                tasa_usdt: r.get(14)?,
                notas: r.get(15)?,
                prealertado: r.get::<_, i64>(16)? != 0,
                prealerta_fecha: r.get(17)?,
                archivado: r.get::<_, i64>(18)? != 0,
                eliminado_en: r.get(19)?,
                guia_casillero: r.get(20)?,
                fecha_tasa: r.get(21)?,
                volumen_detalle: parse_volumen_detalle(r.get(22)?),
                trackings_consolidados: parse_trackings_consolidados(r.get(23)?),
                consolidado_en: r.get(24)?,
                pagado: r.get::<_, i64>(25)? != 0,
                pago_referencia: r.get(26)?,
                pago_captura: r.get(27)?,
                productos: Vec::new(),
            })
        })?;
        for row in rows {
            envios.push(row?);
        }
    }

    let mut index: HashMap<String, usize> = HashMap::new();
    for (i, e) in envios.iter().enumerate() {
        index.insert(e.id.clone(), i);
    }

    {
        let mut stmt = conn.prepare(
            "SELECT envio_id, id, nombre, valor, cant, venta, imagen_hash, estado_llegada
             FROM productos WHERE deleted = 0
             ORDER BY envio_id, orden",
        )?;
        let rows = stmt.query_map([], |r| {
            Ok((
                r.get::<_, String>(0)?,
                r.get::<_, String>(1)?,
                r.get::<_, String>(2)?,
                r.get::<_, Option<f64>>(3)?,
                r.get::<_, Option<f64>>(4)?,
                r.get::<_, Option<f64>>(5)?,
                r.get::<_, Option<String>>(6)?,
                r.get::<_, String>(7)?,
            ))
        })?;
        for row in rows {
            let (envio_id, id, nombre, valor, cant, venta, hash, estado_llegada) = row?;
            // El tipo se busca en la tabla local; si el blob llegó de otro equipo
            // todavía no está ahí, así que se deduce de los bytes.
            let imagen = hash
                .as_deref()
                .map(|h| match mimes.get(h) {
                    Some(m) => blobs::read_data_url(blobs_dir, h, m)
                        .or_else(|_| blobs::read_data_url_auto(blobs_dir, h))
                        .unwrap_or_default(),
                    None => blobs::read_data_url_auto(blobs_dir, h).unwrap_or_default(),
                })
                .unwrap_or_default();
            if let Some(&i) = index.get(&envio_id) {
                envios[i].productos.push(Producto {
                    id,
                    nombre,
                    valor,
                    cant,
                    venta,
                    imagen,
                    estado_llegada,
                });
            }
        }
    }

    let mut direcciones: Vec<Direccion> = Vec::new();
    {
        let mut stmt = conn.prepare(
            "SELECT id, nombre, subtitulo FROM direcciones WHERE deleted = 0 ORDER BY orden",
        )?;
        let rows = stmt.query_map([], |r| {
            Ok(Direccion {
                id: r.get(0)?,
                nombre: r.get(1)?,
                subtitulo: r.get(2)?,
                filas: Vec::new(),
            })
        })?;
        for row in rows {
            direcciones.push(row?);
        }
    }

    let mut dindex: HashMap<String, usize> = HashMap::new();
    for (i, d) in direcciones.iter().enumerate() {
        dindex.insert(d.id.clone(), i);
    }

    {
        let mut stmt = conn.prepare(
            "SELECT dir_id, k, v FROM direccion_filas WHERE deleted = 0 ORDER BY dir_id, orden",
        )?;
        let rows = stmt.query_map([], |r| {
            Ok((
                r.get::<_, String>(0)?,
                r.get::<_, String>(1)?,
                r.get::<_, String>(2)?,
            ))
        })?;
        for row in rows {
            let (dir_id, k, v) = row?;
            if let Some(&i) = dindex.get(&dir_id) {
                direcciones[i].filas.push(Fila { k, v });
            }
        }
    }

    let mut marketplaces: Vec<Marketplace> = Vec::new();
    {
        let mut stmt = conn.prepare(
            "SELECT id, nombre, pais FROM marketplaces WHERE deleted = 0 ORDER BY orden",
        )?;
        let rows = stmt.query_map([], |r| {
            Ok(Marketplace { id: r.get(0)?, nombre: r.get(1)?, pais: r.get(2)? })
        })?;
        for row in rows {
            marketplaces.push(row?);
        }
    }
    // Primera vez con tabla vacía: se recupera lo guardado en la configuración.
    if marketplaces.is_empty() {
        if let Some(s) = meta_get_str(conn, "marketplaces")? {
            marketplaces = serde_json::from_str(&s).unwrap_or_default();
        }
    }

    Ok(Some(AppStateDoc {
        version: Some(1),
        envios,
        direcciones,
        marketplaces,
    }))
}

/* ======================= fase 3: interoperabilidad ======================= */

/// Lee una clave de `meta`. La tabla no se sincroniza: es estado del equipo.
pub fn meta_get_str(conn: &Connection, key: &str) -> Result<Option<String>> {
    meta_get(conn, key)
}

pub fn meta_set_str(conn: &Connection, key: &str, value: &str) -> Result<()> {
    meta_set(conn, key, value)
}

/// `(updated_at, device_id)` de una fila local, si existe.
fn local_version(conn: &Connection, table: &str, id: &str) -> Result<Option<(String, String)>> {
    let sql = format!("SELECT updated_at, device_id FROM {table} WHERE id = ?1");
    let row = conn
        .query_row(&sql, params![id], |r| {
            Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?))
        })
        .optional()?;
    Ok(row)
}

/// Filas modificadas después de `after_seq`, listas para enviar a otro equipo.
///
/// Incluye las tumbas: sin ellas, borrar en un equipo no borraría nada en el otro.
pub fn export_ops(conn: &Connection, after_seq: i64, limit: usize) -> Result<Vec<RemoteOp>> {
    let lim = limit as i64;
    let mut ops: Vec<RemoteOp> = Vec::new();

    {
        let mut stmt = conn.prepare(
            "SELECT id, code, tracking, casillero, tienda, tipo, fecha_pedido, fecha_casillero,
                    fecha_envio, fecha_entrega, peso, volumen, costo_usd, tasa_bcv, tasa_usdt, notas,
                    prealertado, prealerta_fecha, fingerprint, updated_at, updated_seq,
                    device_id, deleted, archivado, eliminado_en, guia_casillero,
                    fecha_tasa, volumen_detalle, trackings_consolidados, consolidado_en,
                    pagado, pago_referencia, pago_captura
             FROM envios WHERE updated_seq > ?1 ORDER BY updated_seq LIMIT ?2",
        )?;
        let rows = stmt.query_map(params![after_seq, lim], |r| {
            let data = EnvioRow {
                id: r.get(0)?,
                code: r.get(1)?,
                tracking: r.get(2)?,
                casillero: r.get(3)?,
                tienda: r.get(4)?,
                tipo: r.get(5)?,
                fecha_pedido: r.get(6)?,
                fecha_casillero: r.get(7)?,
                fecha_envio: r.get(8)?,
                fecha_entrega: r.get(9)?,
                peso: r.get(10)?,
                volumen: r.get(11)?,
                costo_usd: r.get(12)?,
                tasa_bcv: r.get(13)?,
                tasa_usdt: r.get(14)?,
                notas: r.get(15)?,
                prealertado: r.get::<_, i64>(16)? != 0,
                prealerta_fecha: r.get(17)?,
                fingerprint: r.get(18)?,
                archivado: r.get::<_, i64>(23)? != 0,
                eliminado_en: r.get(24)?,
                guia_casillero: r.get(25)?,
                fecha_tasa: r.get(26)?,
                volumen_detalle: parse_volumen_detalle(r.get(27)?),
                trackings_consolidados: parse_trackings_consolidados(r.get(28)?),
                consolidado_en: r.get(29)?,
                pagado: r.get::<_, i64>(30)? != 0,
                pago_referencia: r.get(31)?,
                pago_captura: r.get(32)?,
            };
            Ok(RemoteOp {
                entity: Entity::Envio,
                id: data.id.clone(),
                updated_at: r.get(19)?,
                updated_seq: r.get(20)?,
                device_id: r.get(21)?,
                deleted: r.get::<_, i64>(22)? != 0,
                data: serde_json::to_value(data).unwrap_or(serde_json::Value::Null),
            })
        })?;
        for row in rows {
            ops.push(row?);
        }
    }

    {
        let mut stmt = conn.prepare(
            "SELECT id, envio_id, nombre, valor, cant, venta, orden, imagen_hash, fingerprint,
                    updated_at, updated_seq, device_id, deleted
                    , estado_llegada
             FROM productos WHERE updated_seq > ?1 ORDER BY updated_seq LIMIT ?2",
        )?;
        let rows = stmt.query_map(params![after_seq, lim], |r| {
            let data = ProductoRow {
                id: r.get(0)?,
                envio_id: r.get(1)?,
                nombre: r.get(2)?,
                valor: r.get(3)?,
                cant: r.get(4)?,
                venta: r.get(5)?,
                orden: r.get(6)?,
                imagen_hash: r.get(7)?,
                fingerprint: r.get(8)?,
                estado_llegada: r.get(13)?,
            };
            Ok(RemoteOp {
                entity: Entity::Producto,
                id: data.id.clone(),
                updated_at: r.get(9)?,
                updated_seq: r.get(10)?,
                device_id: r.get(11)?,
                deleted: r.get::<_, i64>(12)? != 0,
                data: serde_json::to_value(data).unwrap_or(serde_json::Value::Null),
            })
        })?;
        for row in rows {
            ops.push(row?);
        }
    }

    {
        let mut stmt = conn.prepare(
            "SELECT id, nombre, subtitulo, orden, fingerprint, updated_at, updated_seq,
                    device_id, deleted
             FROM direcciones WHERE updated_seq > ?1 ORDER BY updated_seq LIMIT ?2",
        )?;
        let rows = stmt.query_map(params![after_seq, lim], |r| {
            let data = DireccionRow {
                id: r.get(0)?,
                nombre: r.get(1)?,
                subtitulo: r.get(2)?,
                orden: r.get(3)?,
                fingerprint: r.get(4)?,
            };
            Ok(RemoteOp {
                entity: Entity::Direccion,
                id: data.id.clone(),
                updated_at: r.get(5)?,
                updated_seq: r.get(6)?,
                device_id: r.get(7)?,
                deleted: r.get::<_, i64>(8)? != 0,
                data: serde_json::to_value(data).unwrap_or(serde_json::Value::Null),
            })
        })?;
        for row in rows {
            ops.push(row?);
        }
    }

    {
        let mut stmt = conn.prepare(
            "SELECT id, dir_id, k, v, orden, fingerprint, updated_at, updated_seq,
                    device_id, deleted
             FROM direccion_filas WHERE updated_seq > ?1 ORDER BY updated_seq LIMIT ?2",
        )?;
        let rows = stmt.query_map(params![after_seq, lim], |r| {
            let data = FilaRow {
                id: r.get(0)?,
                dir_id: r.get(1)?,
                k: r.get(2)?,
                v: r.get(3)?,
                orden: r.get(4)?,
                fingerprint: r.get(5)?,
            };
            Ok(RemoteOp {
                entity: Entity::Fila,
                id: data.id.clone(),
                updated_at: r.get(6)?,
                updated_seq: r.get(7)?,
                device_id: r.get(8)?,
                deleted: r.get::<_, i64>(9)? != 0,
                data: serde_json::to_value(data).unwrap_or(serde_json::Value::Null),
            })
        })?;
        for row in rows {
            ops.push(row?);
        }
    }

    {
        let mut stmt = conn.prepare(
            "SELECT id, nombre, pais, orden, fingerprint, updated_at, updated_seq,
                    device_id, deleted
             FROM marketplaces WHERE updated_seq > ?1 ORDER BY updated_seq LIMIT ?2",
        )?;
        let rows = stmt.query_map(params![after_seq, lim], |r| {
            let data = MarketplaceRow {
                id: r.get(0)?,
                nombre: r.get(1)?,
                pais: r.get(2)?,
                orden: r.get(3)?,
                fingerprint: r.get(4)?,
            };
            Ok(RemoteOp {
                entity: Entity::Marketplace,
                id: data.id.clone(),
                updated_at: r.get(5)?,
                updated_seq: r.get(6)?,
                device_id: r.get(7)?,
                deleted: r.get::<_, i64>(8)? != 0,
                data: serde_json::to_value(data).unwrap_or(serde_json::Value::Null),
            })
        })?;
        for row in rows {
            ops.push(row?);
        }
    }

    Ok(ops)
}

/// Aplica operaciones venidas de otro equipo, resolviendo conflictos por
/// `(updated_at, device_id)`. Es idempotente: aplicar dos veces lo mismo no
/// cambia nada.
pub fn apply_ops(conn: &mut Connection, ops: &[RemoteOp]) -> Result<MergeReport> {
    let tx = conn.transaction()?;
    let mut report = MergeReport::default();

    for op in ops {
        let table = match op.entity {
            Entity::Envio => "envios",
            Entity::Producto => "productos",
            Entity::Direccion => "direcciones",
            Entity::Fila => "direccion_filas",
            Entity::Marketplace => "marketplaces",
        };

        if op.id.is_empty() {
            report.desconocidas += 1;
            continue;
        }

        let local = local_version(&tx, table, &op.id)?;
        if let Some((lat, ldev)) = &local {
            if !sync::remote_wins(&op.updated_at, &op.device_id, Some(lat), Some(ldev)) {
                report.omitidas += 1;
                continue;
            }
            report.conflictos += 1;
        }

        match op.entity {
            Entity::Envio => {
                let d: EnvioRow = serde_json::from_value(op.data.clone())?;
                tx.execute(
                    "INSERT OR REPLACE INTO envios
                     (id, code, tracking, casillero, tienda, tipo, fecha_pedido, fecha_casillero,
                      fecha_envio, fecha_entrega, peso, volumen, costo_usd, tasa_bcv, tasa_usdt, notas,
                      prealertado, prealerta_fecha, fingerprint, updated_at, updated_seq,
                      device_id, deleted, archivado, eliminado_en, guia_casillero,
                      fecha_tasa, volumen_detalle, trackings_consolidados, consolidado_en,
                      pagado, pago_referencia, pago_captura)
                     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,?21,?22,?23,?24,?25,?26,?27,?28,?29,?30,?31,?32,?33)",
                    params![
                        d.id, d.code, d.tracking, d.casillero, d.tienda, d.tipo,
                        d.fecha_pedido, d.fecha_casillero, d.fecha_envio, d.fecha_entrega,
                        d.peso, d.volumen, d.costo_usd, d.tasa_bcv, d.tasa_usdt, d.notas,
                        i64::from(d.prealertado), d.prealerta_fecha, d.fingerprint,
                        op.updated_at, op.updated_seq, op.device_id,
                        i64::from(op.deleted),
                        i64::from(d.archivado),
                        d.eliminado_en,
                        d.guia_casillero,
                        d.fecha_tasa,
                        volumen_detalle_json(&d.volumen_detalle),
                        trackings_consolidados_json(&d.trackings_consolidados),
                        d.consolidado_en,
                        i64::from(d.pagado),
                        d.pago_referencia,
                        d.pago_captura
                    ],
                )?;
            }
            Entity::Producto => {
                let d: ProductoRow = serde_json::from_value(op.data.clone())?;
                tx.execute(
                    "INSERT OR REPLACE INTO productos
                     (id, envio_id, nombre, valor, cant, venta, orden, imagen_hash, fingerprint,
                      updated_at, updated_seq, device_id, deleted, estado_llegada)
                     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14)",
                    params![
                        d.id, d.envio_id, d.nombre, d.valor, d.cant, d.venta, d.orden, d.imagen_hash,
                        d.fingerprint, op.updated_at, op.updated_seq, op.device_id,
                        i64::from(op.deleted), d.estado_llegada
                    ],
                )?;
            }
            Entity::Direccion => {
                let d: DireccionRow = serde_json::from_value(op.data.clone())?;
                tx.execute(
                    "INSERT OR REPLACE INTO direcciones
                     (id, nombre, subtitulo, orden, fingerprint, updated_at, updated_seq,
                      device_id, deleted)
                     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)",
                    params![
                        d.id, d.nombre, d.subtitulo, d.orden, d.fingerprint,
                        op.updated_at, op.updated_seq, op.device_id, i64::from(op.deleted)
                    ],
                )?;
            }
            Entity::Marketplace => {
                let d: MarketplaceRow = serde_json::from_value(op.data.clone())?;
                tx.execute(
                    "INSERT OR REPLACE INTO marketplaces
                     (id, nombre, pais, orden, fingerprint, updated_at, updated_seq, device_id, deleted)
                     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)",
                    params![
                        d.id, d.nombre, d.pais, d.orden, d.fingerprint,
                        op.updated_at, op.updated_seq, op.device_id,
                        i64::from(op.deleted)
                    ],
                )?;
            }
            Entity::Fila => {
                let d: FilaRow = serde_json::from_value(op.data.clone())?;
                tx.execute(
                    "INSERT OR REPLACE INTO direccion_filas
                     (id, dir_id, k, v, orden, fingerprint, updated_at, updated_seq,
                      device_id, deleted)
                     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)",
                    params![
                        d.id, d.dir_id, d.k, d.v, d.orden, d.fingerprint,
                        op.updated_at, op.updated_seq, op.device_id, i64::from(op.deleted)
                    ],
                )?;
            }
        }

        report.aplicadas += 1;
    }

    if report.aplicadas > 0 {
        meta_set(&tx, "initialized", "1")?;
    }
    tx.commit()?;
    Ok(report)
}
