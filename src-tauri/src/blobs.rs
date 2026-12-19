//! Almacén de imágenes direccionado por contenido.
//!
//! Cada imagen se guarda una sola vez con el nombre `<sha256>.bin`. Si dos
//! productos usan la misma captura, comparten archivo; y como el nombre es el
//! hash, sincronizar es copiar archivos que falten, nunca re-subir todo.

use crate::{Error, Result};
use base64::{engine::general_purpose::STANDARD as B64, Engine as _};
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::path::Path;
use std::sync::{Mutex, OnceLock};

#[derive(Clone)]
pub struct SavedBlob {
    pub hash: String,
    pub mime: String,
    pub bytes: i64,
}

fn sha256_hex(bytes: &[u8]) -> String {
    let mut h = Sha256::new();
    h.update(bytes);
    let digest = h.finalize();
    let mut out = String::with_capacity(digest.len() * 2);
    for b in digest {
        use std::fmt::Write;
        let _ = write!(out, "{b:02x}");
    }
    out
}

/// Caché en memoria: data URL (por su sha256) -> blob ya guardado. Evita
/// decodificar y hashear la misma imagen en cada guardado.
fn cache_blobs() -> &'static Mutex<HashMap<String, SavedBlob>> {
    static CACHE: OnceLock<Mutex<HashMap<String, SavedBlob>>> = OnceLock::new();
    CACHE.get_or_init(|| Mutex::new(HashMap::new()))
}

fn cache_lookup(clave: &str) -> Option<SavedBlob> {
    cache_blobs().lock().ok()?.get(clave).cloned()
}

fn cache_insert(clave: String, saved: &SavedBlob) {
    if let Ok(mut mapa) = cache_blobs().lock() {
        if mapa.len() >= 4096 {
            mapa.clear();
        }
        mapa.insert(clave, saved.clone());
    }
}

/// Convierte una data URL (`data:image/png;base64,...`) en un blob en disco.
/// Devuelve el hash con el que se puede volver a leer.
pub fn save_data_url(dir: &Path, data_url: &str) -> Result<SavedBlob> {
    let clave = sha256_hex(data_url.as_bytes());
    if let Some(guardado) = cache_lookup(&clave) {
        if dir.join(format!("{}.bin", guardado.hash)).exists() {
            return Ok(guardado);
        }
    }
    let comma = data_url
        .find(',')
        .ok_or_else(|| Error::Imagen("data URL sin coma separator".into()))?;
    let header = &data_url[..comma];
    let payload = &data_url[comma + 1..];

    if !header.contains("base64") {
        return Err(Error::Imagen("solo se admiten data URLs en base64".into()));
    }

    let mime = header
        .strip_prefix("data:")
        .and_then(|h| h.split(';').next())
        .filter(|m| !m.is_empty())
        .unwrap_or("image/jpeg")
        .to_string();

    let raw = B64
        .decode(payload)
        .map_err(|e| Error::Imagen(format!("base64 inválido: {e}")))?;

    if raw.is_empty() {
        return Err(Error::Imagen("la imagen está vacía".into()));
    }

    let hash = sha256_hex(&raw);
    let path = dir.join(format!("{hash}.bin"));
    if !path.exists() {
        std::fs::write(&path, &raw)?;
    }

    let guardado = SavedBlob {
        hash,
        mime,
        bytes: raw.len() as i64,
    };
    cache_insert(clave, &guardado);
    Ok(guardado)
}

/// Reconstruye la data URL a partir del blob en disco.
pub fn read_data_url(dir: &Path, hash: &str, mime: &str) -> Result<String> {
    let raw = std::fs::read(dir.join(format!("{hash}.bin")))?;
    Ok(format!("data:{mime};base64,{}", B64.encode(raw)))
}

/// `true` si la cadena es una data URL de imagen ya codificada.
pub fn is_data_url(s: &str) -> bool {
    s.starts_with("data:")
}

