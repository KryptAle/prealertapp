//! Punto de entrada de la librería y comandos que expone a la interfaz.

pub mod blobs;
pub mod db;
pub mod model;
pub mod sync;
pub mod transport;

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

/// Ruta de la base y de los blobs, para diagnóstico desde la interfaz.
#[tauri::command]
fn storage_info(state: State<'_, Db>) -> std::result::Result<String, String> {
    Ok(state.blobs.to_string_lossy().to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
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
        .invoke_handler(tauri::generate_handler![
            load_state,
            save_state,
            storage_info
        ])
        .run(tauri::generate_context!())
        .expect("error fatal al arrancar Prealertapp");
}
