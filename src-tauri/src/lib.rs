//! Punto de entrada de la librería y comandos que expone a la interfaz.

pub mod blobs;
pub mod db;
pub mod model;
pub mod sync;
pub mod transport;

use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{Manager, State};


#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error("base de datos: {0}")]
    Sql(#[from] rusqlite::Error),
    #[error("entrada/salida: {0}")]
    Io(#[from] std::io::Error),
    #[error("json: {0}")]
    Json(#[from] serde_json::Error),
    #[error("imagen: {0}")]
    Imagen(String),
    #[error("cifrado: {0}")]
    Cifrado(String),
    #[error("red: {0}")]
    Red(String),
    #[error("{0}")]
    App(String),
}

pub type Result<T> = std::result::Result<T, Error>;

/// Estado compartido: una conexión y el directorio de imágenes.
pub struct Db {
    pub conn: Mutex<rusqlite::Connection>,
    pub blobs: PathBuf,
}

#[tauri::command]
async fn load_state(app: tauri::AppHandle) -> std::result::Result<Option<model::AppStateDoc>, String> {
    tauri::async_runtime::spawn_blocking(move || -> std::result::Result<Option<model::AppStateDoc>, String> {
        let state = app.state::<Db>();
        let conn = state.conn.lock().map_err(|e| e.to_string())?;
        db::load_state(&conn, &state.blobs).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| format!("tarea de carga: {e}"))?
}

#[cfg(windows)]
#[link(name = "Dwmapi")]
extern "system" {
    fn DwmSetWindowAttribute(
        hwnd: isize,
        dw_attribute: u32,
        pv_attribute: *const core::ffi::c_void,
        cb_attribute: u32,
    ) -> i32;
}

/// Pinta la barra de título nativa de Windows con el plum/oro de la app.
/// `DWMWA_CAPTION_COLOR`, `DWMWA_TEXT_COLOR` y `DWMWA_BORDER_COLOR` están
/// disponibles desde Windows 11 (build 22000+); en versiones anteriores el
/// color personalizado se ignora y queda el modo oscuro normal.
#[cfg(windows)]
fn pintar_barra_ventana(window: &tauri::WebviewWindow) {
    const DWMWA_USE_IMMERSIVE_DARK_MODE: u32 = 20;
    const DWMWA_BORDER_COLOR: u32 = 34;
    const DWMWA_CAPTION_COLOR: u32 = 35;
    const DWMWA_TEXT_COLOR: u32 = 36;
    let Ok(hwnd) = window.hwnd() else { return; };
    let hwnd = hwnd.0 as isize;
    // COLORREF es 0x00BBGGRR. Fondo ciruela, texto crema y borde oro suave.
    let caption: u32 = 0x521E3A;
    let text: u32 = 0xD6F4FF;
    let border: u32 = 0x874B6E;
    let oscuro: i32 = 1;
    unsafe {
        let _ = DwmSetWindowAttribute(hwnd, DWMWA_USE_IMMERSIVE_DARK_MODE,
            (&oscuro as *const i32).cast(), std::mem::size_of::<i32>() as u32);
        let _ = DwmSetWindowAttribute(hwnd, DWMWA_BORDER_COLOR,
            (&border as *const u32).cast(), std::mem::size_of::<u32>() as u32);
        let _ = DwmSetWindowAttribute(hwnd, DWMWA_CAPTION_COLOR,
            (&caption as *const u32).cast(), std::mem::size_of::<u32>() as u32);
        let _ = DwmSetWindowAttribute(hwnd, DWMWA_TEXT_COLOR,
            (&text as *const u32).cast(), std::mem::size_of::<u32>() as u32);
    }
}

/// Sincroniza la apariencia del marco nativo con el tema elegido en la app.
/// En Windows pinta la barra de título con los colores de la app; en Linux
/// pide a GTK el modo oscuro/claro (el gestor de ventanas decide si lo dibuja).
#[tauri::command]
fn set_window_theme(window: tauri::WebviewWindow, theme: String) -> std::result::Result<(), String> {
    #[cfg(not(target_os = "android"))]
    {
        let t = if theme == "dark" { tauri::Theme::Dark } else { tauri::Theme::Light };
        window.set_theme(Some(t)).map_err(|e| e.to_string())?;
        #[cfg(windows)]
        pintar_barra_ventana(&window);
    }
    #[cfg(target_os = "android")]
    {
        let _ = (window, theme);
    }
    Ok(())
}

/// Abre un enlace de seguimiento de ParcelsApp en el navegador predeterminado
/// del equipo. En Android se usa el puente nativo con ACTION_VIEW.
#[tauri::command]
fn abrir_url_externa(url: String) -> std::result::Result<(), String> {
    if !url.starts_with("https://parcelsapp.com/")
        || url.len() > 2048
        || url.chars().any(|c| c.is_whitespace() || c.is_control())
    {
        return Err("Solo se permite abrir enlaces de rastreo de ParcelsApp".to_string());
    }
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("rundll32.exe")
            .args(["url.dll,FileProtocolHandler", url.as_str()])
            .spawn()
            .map(|_| ())
            .map_err(|e| format!("No se pudo abrir el navegador: {e}"))
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(&url)
            .spawn()
            .map(|_| ())
            .map_err(|e| format!("No se pudo abrir el navegador: {e}"))
    }
    #[cfg(all(unix, not(target_os = "macos"), not(target_os = "android")))]
    {
        std::process::Command::new("xdg-open")
            .arg(&url)
            .spawn()
            .map(|_| ())
            .map_err(|e| format!("No se pudo abrir el navegador: {e}"))
    }
    #[cfg(target_os = "android")]
    {
        Err("Abre el enlace desde el puente de Android".to_string())
    }
}

#[tauri::command]
async fn save_state(
    app: tauri::AppHandle,
    data: model::AppStateDoc,
) -> std::result::Result<db::SaveReport, String> {
    tauri::async_runtime::spawn_blocking(move || -> std::result::Result<db::SaveReport, String> {
        let state = app.state::<Db>();
        let mut conn = state.conn.lock().map_err(|e| e.to_string())?;
        db::save_state(&mut *conn, &state.blobs, &data).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| format!("tarea de guardado: {e}"))?
}

#[tauri::command]
fn app_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

/// Ruta de la base y de los blobs, para diagnóstico desde la interfaz.
#[tauri::command]
fn storage_info(state: State<'_, Db>) -> std::result::Result<String, String> {
    Ok(state.blobs.to_string_lossy().to_string())
}

/* --------------------------- configuración de sync --------------------------- */

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct SyncConfig {
    /// "carpeta" o "s3"
    pub transporte: String,
    pub carpeta: String,
    pub endpoint: String,
    pub bucket: String,
    pub region: String,
    pub access_key: String,
    pub secret_key: String,
    pub frase: String,
}

fn read_config(conn: &rusqlite::Connection) -> Result<SyncConfig> {
    match db::meta_get_str(conn, "sync_config")? {
        Some(raw) => Ok(serde_json::from_str(&raw)?),
        None => Ok(SyncConfig {
            transporte: "s3".into(),
            region: "auto".into(),
            bucket: "prealertapp".into(),
            ..Default::default()
        }),
    }
}

fn write_config(conn: &rusqlite::Connection, cfg: &SyncConfig) -> Result<()> {
    db::meta_set_str(conn, "sync_config", &serde_json::to_string(cfg)?)
}

fn build_transport(
    cfg: &SyncConfig,
    app: &tauri::AppHandle,
) -> Result<Box<dyn transport::Transport>> {
    if cfg.transporte.eq_ignore_ascii_case("s3") {
        // Todo vive en el Durable Object: la cola de operaciones y también las
        // imágenes direccionadas por hash. Ya no se necesitan credenciales R2.
        Ok(Box::new(transport::DoSync::new(
            transport::DURABLE_SYNC_URL,
            &cfg.frase,
        )))
    } else {
        let base = if cfg.carpeta.trim().is_empty() {
            let dir = app
                .path()
                .app_data_dir()
                .map_err(|e| Error::App(e.to_string()))?;
            std::fs::create_dir_all(&dir)?;
            transport::default_folder(&dir)
        } else {
            std::path::PathBuf::from(cfg.carpeta.trim())
        };
        Ok(Box::new(transport::Folder::new(base)))
    }
}

#[tauri::command]
async fn sync_get_config(app: tauri::AppHandle) -> std::result::Result<SyncConfig, String> {
    tauri::async_runtime::spawn_blocking(move || -> std::result::Result<SyncConfig, String> {
        let state = app.state::<Db>();
        let conn = state.conn.lock().map_err(|e| e.to_string())?;
        read_config(&conn).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| format!("tarea de configuración: {e}"))?
}

#[tauri::command]
async fn sync_set_config(app: tauri::AppHandle, cfg: SyncConfig) -> std::result::Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || -> std::result::Result<(), String> {
        let state = app.state::<Db>();
        let conn = state.conn.lock().map_err(|e| e.to_string())?;
        write_config(&conn, &cfg).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| format!("tarea de configuración: {e}"))?
}

/// Ruta por defecto de la carpeta de sincronización, para mostrarla en la UI.
#[tauri::command]
fn sync_default_folder(app: tauri::AppHandle) -> std::result::Result<String, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    Ok(transport::default_folder(&dir).to_string_lossy().to_string())
}

#[tauri::command]
async fn sync_run(app: tauri::AppHandle) -> std::result::Result<sync::SyncReport, String> {
    tauri::async_runtime::spawn_blocking(move || -> std::result::Result<sync::SyncReport, String> {
        let db = app.state::<Db>();

        let cfg = {
            let conn = db.conn.lock().map_err(|e| e.to_string())?;
            read_config(&conn).map_err(|e| e.to_string())?
        };

        if cfg.frase.trim().len() < 8 {
            return Err("define una frase de al menos 8 caracteres".into());
        }

        let tr = build_transport(&cfg, &app).map_err(|e| e.to_string())?;
        let mut conn = db.conn.lock().map_err(|e| e.to_string())?;
        // Primera vez con las imágenes dentro del Durable Object: reenviar el
        // estado y subir todos los blobs locales una vez. Los marcadores se
        // guardan antes para que un fallo de red se pueda reintentar.
        if cfg.transporte.eq_ignore_ascii_case("s3")
            && db::meta_get_str(&conn, "do_blobs_ready").map_err(|e| e.to_string())?.as_deref() != Some("1")
        {
            db::meta_set_str(&conn, "ultima_sync_seq", "-1").map_err(|e| e.to_string())?;
            db::meta_set_str(&conn, "blobs_local_fingerprint", "").map_err(|e| e.to_string())?;
            db::meta_set_str(&conn, "blobs_pendientes", "1").map_err(|e| e.to_string())?;
            db::meta_set_str(&conn, "do_blobs_ready", "1").map_err(|e| e.to_string())?;
        }
        sync::sync_now(tr.as_ref(), &mut conn, &db.blobs, &cfg.frase).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| format!("tarea de sincronización: {e}"))?
}

/// Comprueba que las credenciales alcanzan el destino, sin tocar los datos.
#[tauri::command]
async fn sync_test(app: tauri::AppHandle) -> std::result::Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || -> std::result::Result<String, String> {
        let db = app.state::<Db>();
        let cfg = {
            let conn = db.conn.lock().map_err(|e| e.to_string())?;
            read_config(&conn).map_err(|e| e.to_string())?
        };
        let tr = build_transport(&cfg, &app).map_err(|e| e.to_string())?;
        let claves = tr.list("ops/").map_err(|e| e.to_string())?;
        Ok(format!(
            "Conexión correcta · {} archivo(s) de sincronización en el destino",
            claves.len()
        ))
    })
    .await
    .map_err(|e| format!("tarea de prueba: {e}"))?
}

/// Escribe un respaldo JSON en la ruta indicada (carpeta elegida en Ajustes).
/// Cierra la app cuando el gesto atrás no tenía nada que cancelar.
#[tauri::command]
fn salir_app(app: tauri::AppHandle) {
    app.exit(0);
}

#[derive(serde::Serialize)]
struct Tasas {
    bcv: Option<f64>,
    usdt: Option<f64>,
}

/// Pide el promedio de un endpoint de dolarapi; si falla devuelve None.
fn promedio(url: &str) -> Option<f64> {
    let texto = ureq::get(url)
        .timeout(std::time::Duration::from_secs(12))
        .call()
        .ok()?
        .into_string()
        .ok()?;
    let valor: serde_json::Value = serde_json::from_str(&texto).ok()?;
    valor.get("promedio").and_then(|p| p.as_f64())
}

/// Tasa BCV y USDT (paralelo) del día indicado. No borra nada: si la API no
/// responde, los campos que ya tenían valor se quedan como estaban.
#[tauri::command]
async fn tasas_del_dia(fecha: String) -> std::result::Result<Tasas, String> {
    // ureq es bloqueante: si corre en el hilo de la interfaz, la app entera se
    // congela mientras espera a dolarapi. Se ejecuta en un hilo de trabajo.
    tauri::async_runtime::spawn_blocking(move || -> std::result::Result<Tasas, String> {
        let f = fecha.replace('-', "/");
        if f.trim().is_empty() {
            return Err("falta la fecha".into());
        }
        let bcv = promedio(&format!(
            "https://ve.dolarapi.com/v1/historicos/dolares/oficial/{}",
            f
        ));
        let usdt = promedio(&format!(
            "https://ve.dolarapi.com/v1/historicos/dolares/paralelo/{}",
            f
        ));
        if bcv.is_none() && usdt.is_none() {
            return Err("la API no devolvió datos para esa fecha".into());
        }
        Ok(Tasas { bcv, usdt })
    })
    .await
    .map_err(|e| format!("tarea de tasas: {e}"))?
}

#[tauri::command]
fn export_json(path: String, contents: String) -> std::result::Result<String, String> {
    let ruta = std::path::PathBuf::from(&path);
    if let Some(dir) = ruta.parent() {
        std::fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }
    std::fs::write(&ruta, contents.as_bytes()).map_err(|e| e.to_string())?;
    Ok(path)
}

/* ------------------------- copias de seguridad ------------------------- */

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct BackupInfo {
    name: String,
    bytes: u64,
    modified_ms: u64,
}

fn carpeta_backups(app: &tauri::AppHandle) -> std::result::Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .join("backups");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

fn nombre_backup_valido(nombre: &str) -> bool {
    !nombre.is_empty()
        && nombre.len() <= 90
        && nombre.ends_with(".json")
        && !nombre.contains("..")
        && nombre
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '-' || c == '_')
}

