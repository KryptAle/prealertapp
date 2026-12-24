//! Transportes de sincronización.
//!
//! Dos implementaciones de la misma interfaz:
//! - [`Folder`]: una carpeta. Sirve con OneDrive, Dropbox, una USB o cualquier
//!   herramienta que replique archivos. No requiere cuenta ni servidor.
//! - [`S3`]: cualquier almacenamiento compatible con S3 (Cloudflare R2,
//!   Backblaze B2, MinIO, Wasabi) usando firma SigV4 propia.
//!
//! Los archivos son sobres cifrados opacos: el transporte nunca ve el contenido.

use crate::{Error, Result};
use hmac::{Hmac, Mac};
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};

type HmacSha256 = Hmac<Sha256>;

pub trait Transport {
    /// Sube (o reemplaza) un objeto.
    fn put(&self, key: &str, bytes: &[u8]) -> Result<()>;
    /// Baja un objeto; `None` si no existe.
    fn get(&self, key: &str) -> Result<Option<Vec<u8>>>;
    /// Lista las claves que empiezan por `prefix`.
    fn list(&self, prefix: &str) -> Result<Vec<String>>;
    /// Tamaño en bytes, si se puede saber sin descargar el objeto.
    /// Es lo que permite saltarse descargas de archivos que no cambiaron.
    fn size(&self, _key: &str) -> Result<Option<u64>> {
        Ok(None)
    }
}

fn hex(bytes: &[u8]) -> String {
    let mut s = String::with_capacity(bytes.len() * 2);
    for b in bytes {
        use std::fmt::Write;
        let _ = write!(s, "{b:02x}");
    }
    s
}

/* ------------------------------- carpeta ------------------------------- */

pub struct Folder {
    pub root: PathBuf,
}

impl Folder {
    pub fn new(root: impl Into<PathBuf>) -> Self {
        Folder { root: root.into() }
    }

    fn path_of(&self, key: &str) -> PathBuf {
        // Las claves se componen internamente ("ops/<uuid>.papp"), pero se
        // sanea igualmente para que un nombre raro no escape de la carpeta.
        let safe: Vec<&str> = key
            .split('/')
            .filter(|p| !p.is_empty() && *p != "." && *p != "..")
            .collect();
        let mut p = self.root.clone();
        for part in safe {
            p.push(part);
        }
        p
    }
}

impl Transport for Folder {
    fn put(&self, key: &str, bytes: &[u8]) -> Result<()> {
        let path = self.path_of(key);
        if let Some(dir) = path.parent() {
            std::fs::create_dir_all(dir)?;
        }
        // Escritura atómica: un archivo a medio escribir no debe verse.
        let tmp = path.with_extension("tmp");
        std::fs::write(&tmp, bytes)?;
        std::fs::rename(&tmp, &path)?;
        Ok(())
    }

    fn get(&self, key: &str) -> Result<Option<Vec<u8>>> {
        let path = self.path_of(key);
        if !path.exists() {
            return Ok(None);
        }
        Ok(Some(std::fs::read(path)?))
    }

    fn list(&self, prefix: &str) -> Result<Vec<String>> {
        let dir = self.path_of(prefix);
        if !dir.exists() {
            return Ok(Vec::new());
        }
        let mut out = Vec::new();
        for entry in std::fs::read_dir(&dir)? {
            let entry = entry?;
            if entry.file_type()?.is_file() {
                let name = entry.file_name().to_string_lossy().to_string();
                if name.ends_with(".tmp") {
                    continue;
                }
                out.push(format!("{}/{}", prefix.trim_end_matches('/'), name));
            }
        }
        out.sort();
        Ok(out)
    }

    fn size(&self, key: &str) -> Result<Option<u64>> {
        Ok(std::fs::metadata(self.path_of(key)).ok().map(|m| m.len()))
    }
}

/* --------------------------------- S3 ---------------------------------- */

