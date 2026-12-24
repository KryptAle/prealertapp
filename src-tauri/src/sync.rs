//! Fase 3 — piezas de sincronización.
//!
//! Este módulo contiene lo que **no** depende de la red:
//! - el formato de una operación remota (`RemoteOp`) y sus cargas por entidad;
//! - la regla de fusión (quién gana entre dos versiones del mismo registro);
//! - el sobre cifrado del archivo de operaciones.
//!
//! El transporte (subir/bajar a un bucket S3) se construye sobre esto.

use crate::{Error, Result};
use argon2::Argon2;
use chacha20poly1305::aead::{Aead, AeadCore, KeyInit, OsRng};
use chacha20poly1305::{Key, XChaCha20Poly1305, XNonce};
use serde::{Deserialize, Serialize};

/// Entidades sincronizables. Cada una vive en su propia tabla.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Entity {
    Envio,
    Producto,
    Direccion,
    Fila,
    Marketplace,
}

impl Entity {
    pub fn as_str(&self) -> &'static str {
        match self {
            Entity::Envio => "envio",
            Entity::Producto => "producto",
            Entity::Direccion => "direccion",
            Entity::Fila => "fila",
            Entity::Marketplace => "marketplace",
        }
    }

    pub fn parse(s: &str) -> Option<Entity> {
        match s {
            "envio" => Some(Entity::Envio),
            "producto" => Some(Entity::Producto),
            "direccion" => Some(Entity::Direccion),
            "fila" => Some(Entity::Fila),
            "marketplace" => Some(Entity::Marketplace),
            _ => None,
        }
    }
}

/// Una fila versionada tal como viaja entre dispositivos.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RemoteOp {
    pub entity: Entity,
    pub id: String,
    pub updated_at: String,
    pub updated_seq: i64,
    /// Desempate determinista cuando dos equipos escriben en el mismo milisegundo.
    pub device_id: String,
    pub deleted: bool,
    pub data: serde_json::Value,
}