fn listar_backups(dir: &std::path::Path) -> Vec<BackupInfo> {
    let mut out = Vec::new();
    if let Ok(rd) = std::fs::read_dir(dir) {
        for ent in rd.flatten() {
            let name = ent.file_name().to_string_lossy().to_string();
            if !nombre_backup_valido(&name) {
                continue;
            }
            if let Ok(meta) = ent.metadata() {
                if !meta.is_file() {
                    continue;
                }
                let modified_ms = meta
                    .modified()
                    .ok()
                    .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                    .map(|d| d.as_millis() as u64)
                    .unwrap_or(0);
                out.push(BackupInfo {
                    name,
                    bytes: meta.len(),
                    modified_ms,
                });
            }
        }
    }
    out.sort_by(|a, b| b.name.cmp(&a.name));
    out
}

#[tauri::command]
fn backup_write(
    app: tauri::AppHandle,
    name: String,
    contents: String,
    keep: usize,
) -> std::result::Result<Vec<BackupInfo>, String> {
    if !nombre_backup_valido(&name) {
        return Err("nombre de copia inválido".into());
    }
    let dir = carpeta_backups(&app)?;
    std::fs::write(dir.join(&name), contents.as_bytes()).map_err(|e| e.to_string())?;
    let mut lista = listar_backups(&dir);
    let limite = keep.clamp(1, 100);
    if lista.len() > limite {
        for viejo in lista.iter().skip(limite) {
            let _ = std::fs::remove_file(dir.join(&viejo.name));
        }
        lista = listar_backups(&dir);
    }
    Ok(lista)
}

