//! Pruebas de la fase 3: exportar en un equipo, aplicar en otro.
//!
//! Ejecutar con: cargo test --manifest-path src-tauri/Cargo.toml

use prealertapp_lib::{db, model, sync, transport};
use rusqlite::params;
use std::path::PathBuf;

struct Ctx {
    dir: PathBuf,
    conn: rusqlite::Connection,
}

fn setup() -> Ctx {
    let dir = std::env::temp_dir().join(format!("prealertapp-sync-{}", uuid::Uuid::new_v4()));
    std::fs::create_dir_all(dir.join("blobs")).unwrap();
    let conn = db::open(&dir.join("test.db")).unwrap();
    db::init(&conn).unwrap();
    Ctx {
        dir: dir.join("blobs"),
        conn,
    }
}

fn doc(envios: Vec<model::Envio>) -> model::AppStateDoc {
    model::AppStateDoc {
        marketplaces: vec![],
        version: Some(1),
        envios,
        direcciones: vec![model::Direccion {
            id: "zoom".into(),
            nombre: "Zoom".into(),
            subtitulo: "USA".into(),
            filas: vec![model::Fila {
                k: "Nombre".into(),
                v: "AA".into(),
            }],
        }],
    }
}

fn envio(id: &str, code: &str, notas: &str) -> model::Envio {
    model::Envio {
        id: id.into(),
        code: code.into(),
        tracking: format!("TRK-{code}"),
        casillero: "Zoom".into(),
        notas: notas.into(),
        productos: vec![model::Producto {
            id: format!("{id}-p1"),
            nombre: "Cosa".into(),
            valor: Some(10.0),
            cant: Some(1.0),
            venta: None,
            imagen: String::new(),
            estado_llegada: String::new(),
        }],
        ..Default::default()
    }
}

#[test]
fn lo_exportado_en_un_equipo_se_aplica_en_el_otro() {
    let mut a = setup();
    let mut b = setup();

    db::save_state(&mut a.conn, &a.dir, &doc(vec![envio("e1", "ENV-001", "hola")])).unwrap();

    let ops = db::export_ops(&a.conn, 0, 1000).unwrap();
    assert!(ops.len() >= 3, "envío, producto, dirección y fila");

    let report = db::apply_ops(&mut b.conn, &ops).unwrap();
    assert_eq!(report.aplicadas, ops.len());
    assert_eq!(report.omitidas, 0);

    let back = db::load_state(&b.conn, &b.dir).unwrap().unwrap();
    assert_eq!(back.envios.len(), 1);
    assert_eq!(back.envios[0].code, "ENV-001");
    assert_eq!(back.envios[0].productos.len(), 1);
    assert_eq!(back.direcciones.len(), 1);
    assert_eq!(back.direcciones[0].filas.len(), 1);
}

#[test]
fn aplicar_dos_veces_no_duplica_nada() {
    let mut a = setup();
    let mut b = setup();
    db::save_state(&mut a.conn, &a.dir, &doc(vec![envio("e1", "ENV-001", "")])).unwrap();

    let ops = db::export_ops(&a.conn, 0, 1000).unwrap();
    db::apply_ops(&mut b.conn, &ops).unwrap();
    let segunda = db::apply_ops(&mut b.conn, &ops).unwrap();

    assert_eq!(segunda.aplicadas, 0, "nada nuevo en la segunda pasada");
    assert_eq!(segunda.omitidas, ops.len());

    let back = db::load_state(&b.conn, &b.dir).unwrap().unwrap();
    assert_eq!(back.envios.len(), 1);
}

#[test]
fn un_borrado_viaja_como_tumba() {
    let mut a = setup();
    let mut b = setup();

    db::save_state(
        &mut a.conn,
        &a.dir,
        &doc(vec![envio("e1", "ENV-001", ""), envio("e2", "ENV-002", "")]),
    )
    .unwrap();
    let ops = db::export_ops(&a.conn, 0, 1000).unwrap();
    db::apply_ops(&mut b.conn, &ops).unwrap();
    assert_eq!(db::load_state(&b.conn, &b.dir).unwrap().unwrap().envios.len(), 2);

    // A borra e2
    db::save_state(&mut a.conn, &a.dir, &doc(vec![envio("e1", "ENV-001", "")])).unwrap();
    let ops2 = db::export_ops(&a.conn, 0, 1000).unwrap();
    let tumbas = ops2.iter().filter(|o| o.deleted).count();
    assert!(tumbas >= 1, "el borrado debe viajar como tumba");

    db::apply_ops(&mut b.conn, &ops2).unwrap();
    let back = db::load_state(&b.conn, &b.dir).unwrap().unwrap();
    assert_eq!(back.envios.len(), 1, "e2 desaparece también en B");

    // y la tumba sigue en la base, no se borró físicamente
    let tumbas_db: i64 = b
        .conn
        .query_row("SELECT COUNT(*) FROM envios WHERE deleted = 1", params![], |r| r.get(0))
        .unwrap();
    assert_eq!(tumbas_db, 1);
}

#[test]
fn el_sobre_cifrado_transporta_las_operaciones() {
    let mut a = setup();
    let mut b = setup();
    db::save_state(&mut a.conn, &a.dir, &doc(vec![envio("e1", "ENV-001", "")])).unwrap();

    let ops = db::export_ops(&a.conn, 0, 1000).unwrap();
    let blob = sync::encode_ops("frase-de-prueba", &ops).unwrap();
    assert!(blob.starts_with(b"PAPP1"));

    let recibidas = sync::decode_ops("frase-de-prueba", &blob).unwrap();
    db::apply_ops(&mut b.conn, &recibidas).unwrap();

    let back = db::load_state(&b.conn, &b.dir).unwrap().unwrap();
    assert_eq!(back.envios.len(), 1);
    assert_eq!(back.envios[0].tracking, "TRK-ENV-001");
}

