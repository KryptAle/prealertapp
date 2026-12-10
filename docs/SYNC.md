# Sincronización (fase 3) — diseño

## Estado

| Pieza | Estado |
|---|---|
| Formato de operación (`RemoteOp`) y cargas por entidad | **Hecho** |
| Regla de fusión `(updated_at, device_id)` | **Hecho** |
| Exportación por cursor (`export_ops`) | **Hecho** |
| Aplicación idempotente con tumbas (`apply_ops`) | **Hecho** |
| Sobre cifrado XChaCha20-Poly1305 + Argon2id | **Hecho** |
| Transporte S3 (subir/bajar) | Pendiente (3b) |
| Pantalla de sincronización en Ajustes | Pendiente (3b) |

Probado en `src-tauri/tests/sync.rs`: dos bases, exportar en una y aplicar en
la otra; idempotencia; propagación de borrados; cifrado ida y vuelta; autoría
preservada; cursor que evita reenviar todo.

Todavía no implementada. Este documento fija las decisiones para no tener que
rehacer la base.

## El problema real

Menos de 5 MB, **un usuario**, dos dispositivos (PC y Android), escritura a
ráfagas y nunca simultánea. No hace falta tiempo real ni multiusuario: hace
falta **no perder datos** y resolver el caso raro de edición en paralelo.

## Camino elegido: objeto cifrado en almacenamiento S3

```
PC          ──sube──▶  R2 / B2  ◀──sube──  Android
  │         (ops + blobs)                    │
  └── SQLite local (fuente de verdad) ───────┘
```

- **Transporte:** cualquier almacenamiento compatible con S3. Cloudflare R2
  (10 GB gratis, sin cargo por salida) o Backblaze B2.
- **Formato:** un archivo de operaciones por dispositivo (`ops/<device_id>.jsonl`)
  más los blobs por hash. Nada de un único archivo compartido: así dos equipos
  nunca escriben el mismo objeto.
- **Cifrado:** AES-GCM con llave derivada de una frase (Argon2). El bucket
  guarda bytes opacos. Si se pierde la frase, se pierden los datos: hay que
  documentar dónde se guarda.
- **Cursor:** cada dispositivo recuerda hasta qué `seq` leyó de cada par.

## Algoritmo de fusión

Por registro, comparando `(updated_seq, updated_at, device_id)`:

1. Leer las operaciones ajenas desde el cursor propio.
2. Aplicar por `id`: gana el `updated_seq` mayor; si empatan, el `updated_at`
   mayor; si vuelven a empatar, el `device_id` menor (desempate determinista:
   todos los equipos llegan al mismo resultado).
3. Una tumba gana sobre una versión viva más antigua; una versión viva más
   nueva que la tumba la resucita (caso de «lo borré y lo volví a crear»).
4. Avanzar el cursor y persistir.

Con un solo dispositivo escribiendo a la vez, esto se comporta como
«last write wins» y nunca pierde nada de lo que estaba en pantalla.

## Blobs

- Se suben solo los hashes que faltan en el índice remoto.
- Se descargan solo los hashes referenciados por registros vivos.
- Nunca se borran del bucket automáticamente: un blob huérfano cuesta bytes,
  pero borrarlo puede romper una versión que otro equipo aún no leyó.

## Plan de implementación

1. `sync/mod.rs` con el algoritmo de fusión puro (sin red) y pruebas con dos
   bases en memoria. **Primero la lógica, después el transporte.**
2. Cliente S3 mínimo (`object_store` o llamadas firmadas con `reqwest`).
3. Cifrado y derivación de llave.
4. Pantalla en Ajustes: frase, dispositivo, «sincronizar ahora», último estado.

## Alternativas evaluadas

| Opción | Por qué no |
|---|---|
| Supabase | El plan gratis pausa el proyecto tras ~7 días de inactividad |
| Firebase | Sin SDK oficial para Rust; dependencia fuerte |
| Turso/libSQL | Menos código, pero ata la app a un proveedor |
| Syncthing | Sin código, pero resuelve conflictos dejando copias a mano |
| AWS Amplify | El plan de la web es *hosting*, no base de datos |
