//! Punto de entrada de la librería y comandos que expone a la interfaz.

pub mod blobs;
pub mod db;
pub mod model;
pub mod sync;
pub mod transport;

use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use tauri::{Emitter, Manager, State};

/// Se activa cuando el frontend ya se hizo cargo del intento de cierre.
/// Si nadie la activa en 20 s, la ventana se cierra igual: un fallo de la
/// interfaz no debe dejar la app imposible de cerrar.
static CIERRE_ATENDIDO: AtomicBool = AtomicBool::new(false);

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
fn load_state(state: State<'_, Db>) -> std::result::Result<Option<model::AppStateDoc>, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    db::load_state(&conn, &state.blobs).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_state(
    state: State<'_, Db>,
    data: model::AppStateDoc,
) -> std::result::Result<db::SaveReport, String> {
    let mut conn = state.conn.lock().map_err(|e| e.to_string())?;
    db::save_state(&mut *conn, &state.blobs, &data).map_err(|e| e.to_string())
}

/// Sonda de diagnóstico: si el destino es Android y `cfg(mobile)` no está activo,
/// el punto de entrada JNI no se genera y el enlazador descarta todo el crate
/// (binario de ~1 MB, sin cadenas propias y ventana en negro).
#[cfg(all(target_os = "android", not(mobile)))]
compile_error!(
    "DIAGNOSTICO: compilando para Android pero cfg(mobile) NO esta activo"
);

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
        if cfg.endpoint.trim().is_empty() || cfg.access_key.trim().is_empty() {
            return Err(Error::Red(
                "faltan el endpoint o las credenciales de S3".into(),
            ));
        }
        let endpoint = if cfg.endpoint.starts_with("http") {
            cfg.endpoint.trim().to_string()
        } else {
            format!("https://{}", cfg.endpoint.trim())
        };
        Ok(Box::new(transport::S3 {
            endpoint,
            bucket: cfg.bucket.trim().to_string(),
            region: if cfg.region.trim().is_empty() {
                "auto".into()
            } else {
                cfg.region.trim().to_string()
            },
            access_key: cfg.access_key.trim().to_string(),
            secret_key: cfg.secret_key.trim().to_string(),
        }))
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
fn sync_get_config(state: State<'_, Db>) -> std::result::Result<SyncConfig, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    read_config(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
fn sync_set_config(state: State<'_, Db>, cfg: SyncConfig) -> std::result::Result<(), String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    write_config(&conn, &cfg).map_err(|e| e.to_string())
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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
/// El frontend confirma que se ocupa del cierre: cancela el cierre forzado.
#[tauri::command]
fn close_cancel() {
    CIERRE_ATENDIDO.store(true, Ordering::SeqCst);
}

/// Cierra la ventana sin volver a preguntar.
#[tauri::command]
fn close_now(window: tauri::Window) {
    let _ = window.destroy();
}

pub fn run() {
    tauri::Builder::default()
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
        .on_window_event(|window, event| {
            // En Android el cierre lo controla el sistema (botón atrás); interceptarlo
            // no aporta y puede dejar la actividad en un estado inválido.
            if cfg!(target_os = "android") {
                return;
            }
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.emit("app-close-requested", ());
                let w = window.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_secs(20));
                    if CIERRE_ATENDIDO.swap(false, Ordering::SeqCst) {
                        return;
                    }
                    let _ = w.destroy();
                });
            }
        })
        .invoke_handler(tauri::generate_handler![
            load_state,
            save_state,
            storage_info,
            sync_get_config,
            sync_set_config,
            sync_default_folder,
            sync_run,
            sync_test,
            close_cancel,
            close_now
        ])
        .run(tauri::generate_context!())
        .expect("error fatal al arrancar Prealertapp");
}