pub struct S3 {
    pub endpoint: String,
    pub bucket: String,
    pub region: String,
    pub access_key: String,
    pub secret_key: String,
}

const EMPTY_SHA: &str = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

fn sha256_hex(data: &[u8]) -> String {
    let mut h = Sha256::new();
    h.update(data);
    hex(&h.finalize())
}

fn hmac(key: &[u8], data: &[u8]) -> Vec<u8> {
    let mut mac = HmacSha256::new_from_slice(key).expect("HMAC admite cualquier longitud");
    mac.update(data);
    mac.finalize().into_bytes().to_vec()
}

fn signing_key(secret: &str, date: &str, region: &str, service: &str) -> Vec<u8> {
    let k_date = hmac(format!("AWS4{secret}").as_bytes(), date.as_bytes());
    let k_region = hmac(&k_date, region.as_bytes());
    let k_service = hmac(&k_region, service.as_bytes());
    hmac(&k_service, b"aws4_request")
}

/// Firma SigV4 para una petición con cuerpo conocido.
///
/// `extra` son cabeceras adicionales que deben firmarse (por ejemplo `range`);
/// se ordenan alfabéticamente como exige el estándar.
#[allow(clippy::too_many_arguments)]
pub fn sign_v4(
    method: &str,
    host: &str,
    path: &str,
    query: &str,
    payload_hash: &str,
    amz_date: &str,
    region: &str,
    access_key: &str,
    secret_key: &str,
    extra: &[(&str, &str)],
) -> String {
    let date = &amz_date[..8];
    let service = "s3";

    let mut headers: Vec<(String, String)> = vec![
        ("host".to_string(), host.to_string()),
        (
            "x-amz-content-sha256".to_string(),
            payload_hash.to_string(),
        ),
        ("x-amz-date".to_string(), amz_date.to_string()),
    ];
    for (k, v) in extra {
        headers.push((k.to_lowercase(), v.trim().to_string()));
    }
    headers.sort_by(|a, b| a.0.cmp(&b.0));

    let canonical_headers: String = headers
        .iter()
        .map(|(k, v)| format!("{k}:{v}\n"))
        .collect();
    let signed_headers = headers
        .iter()
        .map(|(k, _)| k.as_str())
        .collect::<Vec<_>>()
        .join(";");

    let canonical_request = format!(
        "{method}\n{path}\n{query}\n{canonical_headers}\n{signed_headers}\n{payload_hash}"
    );
    let scope = format!("{date}/{region}/{service}/aws4_request");
    let string_to_sign = format!(
        "AWS4-HMAC-SHA256\n{amz_date}\n{scope}\n{}",
        sha256_hex(canonical_request.as_bytes())
    );
    let key = signing_key(secret_key, date, region, service);
    let signature = hex(&hmac(&key, string_to_sign.as_bytes()));

    format!(
        "AWS4-HMAC-SHA256 Credential={access_key}/{scope}, SignedHeaders={signed_headers}, Signature={signature}"
    )
}

fn now_amz() -> (String, String) {
    let now = chrono::Utc::now();
    (
        now.format("%Y%m%dT%H%M%SZ").to_string(),
        now.format("%Y%m%d").to_string(),
    )
}