/* ------------------------------- cargas ------------------------------- */

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct EnvioRow {
    pub id: String,
    pub code: String,
    pub tracking: String,
    pub guia_casillero: String,
    pub casillero: String,
    pub tienda: String,
    pub tipo: String,
    pub fecha_pedido: String,
    pub fecha_casillero: String,
    pub fecha_envio: String,
    pub fecha_entrega: String,
    pub peso: Option<f64>,
    pub volumen: Option<f64>,
    pub costo_usd: Option<f64>,
    pub tasa_bcv: Option<f64>,
    pub tasa_usdt: Option<f64>,
    pub notas: String,
    pub prealertado: bool,
    pub prealerta_fecha: String,
    pub archivado: bool,
    pub eliminado_en: String,
    pub fingerprint: String,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ProductoRow {
    pub id: String,
    pub envio_id: String,
    pub nombre: String,
    pub valor: Option<f64>,
    pub cant: Option<f64>,
    pub venta: Option<f64>,
    pub orden: i64,
    pub imagen_hash: Option<String>,
    pub fingerprint: String,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct MarketplaceRow {
    pub id: String,
    pub nombre: String,
    pub pais: String,
    pub orden: i64,
    pub fingerprint: String,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct DireccionRow {
    pub id: String,
    pub nombre: String,
    pub subtitulo: String,
    pub orden: i64,
    pub fingerprint: String,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct FilaRow {
    pub id: String,
    pub dir_id: String,
    pub k: String,
    pub v: String,
    pub orden: i64,
    pub fingerprint: String,
}

/* ------------------------------- fusión ------------------------------- */

/// ¿Gana la versión remota sobre la local?
///
/// Regla: gana `(updated_at, device_id)` mayor en orden lexicográfico. El
/// `updated_seq` **no** se compara entre equipos: es un contador por
/// dispositivo y solo sirve como cursor de lectura.
///
/// Con un reloj de pared desfasado el desempate puede elegir mal; por eso
/// `apply_ops` devuelve los conflictos para poder revisarlos.
pub fn remote_wins(remote_at: &str, remote_dev: &str, local_at: Option<&str>, local_dev: Option<&str>) -> bool {
    match local_at {
        None => true,
        Some(la) => {
            let ld = local_dev.unwrap_or("");
            (remote_at, remote_dev) > (la, ld)
        }
    }
}

/// Resultado de aplicar operaciones remotas.
#[derive(Debug, Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MergeReport {
    pub aplicadas: usize,
    pub omitidas: usize,
    pub conflictos: usize,
    pub desconocidas: usize,
}

/* ------------------------------- cifrado ------------------------------ */

const MAGIC: &[u8; 5] = b"PAPP1";
const SALT_LEN: usize = 16;
const NONCE_LEN: usize = 24;

fn derive_key(passphrase: &str, salt: &[u8]) -> Result<[u8; 32]> {
    let mut key = [0u8; 32];
    Argon2::default()
        .hash_password_into(passphrase.as_bytes(), salt, &mut key)
        .map_err(|e| Error::Cifrado(format!("derivación de llave: {e}")))?;
    Ok(key)
}

/// Cifra un bloque de bytes con una frase.
///
/// Formato: `PAPP1` | salt(16) | nonce(24) | ciphertext+tag
pub fn encrypt(passphrase: &str, plain: &[u8]) -> Result<Vec<u8>> {
    if passphrase.trim().len() < 8 {
        return Err(Error::Cifrado(
            "la frase debe tener al menos 8 caracteres".into(),
        ));
    }
    let mut salt = [0u8; SALT_LEN];
    {
        use rand::RngCore;
        rand::rngs::OsRng.fill_bytes(&mut salt);
    }
    let key = derive_key(passphrase, &salt)?;
    let cipher = XChaCha20Poly1305::new(Key::from_slice(&key));
    let nonce = XChaCha20Poly1305::generate_nonce(&mut OsRng);
    let ciphertext = cipher
        .encrypt(&nonce, plain)
        .map_err(|e| Error::Cifrado(format!("cifrado: {e}")))?;

    let mut out = Vec::with_capacity(MAGIC.len() + SALT_LEN + NONCE_LEN + ciphertext.len());
    out.extend_from_slice(MAGIC);
    out.extend_from_slice(&salt);
    out.extend_from_slice(&nonce);
    out.extend_from_slice(&ciphertext);
    Ok(out)
}

/// Descifra lo producido por [`encrypt`].
pub fn decrypt(passphrase: &str, blob: &[u8]) -> Result<Vec<u8>> {
    let head = MAGIC.len() + SALT_LEN + NONCE_LEN;
    if blob.len() <= head || &blob[..MAGIC.len()] != MAGIC {
        return Err(Error::Cifrado("el archivo no es un sobre válido".into()));
    }
    let salt = &blob[MAGIC.len()..MAGIC.len() + SALT_LEN];
    let nonce_start = MAGIC.len() + SALT_LEN;
    let nonce = &blob[nonce_start..nonce_start + NONCE_LEN];
    let ciphertext = &blob[head..];

    let key = derive_key(passphrase, salt)?;
    let cipher = XChaCha20Poly1305::new(Key::from_slice(&key));
    cipher
        .decrypt(XNonce::from_slice(nonce), ciphertext)
        .map_err(|_| Error::Cifrado("frase incorrecta o archivo alterado".into()))
}

/// Exporta operaciones a JSON Lines (una por línea) y las cifra.
pub fn encode_ops(passphrase: &str, ops: &[RemoteOp]) -> Result<Vec<u8>> {
    let mut plain = String::new();
    for op in ops {
        plain.push_str(&serde_json::to_string(op)?);
        plain.push('\n');
    }
    encrypt(passphrase, plain.as_bytes())
}

/// Descifra y reconstruye las operaciones.
pub fn decode_ops(passphrase: &str, blob: &[u8]) -> Result<Vec<RemoteOp>> {
    let plain = decrypt(passphrase, blob)?;
    let text = String::from_utf8(plain)
        .map_err(|e| Error::Cifrado(format!("contenido no es UTF-8: {e}")))?;
    let mut ops = Vec::new();
    for line in text.lines() {
        let line = line.trim();
        if line.is_empty() {
            continue;
        }
        ops.push(serde_json::from_str(line)?);
    }
    Ok(ops)
}

/* ---------------------------- sincronizar ----------------------------- */

use crate::db;
use crate::transport::Transport;
use rusqlite::Connection;

#[derive(Debug, Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncReport {
    pub enviadas: usize,
    pub recibidas: usize,
    pub aplicadas: usize,
    pub omitidas: usize,
    pub conflictos: usize,
    pub archivos: usize,
    pub imagenes_subidas: usize,
    pub imagenes_bajadas: usize,
}

/// Un ciclo completo: sube el estado propio y aplica el de los demás.
///
/// Cada dispositivo publica **un archivo con todas sus filas** (`ops/<id>.papp`).
/// No es incremental todavía: el conjunto es pequeño, y enviar el estado
/// completo —tumbas incluidas— evita tener que negociar cursores. Optimizarlo
/// es una mejora futura, no un requisito de corrección.
pub fn sync_now(
    tr: &dyn Transport,
    conn: &mut Connection,
    blobs_dir: &std::path::Path,
    passphrase: &str,
) -> Result<SyncReport> {
    let device = db::device_id(conn)?;
    let mut report = SyncReport::default();

    // Solo se re-sube si hubo cambios desde la última sincronización correcta:
    // re-cifrar y re-subir el estado entero en cada ciclo es lo que más tarda.
    let seq_actual = db::current_seq(conn)?;
    let ultima = db::meta_get_str(conn, "ultima_sync_seq")?
        .and_then(|s| s.parse::<i64>().ok())
        .unwrap_or(-1);

    if seq_actual != ultima {
        let propias = db::export_ops(conn, 0, 100_000)?;
        let blob = encode_ops(passphrase, &propias)?;
        tr.put(&format!("ops/{device}.papp"), &blob)?;
        report.enviadas = propias.len();
        db::meta_set_str(conn, "ultima_sync_seq", &seq_actual.to_string())?;
    }

    for key in tr.list("ops/")? {
        if key.contains(&device) {
            continue;
        }
        // Si el archivo del otro equipo no cambió de tamaño, no hace falta bajarlo
        // ni descifrarlo: es una petición menos por cada ciclo de sincronización.
        let marca = format!("sync_size_{}", key.replace(['/', '.'], "_"));
        let tam = tr.size(&key).unwrap_or(None);
        let guardado = db::meta_get_str(conn, &marca)?
            .and_then(|s| s.parse::<u64>().ok());
        if let (Some(t), Some(g)) = (tam, guardado) {
            if t == g {
                continue;
            }
        }

        let Some(bytes) = tr.get(&key)? else { continue };
        let remotas = decode_ops(passphrase, &bytes)?;
        report.recibidas += remotas.len();
        let r = db::apply_ops(conn, &remotas)?;
        report.aplicadas += r.aplicadas;
        report.omitidas += r.omitidas;
        report.conflictos += r.conflictos;
        report.archivos += 1;
        if let Some(t) = tam {
            db::meta_set_str(conn, &marca, &t.to_string())?;
        }
    }

    // Las imágenes viajan aparte: el nombre del archivo ES su hash, así que no
    // hay conflicto posible y no hace falta versionarlas.
    let mut locales = crate::blobs::list_hashes(blobs_dir)?;
    locales.sort();
    let huella_local = locales.join(",");
    let huella_previa = db::meta_get_str(conn, "blobs_local_fingerprint")?;
    let blobs_pendientes = db::meta_get_str(conn, "blobs_pendientes")?.as_deref() == Some("1");
    // Sondeo sin novedades: no se listan ni recorren las imágenes. Solo se
    // salta si la tanda anterior terminó bien y la lista local no cambió.
    if report.enviadas == 0
        && report.archivos == 0
        && !blobs_pendientes
        && huella_previa.as_deref() == Some(huella_local.as_str())
    {
        return Ok(report);
    }
    db::meta_set_str(conn, "blobs_pendientes", "1")?;
    let remotas = tr.list("blobs/")?;

    for hash in &locales {
        let clave = format!("blobs/{hash}.bin");
        if !remotas.iter().any(|k| k == &clave) {
            if let Ok(bytes) = crate::blobs::read_raw(blobs_dir, hash) {
                tr.put(&clave, &bytes)?;
                report.imagenes_subidas += 1;
            }
        }
    }

    for clave in &remotas {
        let Some(hash) = clave
            .strip_prefix("blobs/")
            .and_then(|s| s.strip_suffix(".bin"))
        else {
            continue;
        };
        if locales.iter().any(|h| h == hash) {
            continue;
        }
        if let Some(bytes) = tr.get(clave)? {
            crate::blobs::write_raw(blobs_dir, hash, &bytes)?;
            report.imagenes_bajadas += 1;
        }
    }

    db::meta_set_str(conn, "blobs_local_fingerprint", &huella_local)?;
    db::meta_set_str(conn, "blobs_pendientes", "0")?;
    Ok(report)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn op(id: &str) -> RemoteOp {
        RemoteOp {
            entity: Entity::Envio,
            id: id.into(),
            updated_at: "2026-01-01T00:00:00.000Z".into(),
            updated_seq: 1,
            device_id: "dev-a".into(),
            deleted: false,
            data: serde_json::json!({"id": id, "code": "ENV-001"}),
        }
    }

    #[test]
    fn el_cifrado_ida_y_vuelta_conserva_las_operaciones() {
        let ops = vec![op("a"), op("b")];
        let blob = encode_ops("frase-secreta", &ops).unwrap();
        assert!(blob.starts_with(b"PAPP1"));
        let back = decode_ops("frase-secreta", &blob).unwrap();
        assert_eq!(back.len(), 2);
        assert_eq!(back[1].id, "b");
        assert_eq!(back[0].entity, Entity::Envio);
    }

    #[test]
    fn una_frase_incorrecta_no_abre_el_sobre() {
        let blob = encode_ops("frase-secreta", &[op("a")]).unwrap();
        assert!(decode_ops("otra-frase", &blob).is_err());
    }

    #[test]
    fn un_archivo_alterado_falla() {
        let mut blob = encode_ops("frase-secreta", &[op("a")]).unwrap();
        let last = blob.len() - 1;
        blob[last] ^= 0xff;
        assert!(decode_ops("frase-secreta", &blob).is_err());
    }

    #[test]
    fn dos_cifrados_del_mismo_texto_dan_bytes_distintos() {
        let a = encrypt("frase-secreta", b"hola").unwrap();
        let b = encrypt("frase-secreta", b"hola").unwrap();
        assert_ne!(a, b, "el salt y el nonce deben ser aleatorios");
    }

    #[test]
    fn la_frase_corta_se_rechaza() {
        assert!(encrypt("corta", b"x").is_err());
    }

    #[test]
    fn la_regla_de_fusion_es_determinista() {
        // sin versión local gana el remoto
        assert!(remote_wins("2026-01-01T00:00:00Z", "a", None, None));
        // más reciente gana
        assert!(remote_wins("2026-01-02T00:00:00Z", "a", Some("2026-01-01T00:00:00Z"), Some("b")));
        // más antiguo pierde
        assert!(!remote_wins("2025-12-31T00:00:00Z", "a", Some("2026-01-01T00:00:00Z"), Some("b")));
        // empate de fecha: desempata el id de dispositivo
        assert!(remote_wins("2026-01-01T00:00:00Z", "b", Some("2026-01-01T00:00:00Z"), Some("a")));
        assert!(!remote_wins("2026-01-01T00:00:00Z", "a", Some("2026-01-01T00:00:00Z"), Some("b")));
    }
}
