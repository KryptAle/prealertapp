//! Pruebas de integración de la capa de almacenamiento.
//!
//! No necesitan ventana ni WebView: abren una base temporal, guardan, leen y
//! comprueban los invariantes que hacen posible la sincronización.
//!
//! Ejecutar con: cargo test --manifest-path src-tauri/Cargo.toml

use prealertapp_lib::{db, model};
use rusqlite::params;
use std::path::PathBuf;

const PNG_1PX: &str = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

struct Ctx {
    dir: PathBuf,
    conn: rusqlite::Connection,
}

fn setup() -> Ctx {
    let dir = std::env::temp_dir().join(format!("prealertapp-test-{}", uuid::Uuid::new_v4()));
    std::fs::create_dir_all(dir.join("blobs")).unwrap();
    let conn = db::open(&dir.join("test.db")).unwrap();
    db::init(&conn).unwrap();
    Ctx {
        dir: dir.join("blobs"),
        conn,
    }
}

fn doc() -> model::AppStateDoc {
    model::AppStateDoc {
        marketplaces: vec![],
        version: Some(1),
        envios: vec![model::Envio {
            id: "e1".into(),
            code: "ENV-001".into(),
            tracking: "TRK-ABC".into(),
            casillero: "Zoom".into(),
            tienda: "Amazon".into(),
            tipo: "Aéreo".into(),
            fecha_pedido: "2026-01-10".into(),
            notas: "hola".into(),
            productos: vec![
                model::Producto {
                    id: "p1".into(),
                    nombre: "Carta".into(),
                    valor: Some(8.49),
                    cant: Some(1.0),
                    venta: None,
                    imagen: PNG_1PX.into(),
                    estado_llegada: String::new(),
                },
                model::Producto {
                    id: "p2".into(),
                    nombre: "Taza".into(),
                    valor: Some(23.49),
                    cant: Some(1.0),
                    venta: None,
                    imagen: String::new(),
                    estado_llegada: String::new(),
                },
            ],
            ..Default::default()
        }],
        direcciones: vec![model::Direccion {
            id: "zoom".into(),
            nombre: "Zoom".into(),
            subtitulo: "USA".into(),
            filas: vec![
                model::Fila {
                    k: "Nombre".into(),
                    v: "AA".into(),
                },
                model::Fila {
                    k: "Teléfono".into(),
                    v: "123".into(),
                },
            ],
        }],
    }
}

#[test]
fn base_nueva_devuelve_none() {
    let c = setup();
    assert!(db::load_state(&c.conn, &c.dir).unwrap().is_none());
}

#[test]
fn guarda_y_relee_el_documento_completo() {
    let mut c = setup();
    let r = db::save_state(&mut c.conn, &c.dir, &doc()).unwrap();
    assert_eq!(r.envios, 1);
    assert_eq!(r.productos, 2);
    assert_eq!(r.direcciones, 1);
    assert!(r.cambios > 0);

    let back = db::load_state(&c.conn, &c.dir).unwrap().unwrap();
    assert_eq!(back.envios.len(), 1);
    let e = &back.envios[0];
    assert_eq!(e.code, "ENV-001");
    assert_eq!(e.tracking, "TRK-ABC");
    assert_eq!(e.tipo, "Aéreo");
    assert_eq!(e.productos.len(), 2);
    assert_eq!(e.productos[0].nombre, "Carta");
    assert_eq!(e.productos[0].valor, Some(8.49));

    assert_eq!(back.direcciones.len(), 1);
    assert_eq!(back.direcciones[0].filas.len(), 2);
    assert_eq!(back.direcciones[0].filas[1].v, "123");
}

#[test]
fn la_imagen_sobrevive_como_blob() {
    let mut c = setup();
    db::save_state(&mut c.conn, &c.dir, &doc()).unwrap();

    let back = db::load_state(&c.conn, &c.dir).unwrap().unwrap();
    assert_eq!(back.envios[0].productos[0].imagen, PNG_1PX);
    assert_eq!(back.envios[0].productos[1].imagen, "");

    // en disco debe haber exactamente un blob
    let files = std::fs::read_dir(&c.dir).unwrap().count();
    assert_eq!(files, 1);
}