/// Ruta del archivo de un blob por su hash.
pub fn path_for(dir: &Path, hash: &str) -> std::path::PathBuf {
    dir.join(format!("{hash}.bin"))
}

/// Escribe bytes crudos con el hash indicado (al bajar imágenes de la nube).
pub fn write_raw(dir: &Path, hash: &str, bytes: &[u8]) -> Result<()> {
    std::fs::create_dir_all(dir)?;
    let final_path = path_for(dir, hash);
    if final_path.exists() {
        return Ok(());
    }
    let tmp = dir.join(format!("{hash}.tmp"));
    std::fs::write(&tmp, bytes)?;
    std::fs::rename(&tmp, &final_path)?;
    Ok(())
}

/// Lee los bytes de un blob local.
pub fn read_raw(dir: &Path, hash: &str) -> Result<Vec<u8>> {
    Ok(std::fs::read(path_for(dir, hash))?)
}

/// Hashes de los blobs presentes en disco.
pub fn list_hashes(dir: &Path) -> Result<Vec<String>> {
    if !dir.exists() {
        return Ok(Vec::new());
    }
    let mut out = Vec::new();
    for entry in std::fs::read_dir(dir)? {
        let entry = entry?;
        let name = entry.file_name().to_string_lossy().to_string();
        if let Some(hash) = name.strip_suffix(".bin") {
            out.push(hash.to_string());
        }
    }
    out.sort();
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn tmp() -> std::path::PathBuf {
        let p = std::env::temp_dir().join(format!("prealertapp-blobs-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&p).unwrap();
        p
    }

    const PNG_1PX: &str = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

    #[test]
    fn guarda_y_relee_la_misma_imagen() {
        let dir = tmp();
        let saved = save_data_url(&dir, PNG_1PX).unwrap();
        assert_eq!(saved.mime, "image/png");
        assert!(saved.bytes > 0);
        let back = read_data_url(&dir, &saved.hash, &saved.mime).unwrap();
        assert_eq!(back, PNG_1PX);
    }

    #[test]
    fn dos_guardados_del_mismo_bytes_dan_el_mismo_hash() {
        let dir = tmp();
        let a = save_data_url(&dir, PNG_1PX).unwrap();
        let b = save_data_url(&dir, PNG_1PX).unwrap();
        assert_eq!(a.hash, b.hash);
        let files = std::fs::read_dir(&dir).unwrap().count();
        assert_eq!(files, 1, "debe haber un solo archivo para la misma imagen");
    }

    #[test]
    fn rechaza_data_url_invalida() {
        let dir = tmp();
        assert!(save_data_url(&dir, "hola").is_err());
        assert!(save_data_url(&dir, "data:image/png,hola").is_err());
        assert!(save_data_url(&dir, "data:image/png;base64,@@@").is_err());
    }
}

/// Deduce el tipo de imagen por sus primeros bytes. Necesario porque el tipo
/// vive en una tabla local y un blob descargado de otro equipo llega sin él.
pub fn guess_mime(bytes: &[u8]) -> &'static str {
    if bytes.starts_with(&[0x89, b'P', b'N', b'G']) {
        return "image/png";
    }
    if bytes.starts_with(&[0xFF, 0xD8, 0xFF]) {
        return "image/jpeg";
    }
    if bytes.starts_with(b"GIF8") {
        return "image/gif";
    }
    if bytes.len() > 12 && bytes.starts_with(b"RIFF") && &bytes[8..12] == b"WEBP" {
        return "image/webp";
    }
    "application/octet-stream"
}

/// Igual que `read_data_url`, pero deduciendo el tipo del propio archivo.
pub fn read_data_url_auto(dir: &Path, hash: &str) -> Result<String> {
    let raw = std::fs::read(dir.join(format!("{hash}.bin")))?;
    let mime = guess_mime(&raw);
    Ok(format!("data:{mime};base64,{}", B64.encode(raw)))
}
