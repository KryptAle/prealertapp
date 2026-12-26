//! Tipos del documento que viaja entre la interfaz y la base de datos.
//!
//! Todo es tolerante a campos ausentes (`#[serde(default)]`) para que una
//! versión nueva del frontend no rompa la app por un campo que aún no existe.

use serde::{Deserialize, Serialize};

/// Una línea de la ficha de un casillero ("Nombre: ...", "Teléfono: ...").
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Fila {
    pub k: String,
    pub v: String,
}

/// Ficha de dirección de un casillero.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Direccion {
    pub id: String,
    pub nombre: String,
    pub subtitulo: String,
    pub filas: Vec<Fila>,
}

/// Producto dentro de un envío.
///
/// `imagen` viaja como data URL en memoria; en la base de datos solo se guarda
/// el hash SHA-256 del blob, para no inflar el documento ni la sincronización.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Producto {
    pub id: String,
    pub nombre: String,
    pub valor: Option<f64>,
    pub cant: Option<f64>,
    pub venta: Option<f64>,
    pub imagen: String,
    pub estado_llegada: String,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct VolumenDetalle {
    pub a: Option<f64>,
    pub l: Option<f64>,
    pub w: Option<f64>,
    pub u: String,
    pub mostrar: String,
}

/// Un envío. `id` es la identidad estable (uuid); `code` es lo que ve el usuario.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Envio {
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
    pub fecha_tasa: String,
    pub peso: Option<f64>,
    pub volumen: Option<f64>,
    pub volumen_detalle: Option<VolumenDetalle>,
    pub trackings_consolidados: Vec<String>,
    pub consolidado_en: String,
    pub costo_usd: Option<f64>,
    pub tasa_bcv: Option<f64>,
    pub tasa_usdt: Option<f64>,
    pub notas: String,
    pub prealertado: bool,
    pub prealerta_fecha: String,
    pub archivado: bool,
    pub eliminado_en: String,
    pub productos: Vec<Producto>,
    pub pagado: bool,
    pub pago_referencia: String,
    pub pago_captura: String,
}

/// Una tienda online.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Marketplace {
    pub id: String,
    pub nombre: String,
    pub pais: String,
}

/// Documento completo.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct AppStateDoc {
    pub version: Option<i64>,
    pub envios: Vec<Envio>,
    pub direcciones: Vec<Direccion>,
    pub marketplaces: Vec<Marketplace>,
}
