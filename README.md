# Prealertapp

Control de prealertas y envíos por casillero (Zoom, Wedenvíos, LibertyExpress,
One Way Cargo) para compras internacionales enviadas a Venezuela.

Escritorio **Windows / Linux** y **Android** desde un solo proyecto:
interfaz web propia sobre **Tauri 2** con núcleo en **Rust** y **SQLite** local.

> **Estado:** fases 0 y 1 (cascarón + almacenamiento). La aplicación funciona
> sin internet; la sincronización entre equipos es la fase 3 y todavía no está.

---

## Descargar

Los instaladores se compilan solos en GitHub Actions, no hace falta Rust para
usar la app:

1. Entra en **Releases** (columna derecha del repositorio) o en
   `https://github.com/KryptAle/prealertapp/releases`.
2. Descarga:
   - **Windows:** `Prealertapp_*_x64-setup.exe`
   - **Linux:** `Prealertapp_*_amd64.AppImage` (dale permiso de ejecución con
     `chmod +x` antes de abrirlo)

Para publicar una versión nueva basta con empujar una etiqueta:

```bash
git tag v0.1.1
git push origin v0.1.1
```

El flujo `.github/workflows/release.yml` compila y adjunta los instaladores; el
flujo `ci.yml` corre las pruebas de Rust y la de humo del frontend en cada push.

---

## Lo que ya está

| Pieza | Estado |
|---|---|
| Interfaz (envíos, resumen, casilleros, ajustes) | Portada del prototipo HTML |
| Cascarón Tauri (ventana, icono, arranque) | Hecho |
| SQLite con esquema versionable | Hecho |
| Identidad estable (uuid) + código visible (ENV-001) | Hecho |
| Imágenes como blobs SHA-256 fuera de la base | Hecho |
| Borrados como tumbas + huella por fila + secuencia lógica | Hecho |
| Sincronización en la nube | Fase 3, diseñada en `docs/SYNC.md` |
| Vista móvil rediseñada | Fase 2, pendiente |

## Requisitos

- **Rust** (rustup) — en Windows el toolchain MSVC, que necesita *Visual Studio
  Build Tools* con «Desarrollo para el escritorio con C++».
- **Node.js 20+** (solo para el CLI de Tauri).
- Linux: `libwebkit2gtk-4.1-dev build-essential libssl-dev libayatana-appindicator3-dev librsvg2-dev`.
- Android (fase 2): Android Studio, SDK/NDK y `JAVA_HOME`.

## Puesta en marcha

```bash
npm install
npm run dev          # abre la ventana en modo desarrollo
npm run build        # genera el instalador de la plataforma actual
cargo test --manifest-path src-tauri/Cargo.toml   # pruebas del almacenamiento
```

Primera ejecución: si la base está vacía, la app carga `ui/seed.json`
(los 60 envíos y las 6 fichas de casillero) y a partir de ahí todo vive en SQLite.

### Dónde quedan los datos

| Sistema | Ruta |
|---|---|
| Windows | `%APPDATA%\com.kryptale.prealertapp\` |
| Linux | `~/.local/share/com.kryptale.prealertapp/` |
| Android | datos privados de la app |

Dentro: `prealertapp.db` (+ WAL) y `blobs/<sha256>.bin`.

## Los dos identificadores

- `id` — uuid, identidad estable. No se muestra y nunca cambia. Es la clave de
  la base y, en el futuro, de la fusión entre dispositivos.
- `code` — `ENV-061`, lo que ves en pantalla. Puede repartirse entre equipos sin
  romper nada porque no es la clave de nada.

## Estructura

```
ui/            interfaz: index.html, app.js, boot-theme.js, seed.json
src-tauri/     Rust: model, db, blobs, comandos y pruebas
docs/          arquitectura y diseño de sincronización
tools/         generadores de una sola vez (conversión del prototipo, icono)
```

## Nota sobre el código de este commit

El código se escribió **sin compilar**: la máquina donde se generó no tenía
toolchain de Rust. Si algo no compila, el primer sitio donde mirar es
`src-tauri/src/db.rs` (SQL) y `Cargo.toml` (versiones de crates).