#[test]
fn cada_equipo_estampa_su_propio_device_id() {
    let mut a = setup();
    let mut b = setup();
    let dev_a = db::device_id(&a.conn).unwrap();
    let dev_b = db::device_id(&b.conn).unwrap();
    assert_ne!(dev_a, dev_b, "cada instalación tiene su identificador");

    db::save_state(&mut a.conn, &a.dir, &doc(vec![envio("e1", "ENV-001", "")])).unwrap();
    let ops = db::export_ops(&a.conn, 0, 1000).unwrap();
    assert!(ops.iter().all(|o| o.device_id == dev_a));

    db::apply_ops(&mut b.conn, &ops).unwrap();
    let reenviadas = db::export_ops(&b.conn, 0, 1000).unwrap();
    let del_envio = reenviadas.iter().find(|o| o.id == "e1").unwrap();
    assert_eq!(
        del_envio.device_id, dev_a,
        "B conserva la autoría original, no la reescribe como suya"
    );
}

#[test]
fn sincronizar_por_carpeta_converge_en_los_dos_sentidos() {
    let mut a = setup();
    let mut b = setup();
    let dir = std::env::temp_dir().join(format!("prealertapp-folder-{}", uuid::Uuid::new_v4()));
    let tr = transport::Folder::new(&dir);
    let frase = "frase-de-prueba-larga";

    db::save_state(&mut a.conn, &a.dir, &doc(vec![envio("e1", "ENV-001", "desde A")])).unwrap();
    let subida = sync::sync_now(&tr, &mut a.conn, &a.dir, frase).unwrap();
    assert!(subida.enviadas > 0);
    assert!(subida.archivos == 0, "A no debe leerse a sí mismo");

    let bajada = sync::sync_now(&tr, &mut b.conn, &b.dir, frase).unwrap();
    assert!(bajada.aplicadas > 0);
    assert_eq!(
        db::load_state(&b.conn, &b.dir).unwrap().unwrap().envios.len(),
        1
    );

    // B edita y publica; A debe recibir el cambio.
    std::thread::sleep(std::time::Duration::from_millis(5));
    let mut en_b = db::load_state(&b.conn, &b.dir).unwrap().unwrap();
    en_b.envios[0].notas = "desde B".into();
    db::save_state(&mut b.conn, &b.dir, &en_b).unwrap();
    sync::sync_now(&tr, &mut b.conn, &b.dir, frase).unwrap();
    sync::sync_now(&tr, &mut a.conn, &a.dir, frase).unwrap();

    let en_a = db::load_state(&a.conn, &a.dir).unwrap().unwrap();
    assert_eq!(en_a.envios[0].notas, "desde B");
}

#[test]
fn una_frase_distinta_no_puede_leer_los_archivos() {
    let mut a = setup();
    let mut b = setup();
    let dir = std::env::temp_dir().join(format!("prealertapp-folder2-{}", uuid::Uuid::new_v4()));
    let tr = transport::Folder::new(&dir);

    db::save_state(&mut a.conn, &a.dir, &doc(vec![envio("e1", "ENV-001", "")])).unwrap();
    sync::sync_now(&tr, &mut a.conn, &a.dir, "frase-correcta-1").unwrap();

    let intento = sync::sync_now(&tr, &mut b.conn, &b.dir, "frase-equivocada-2");
    assert!(intento.is_err(), "con otra frase debe fallar el descifrado");
}

#[test]
fn el_cursor_evita_reenviar_todo() {
    let mut a = setup();
    db::save_state(&mut a.conn, &a.dir, &doc(vec![envio("e1", "ENV-001", "")])).unwrap();
    let primera = db::export_ops(&a.conn, 0, 1000).unwrap();
    let max_seq = primera.iter().map(|o| o.updated_seq).max().unwrap();

    let sin_cambios = db::export_ops(&a.conn, max_seq, 1000).unwrap();
    assert!(sin_cambios.is_empty(), "sin cambios no hay nada que enviar");

    db::save_state(&mut a.conn, &a.dir, &doc(vec![envio("e1", "ENV-001", "nueva nota")])).unwrap();
    let despues = db::export_ops(&a.conn, max_seq, 1000).unwrap();
    assert_eq!(despues.len(), 1, "solo el envío tocado");
    assert_eq!(despues[0].id, "e1");
}

#[test]
fn sincroniza_pago_y_verificacion_por_producto() {
    let mut a = setup();
    let mut b = setup();
    let dir = std::env::temp_dir().join(format!("prealertapp-folder3-{}", uuid::Uuid::new_v4()));
    let tr = transport::Folder::new(&dir);
    let frase = "frase-pago-verificacion";
    let mut e = envio("e1", "ENV-001", "");
    e.pagado = true;
    e.pago_referencia = "REF-9".into();
    e.pago_captura = "data:image/png;base64,AAAA".into();
    e.productos[0].estado_llegada = "llego".into();
    db::save_state(&mut a.conn, &a.dir, &doc(vec![e])).unwrap();

    sync::sync_now(&tr, &mut a.conn, &a.dir, frase).unwrap();
    sync::sync_now(&tr, &mut b.conn, &b.dir, frase).unwrap();
    let en_b = db::load_state(&b.conn, &b.dir).unwrap().unwrap();
    assert!(en_b.envios[0].pagado);
    assert_eq!(en_b.envios[0].pago_referencia, "REF-9");
    assert_eq!(en_b.envios[0].pago_captura, "data:image/png;base64,AAAA");
    assert_eq!(en_b.envios[0].productos[0].estado_llegada, "llego");
}