impl S3 {
    fn request(&self, method: &str, key: &str, query: &str, body: Option<&[u8]>) -> Result<(u16, Vec<u8>)> {
        let host = self
            .endpoint
            .trim_start_matches("https://")
            .trim_start_matches("http://")
            .trim_end_matches('/')
            .to_string();
        let path = format!("/{}/{}", self.bucket, key);
        let payload_hash = body.map(sha256_hex).unwrap_or_else(|| EMPTY_SHA.to_string());
        let (amz_date, _) = now_amz();

        let auth = sign_v4(
            method,
            &host,
            &path,
            query,
            &payload_hash,
            &amz_date,
            &self.region,
            &self.access_key,
            &self.secret_key,
            &[],
        );

        let url = if query.is_empty() {
            format!("{}{}", self.endpoint.trim_end_matches('/'), path)
        } else {
            format!("{}{}?{}", self.endpoint.trim_end_matches('/'), path, query)
        };

        let agent = ureq::AgentBuilder::new()
            .timeout_connect(std::time::Duration::from_secs(10))
            .timeout_read(std::time::Duration::from_secs(30))
            .build();

        let mut req = agent
            .request(method, &url)
            .set("x-amz-content-sha256", &payload_hash)
            .set("x-amz-date", &amz_date)
            .set("authorization", &auth);

        let resp = if let Some(b) = body {
            req = req.set("content-type", "application/octet-stream");
            req.send_bytes(b)
        } else {
            req.call()
        };

        match resp {
            Ok(r) => {
                let status = r.status();
                let mut buf = Vec::new();
                let mut reader = r.into_reader();
                std::io::Read::read_to_end(&mut reader, &mut buf)
                    .map_err(|e| Error::Red(format!("lectura: {e}")))?;
                Ok((status, buf))
            }
            Err(ureq::Error::Status(code, r)) => {
                let mut buf = Vec::new();
                let mut reader = r.into_reader();
                let _ = std::io::Read::read_to_end(&mut reader, &mut buf);
                Ok((code, buf))
            }
            Err(e) => Err(Error::Red(format!("conexión: {e}"))),
        }
    }
}

impl S3 {
    fn head_size(&self, key: &str) -> Result<Option<u64>> {
        let host = self
            .endpoint
            .trim_start_matches("https://")
            .trim_start_matches("http://")
            .trim_end_matches('/')
            .to_string();
        let path = format!("/{}/{}", self.bucket, key);
        let (amz_date, _) = now_amz();
        let auth = sign_v4(
            "HEAD",
            &host,
            &path,
            "",
            EMPTY_SHA,
            &amz_date,
            &self.region,
            &self.access_key,
            &self.secret_key,
            &[],
        );
        let url = format!("{}{}", self.endpoint.trim_end_matches('/'), path);
        let agent = ureq::AgentBuilder::new()
            .timeout_connect(std::time::Duration::from_secs(8))
            .timeout_read(std::time::Duration::from_secs(15))
            .build();
        let resp = agent
            .request("HEAD", &url)
            .set("x-amz-content-sha256", EMPTY_SHA)
            .set("x-amz-date", &amz_date)
            .set("authorization", &auth)
            .call();
        match resp {
            Ok(r) => Ok(r
                .header("content-length")
                .and_then(|v| v.parse::<u64>().ok())),
            Err(ureq::Error::Status(404, _)) => Ok(None),
            Err(ureq::Error::Status(code, _)) => Err(Error::Red(format!("consulta fallida ({code})"))),
            Err(e) => Err(Error::Red(format!("conexión: {e}"))),
        }
    }
}

impl Transport for S3 {
    fn size(&self, key: &str) -> Result<Option<u64>> {
        self.head_size(key)
    }

    fn put(&self, key: &str, bytes: &[u8]) -> Result<()> {
        let (status, body) = self.request("PUT", key, "", Some(bytes))?;
        if (200..300).contains(&status) {
            Ok(())
        } else {
            Err(Error::Red(format!(
                "subida rechazada ({status}): {}",
                String::from_utf8_lossy(&body).chars().take(200).collect::<String>()
            )))
        }
    }

    fn get(&self, key: &str) -> Result<Option<Vec<u8>>> {
        let (status, body) = self.request("GET", key, "", None)?;
        match status {
            200 => Ok(Some(body)),
            404 => Ok(None),
            _ => {
                let detalle: String = String::from_utf8_lossy(&body).chars().take(300).collect();
                Err(Error::Red(format!("descarga fallida ({status}): {detalle}")))
            }
        }
    }

