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
use crate::model::{AppStateDoc, Direccion, Envio, Fila, Producto};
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
    casillero       TEXT NOT NULL DEFAULT 'Sin registrar',
    tienda          TEXT NOT NULL DEFAULT 'Sin registrar',
    tipo            TEXT NOT NULL DEFAULT 'Sin definir',
    fecha_pedido    TEXT NOT NULL DEFAULT '',
    fecha_casillero TEXT NOT NULL DEFAULT '',
    fecha_envio     TEXT NOT NULL DEFAULT '',
    fecha_entrega   TEXT NOT NULL DEFAULT '',
    peso            REAL,
    costo_usd       REAL,
    tasa_bcv        REAL,
    tasa_usdt       REAL,
    notas           TEXT NOT NULL DEFAULT '',
    prealertado     INTEGER NOT NULL DEFAULT 0,
    prealerta_fecha TEXT NOT NULL DEFAULT '',
    fingerprint     TEXT NOT NULL DEFAULT '',
    updated_at      TEXT NOT NULL DEFAULT '',
    updated_seq     INTEGER NOT NULL DEFAULT 0,
    deleted         INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS productos (
    id          TEXT PRIMARY KEY,
    envio_id    TEXT NOT NULL,
    nombre      TEXT NOT NULL DEFAULT '',
    valor       REAL,
    cant        REAL,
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

fn current_seq(conn: &Connection) -> Result<i64> {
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

fn envio_fingerprint(e: &Envio) -> String {
    fingerprint(&[
        e.code.clone(),
        e.tracking.clone(),
        e.casillero.clone(),
        e.tienda.clone(),
        e.tipo.clone(),
        e.fecha_pedido.clone(),
        e.fecha_casillero.clone(),
        e.fecha_envio.clone(),
        e.fecha_entrega.clone(),
        format!("{:?}", e.peso),
        format!("{:?}", e.costo_usd),
        format!("{:?}", e.tasa_bcv),
        format!("{:?}", e.tasa_usdt),
        e.notas.clone(),
        e.prealertado.to_string(),
        e.prealerta_fecha.clone(),
    ])
}

fn producto_fingerprint(p: &Producto, hash: Option<&str>) -> String {
    fingerprint(&[
        p.nombre.clone(),
        format!("{:?}", p.valor),
        format!("{:?}", p.cant),
        hash.unwrap_or("").to_string(),
    ])
}

fn fila_fingerprint(f: &Fila) -> String {
    fingerprint(&[f.k.clone(), f.v.clone()])
}

/* ------------------------------------------------------------- guardar */

pub fn save_state(conn: &mut Connection, blobs_dir: &Path, doc: &AppStateDoc) -> Result<SaveReport> {
    let _device = device_id(conn)?;
    let tx = conn.transaction()?;
    // La secuencia se calcula como “siguiente”, pero solo se persiste si el
    // guardado registró algún cambio real: un guardado idéntico no debe
    // consumir un número ni hacer creer a la sincronización que hubo edición.
    let current = current_seq(&tx)?;
    let seq = current + 1;
    let now = Utc::now().to_rfc3339_opts(SecondsFormat::Millis, true);
    let mut cambios = 0usize;

    /* ---------- envíos y sus productos ---------- */
    for e in doc.envios.iter() {
        if e.id.is_empty() {
            continue;
        }

        let fp = envio_fingerprint(e);
        let prev: Option<String> = tx
            .query_row(
                "SELECT fingerprint FROM envios WHERE id = ?1",
                params![e.id],
                |r| r.get(0),
            )
            .optional()?;

        if prev.as_deref() != Some(fp.as_str()) {
            tx.execute(
                "INSERT INTO envios (
                    id, code, tracking, casillero, tienda, tipo,
                    fecha_pedido, fecha_casillero, fecha_envio, fecha_entrega,
                    peso, costo_usd, tasa_bcv, tasa_usdt, notas,
                    prealertado, prealerta_fecha,
                    fingerprint, updated_at, updated_seq, deleted
                 ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10,
                           ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, 0)
                 ON CONFLICT(id) DO UPDATE SET
                    code = excluded.code, tracking = excluded.tracking,
                    casillero = excluded.casillero, tienda = excluded.tienda,
                    tipo = excluded.tipo,
                    fecha_pedido = excluded.fecha_pedido,
                    fecha_casillero = excluded.fecha_casillero,
                    fecha_envio = excluded.fecha_envio,
                    fecha_entrega = excluded.fecha_entrega,
                    peso = excluded.peso, costo_usd = excluded.costo_usd,
                    tasa_bcv = excluded.tasa_bcv, tasa_usdt = excluded.tasa_usdt,
                    notas = excluded.notas, prealertado = excluded.prealertado,
                    prealerta_fecha = excluded.prealerta_fecha,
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
                    e.costo_usd,
                    e.tasa_bcv,
                    e.tasa_usdt,
                    e.notas,
                    i64::from(e.prealertado),
                    e.prealerta_fecha,
                    fp,
                    now,
                    seq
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
                None
            };

            let pfp = producto_fingerprint(p, hash.as_deref());
            let prev: Option<String> = tx
                .query_row(
                    "SELECT fingerprint FROM productos WHERE id = ?1",
                    params![p.id],
                    |r| r.get(0),
                )
                .optional()?;

            if prev.as_deref() != Some(pfp.as_str()) {
                tx.execute(
                    "INSERT INTO productos (
                        id, envio_id, nombre, valor, cant, orden, imagen_hash,
                        fingerprint, updated_at, updated_seq, deleted
                     ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, 0)
                     ON CONFLICT(id) DO UPDATE SET
                        envio_id = excluded.envio_id, nombre = excluded.nombre,
                        valor = excluded.valor, cant = excluded.cant,
                        orden = excluded.orden, imagen_hash = excluded.imagen_hash,
                        fingerprint = excluded.fingerprint,
                        updated_at = excluded.updated_at,
                        updated_seq = excluded.updated_seq,
                        deleted = 0",
                    params![
                        p.id,
                        e.id,
                        p.nombre,
                        p.valor,
                        p.cant,
                        orden as i64,
                        hash,
                        pfp,
                        now,
                        seq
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
        let prev: Option<String> = tx
            .query_row(
                "SELECT fingerprint FROM direcciones WHERE id = ?1",
                params![d.id],
                |r| r.get(0),
            )
            .optional()?;

        if prev.as_deref() != Some(fp.as_str()) {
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
            let prev: Option<String> = tx
                .query_row(
                    "SELECT fingerprint FROM direccion_filas WHERE id = ?1",
                    params![fila_id],
                    |r| r.get(0),
                )
                .optional()?;
            if prev.as_deref() != Some(ffp.as_str()) {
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
                    peso, costo_usd, tasa_bcv, tasa_usdt, notas,
                    prealertado, prealerta_fecha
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
                costo_usd: r.get(11)?,
                tasa_bcv: r.get(12)?,
                tasa_usdt: r.get(13)?,
                notas: r.get(14)?,
                prealertado: r.get::<_, i64>(15)? != 0,
                prealerta_fecha: r.get(16)?,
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
            "SELECT envio_id, id, nombre, valor, cant, imagen_hash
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
                r.get::<_, Option<String>>(5)?,
            ))
        })?;
        for row in rows {
            let (envio_id, id, nombre, valor, cant, hash) = row?;
            let imagen = hash
                .as_deref()
                .and_then(|h| mimes.get(h).map(|m| (h, m)))
                .and_then(|(h, m)| blobs::read_data_url(blobs_dir, h, m).ok())
                .unwrap_or_default();
            if let Some(&i) = index.get(&envio_id) {
                envios[i].productos.push(Producto {
                    id,
                    nombre,
                    valor,
                    cant,
                    imagen,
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

    Ok(Some(AppStateDoc {
        version: Some(1),
        envios,
        direcciones,
    }))
}