#[tauri::command]
fn backup_list(app: tauri::AppHandle) -> std::result::Result<Vec<BackupInfo>, String> {
    let dir = carpeta_backups(&app)?;
    Ok(listar_backups(&dir))
}

#[tauri::command]
fn backup_read(app: tauri::AppHandle, name: String) -> std::result::Result<String, String> {
    if !nombre_backup_valido(&name) {
        return Err("nombre de copia inválido".into());
    }
    let dir = carpeta_backups(&app)?;
    std::fs::read_to_string(dir.join(&name)).map_err(|e| e.to_string())
}

#[tauri::command]
fn backup_delete(
    app: tauri::AppHandle,
    name: String,
) -> std::result::Result<Vec<BackupInfo>, String> {
    if !nombre_backup_valido(&name) {
        return Err("nombre de copia inválido".into());
    }
    let dir = carpeta_backups(&app)?;
    let _ = std::fs::remove_file(dir.join(&name));
    Ok(listar_backups(&dir))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]


pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;

            let blobs_dir = dir.join("blobs");
            std::fs::create_dir_all(&blobs_dir)?;

            let conn = db::open(&dir.join("prealertapp.db"))?;
            db::init(&conn)?;
            db::device_id(&conn)?;

            app.manage(Db {
                conn: Mutex::new(conn),
                blobs: blobs_dir,
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            load_state,
            set_window_theme,
            abrir_url_externa,
            save_state,
            storage_info,
            app_version,
            sync_get_config,
            sync_set_config,
            sync_default_folder,
            sync_run,
            sync_test,
            export_json,
            backup_write,
            backup_list,
            backup_read,
            backup_delete,
            tasas_del_dia,
            salir_app
        ])
        .run(tauri::generate_context!())
        .expect("error fatal al arrancar Prealertapp");
}