    fn list(&self, prefix: &str) -> Result<Vec<String>> {
        let query = format!("list-type=2&prefix={}", urlencode(prefix));
        let (status, body) = self.request("GET", "", &query, None)?;
        if status != 200 {
            let detalle: String = String::from_utf8_lossy(&body).chars().take(300).collect();
            return Err(Error::Red(format!("listado fallido ({status}): {detalle}")));
        }
        // Extracción directa de <Key>…</Key>; no hace falta un parser XML.
        let text = String::from_utf8_lossy(&body);
        let mut out = Vec::new();
        let mut rest = text.as_ref();
        while let Some(start) = rest.find("<Key>") {
            let after = &rest[start + 5..];
            match after.find("</Key>") {
                Some(end) => {
                    out.push(after[..end].to_string());
                    rest = &after[end + 6..];
                }
                None => break,
            }
        }
        out.sort();
        Ok(out)
    }
}

/* ---------------------------- Durable Object ---------------------------- */

/// Worker de sincronización de Prealertapp.
pub const DURABLE_SYNC_URL: &str = "https://prealert-sync.ale-aguilera-ve.workers.dev";

/// Guarda los archivos de operaciones dentro del Durable Object (SQLite).
/// Las imágenes (`blobs/...`) se siguen enviando por el transporte anterior.
pub struct DoSync {
    base: String,
    token: String,
    blobs: Option<Box<dyn Transport>>,
}

impl DoSync {
    pub fn new(base: &str, frase: &str, blobs: Option<Box<dyn Transport>>) -> Self {
        Self {
            base: base.trim_end_matches('/').to_string(),
            token: sha256_hex(frase.as_bytes()),
            blobs,
        }
    }

    fn es_blob(key: &str) -> bool {
        key.starts_with("blobs/")
    }

    fn request(&self, method: &str, query: &str, body: Option<&[u8]>) -> Result<(u16, Vec<u8>)> {
        let url = format!("{}/api/ops?{}&token={}", self.base, query, self.token);
        let agent = ureq::AgentBuilder::new()
            .timeout_connect(std::time::Duration::from_secs(10))
            .timeout_read(std::time::Duration::from_secs(30))
            .build();
        let mut req = agent.request(method, &url);
        if body.is_some() {
            req = req.set("content-type", "application/octet-stream");
        }
        let resp = if let Some(b) = body {
            req.send_bytes(b)
        } else {
            req.call()
        };
        match resp {
            Ok(r) => {
                let status = r.status();
                let mut buf = Vec::new();
                let mut reader = r.into_reader();
                std::io::Read::read_to_end(&mut reader, &mut buf)
                    .map_err(|e| Error::Red(format!("lectura DO: {e}")))?;
                Ok((status, buf))
            }
            Err(ureq::Error::Status(code, r)) => {
                let mut buf = Vec::new();
                let mut reader = r.into_reader();
                let _ = std::io::Read::read_to_end(&mut reader, &mut buf);
                Ok((code, buf))
            }
            Err(e) => Err(Error::Red(format!("conexión DO: {e}"))),
        }
    }
}

impl Transport for DoSync {
    fn put(&self, key: &str, bytes: &[u8]) -> Result<()> {
        if Self::es_blob(key) {
            return match &self.blobs {
                Some(b) => b.put(key, bytes),
                None => Ok(()),
            };
        }
        let query = format!("key={}", urlencode(key));
        let (status, body) = self.request("PUT", &query, Some(bytes))?;
        if (200..300).contains(&status) {
            Ok(())
        } else {
            Err(Error::Red(format!(
                "DO rechazó la subida ({status}): {}",
                String::from_utf8_lossy(&body).chars().take(200).collect::<String>()
            )))
        }
    }

