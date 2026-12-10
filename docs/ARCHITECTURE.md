# Arquitectura

## Principio rector: local-first

La aplicación **no necesita internet para funcionar**. La base de datos local es
la fuente de verdad y la nube será solo el transporte entre dispositivos. Si el
servicio de almacenamiento desaparece, se sigue trabajando igual.

```
┌──────────────────────────────────────────────┐
│ ui/  HTML + CSS + JS (sin framework)         │
│      estado en memoria · render propio       │
├──────────────────────────────────────────────┤
│ Rust (Tauri 2)                               │
│   load_state / save_state / storage_info     │
│   ├── db.rs     SQLite + huellas + tumbas     │
│   └── blobs.rs  imágenes por SHA-256          │
├──────────────────────────────────────────────┤
│ Disco: prealertapp.db (WAL) + blobs/*.bin     │
└──────────────────────────────────────────────┘
```

## Por qué Tauri y no otra cosa

- La interfaz ya existía en HTML/CSS/JS y se reutiliza sin reescribir.
- El núcleo es Rust de verdad (persistencia, cifrado y merge viven ahí).
- Windows, Linux y Android con el mismo proyecto; binarios pequeños y poca RAM.

Alternativas descartadas: Dioxus/egui (móvil inmaduro o táctil pobre),
Flutter/Compose (obligan a reescribir la interfaz en otro lenguaje).

## Contrato entre interfaz y Rust

El frontend sigue trabajando con **un documento completo en memoria** (el mismo
objeto que ya usaba el prototipo). Al guardar, envía todo:

```js
await window.__TAURI__.core.invoke('save_state', { data: state })
```

Rust compara contra la base y **solo escribe lo que cambió**. Esto mantiene la
lógica de la interfaz intacta y concentra la inteligencia de persistencia en
un solo lugar.

## Decisiones que habilitan la sincronización

### 1. Identidad separada del rótulo

`id` es un uuid y nunca se muestra; `code` (`ENV-061`) es lo que ve el usuario.
Con ids secuenciales, dos dispositivos creando «el envío 61» colisionarían.

### 2. Huella por fila

Cada fila guarda `fingerprint` (SHA-256 de sus campos editables). Un guardado
sin cambios reales **no** toca `updated_at` ni `updated_seq`. Sin esto, cada
apertura de la app parecería una edición y la sincronización sería ruido puro.

### 3. Secuencia lógica

`meta.seq` es un contador monótono que solo avanza cuando hay cambios reales.
Complementa al reloj de pared: si un equipo tiene la hora mal, el orden sigue
siendo defendible.

### 4. Tumbas en vez de `DELETE`

Borrar marca `deleted = 1`. Si se borrara de verdad, el registro volvería al
fusionar con un equipo que aún lo tenía.

### 5. Imágenes fuera del documento

`blobs/<sha256>.bin`. La base guarda solo el hash. Ventajas: deduplicación
automática, el documento no engorda y sincronizar es copiar los archivos que
falten, nunca re-subir todo.

## Deuda conocida

- **Las filas de las fichas de casillero no tienen id propio**; se derivan de
  `direccion#posición`. Reordenar filas en dos equipos a la vez puede confundir
  el merge. Aceptable mientras haya un solo dispositivo escribiendo; en la fase
  3 conviene darles uuid.
- La IPC todavía transporta las imágenes como data URL en cada guardado
  (~2 MB). Funciona, pero en la fase 2 conviene enviar solo hashes y pedir las
  imágenes con un comando aparte.
- `csp: null` en `tauri.conf.json`: no hay contenido remoto, pero endurecerlo
  es una tarea pendiente antes de distribuir la app.