#[test]
fn guardar_sin_cambios_no_bumpa_la_secuencia() {
    let mut c = setup();
    let first = db::save_state(&mut c.conn, &c.dir, &doc()).unwrap();
    assert!(first.cambios > 0);

    let second = db::save_state(&mut c.conn, &c.dir, &doc()).unwrap();
    assert_eq!(
        second.cambios, 0,
        "un guardado idéntico no debe registrar cambios"
    );
    assert_eq!(
        second.seq, first.seq,
        "la secuencia solo avanza con cambios reales"
    );
}

#[test]
fn cambiar_un_campo_solo_marca_ese_registro() {
    let mut c = setup();
    db::save_state(&mut c.conn, &c.dir, &doc()).unwrap();

    let mut d = doc();
    d.envios[0].notas = "otra nota".into();
    let r = db::save_state(&mut c.conn, &c.dir, &d).unwrap();
    assert_eq!(r.cambios, 1);
}

#[test]
fn los_borrados_son_tumbas_y_no_resucitan() {
    let mut c = setup();
    db::save_state(&mut c.conn, &c.dir, &doc()).unwrap();

    let mut d = doc();
    d.envios[0].productos.remove(1);
    db::save_state(&mut c.conn, &c.dir, &d).unwrap();

    let back = db::load_state(&c.conn, &c.dir).unwrap().unwrap();
    assert_eq!(back.envios[0].productos.len(), 1);

    // la fila sigue existiendo como tumba
    let vivas: i64 = c
        .conn
        .query_row(
            "SELECT COUNT(*) FROM productos WHERE deleted = 0",
            params![],
            |r| r.get(0),
        )
        .unwrap();
    let tumbas: i64 = c
        .conn
        .query_row(
            "SELECT COUNT(*) FROM productos WHERE deleted = 1",
            params![],
            |r| r.get(0),
        )
        .unwrap();
    assert_eq!(vivas, 1);
    assert_eq!(tumbas, 1);
}

#[test]
fn borrar_todos_los_envios_no_borra_la_base() {
    let mut c = setup();
    db::save_state(&mut c.conn, &c.dir, &doc()).unwrap();

    let mut d = doc();
    d.envios.clear();
    db::save_state(&mut c.conn, &c.dir, &d).unwrap();

    // sigue devolviendo Some: el usuario borró a propósito, no es base nueva
    let back = db::load_state(&c.conn, &c.dir).unwrap();
    assert!(back.is_some());
    assert_eq!(back.unwrap().envios.len(), 0);
}

#[test]
fn el_device_id_es_estable() {
    let c = setup();
    let a = db::device_id(&c.conn).unwrap();
    let b = db::device_id(&c.conn).unwrap();
    assert_eq!(a, b);
    assert!(a.len() >= 32);
}

#[test]
fn guarda_pago_y_verificacion_por_producto() {
    let mut c = setup();
    let mut d = doc();
    d.envios[0].pagado = true;
    d.envios[0].pago_referencia = "REF-123".into();
    d.envios[0].pago_captura = "data:image/png;base64,AAAA".into();
    d.envios[0].productos[0].estado_llegada = "llego".into();
    d.envios[0].productos[1].estado_llegada = "no-llego".into();

    db::save_state(&mut c.conn, &c.dir, &d).unwrap();
    let back = db::load_state(&c.conn, &c.dir).unwrap().unwrap();
    assert!(back.envios[0].pagado);
    assert_eq!(back.envios[0].pago_referencia, "REF-123");
    assert_eq!(back.envios[0].pago_captura, "data:image/png;base64,AAAA");
    assert_eq!(back.envios[0].productos[0].estado_llegada, "llego");
    assert_eq!(back.envios[0].productos[1].estado_llegada, "no-llego");

    let segundo = db::save_state(&mut c.conn, &c.dir, &back).unwrap();
    assert_eq!(segundo.cambios, 0, "la nueva huella debe ser estable");
}