    fn get(&self, key: &str) -> Result<Option<Vec<u8>>> {
        if Self::es_blob(key) {
            return match &self.blobs {
                Some(b) => b.get(key),
                None => Ok(None),
            };
        }
        let query = format!("key={}", urlencode(key));
        let (status, body) = self.request("GET", &query, None)?;
        match status {
            200 => Ok(Some(body)),
            404 => Ok(None),
            _ => Err(Error::Red(format!("DO falló al bajar ({status})"))),
        }
    }

    fn list(&self, prefix: &str) -> Result<Vec<String>> {
        if prefix.starts_with("blobs/") {
            return match &self.blobs {
                Some(b) => b.list(prefix),
                None => Ok(Vec::new()),
            };
        }
        let query = format!("prefix={}", urlencode(prefix));
        let (status, body) = self.request("GET", &query, None)?;
        if status != 200 {
            return Err(Error::Red(format!("DO falló al listar ({status})")));
        }
        let value: serde_json::Value = serde_json::from_slice(&body)?;
        let mut out: Vec<String> = value
            .get("keys")
            .and_then(|k| k.as_array())
            .map(|a| a.iter().filter_map(|x| x.as_str().map(|s| s.to_string())).collect())
            .unwrap_or_default();
        out.sort();
        Ok(out)
    }
}

fn urlencode(s: &str) -> String {
    // RFC 3986 estricto: la barra TAMBIÉN se codifica (%2F). Si no, la cadena
    // canónica no coincide con la que recalcula el servidor y responde 403.
    let mut out = String::new();
    for b in s.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(b as char)
            }
            _ => out.push_str(&format!("%{b:02X}")),
        }
    }
    out
}

/// Ruta por defecto de la carpeta de sincronización, junto a los datos.
pub fn default_folder(app_data: &Path) -> PathBuf {
    app_data.join("sync")
}

#[cfg(test)]
mod tests {
    use super::*;

    fn tmp() -> PathBuf {
        let p = std::env::temp_dir().join(format!("prealertapp-tr-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&p).unwrap();
        p
    }

    #[test]
    fn la_carpeta_guarda_lista_y_lee() {
        let dir = tmp();
        let t = Folder::new(&dir);
        assert!(t.get("ops/a.papp").unwrap().is_none());
        t.put("ops/a.papp", b"hola").unwrap();
        t.put("ops/b.papp", b"mundo").unwrap();
        assert_eq!(t.get("ops/a.papp").unwrap().unwrap(), b"hola");
        let mut claves = t.list("ops/").unwrap();
        claves.sort();
        assert_eq!(claves, vec!["ops/a.papp".to_string(), "ops/b.papp".to_string()]);
    }

    #[test]
    fn la_carpeta_no_permite_escapar() {
        let dir = tmp();
        let t = Folder::new(&dir);
        t.put("../../fuera.txt", b"x").unwrap();
        let fuera = dir.parent().unwrap().join("fuera.txt");
        assert!(!fuera.exists(), "no debe escribir fuera de la carpeta");
    }

    #[test]
    fn la_firma_sigv4_coincide_con_el_ejemplo_de_aws() {
        // Ejemplo oficial "GET Object": GET /test.txt con Range: bytes=0-9.
        let firma = sign_v4(
            "GET",
            "examplebucket.s3.amazonaws.com",
            "/test.txt",
            "",
            "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
            "20130524T000000Z",
            "us-east-1",
            "AKIAIOSFODNN7EXAMPLE",
            "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
            &[("range", "bytes=0-9")],
        );
        assert!(
            firma.contains("Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41"),
            "firma obtenida: {firma}"
        );
        assert!(firma.contains("SignedHeaders=host;range;x-amz-content-sha256;x-amz-date"));
    }

    #[test]
    fn la_firma_es_reproducible() {
        let a = sign_v4("GET", "h", "/p", "", EMPTY_SHA, "20130524T000000Z", "auto", "k", "s", &[]);
        let b = sign_v4("GET", "h", "/p", "", EMPTY_SHA, "20130524T000000Z", "auto", "k", "s", &[]);
        assert_eq!(a, b);
    }
}
