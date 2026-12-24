# Alternativas para reemplazar la sincronización actual

Revisado: 24 de diciembre de 2026. Precios oficiales publicados en esa fecha;
pueden cambiar. Todos los importes son en USD.

## Diagnóstico corto de lo actual

- La sincronización actual sube, por cada dispositivo, un archivo cifrado con
  todas sus filas a Cloudflare R2 y los demás lo consultan periódicamente.
- El atajo que comparaba solo el **tamaño** del archivo remoto podía saltarse
  archivos cuyo contenido cambió sin cambiar la longitud (por ejemplo, pasar el
  peso de `0,5` a `0,6`). Ya se quitó ese atajo: ahora se descarga y descifra
  para comprobar.
- No es una sincronización en tiempo real: hay que esperar el sondeo y subir de
  nuevo el archivo completo.
- La resolución de conflictos es por fila completa: si se editan campos
  distintos de un mismo envío casi a la vez, un lado pisa al otro.
- No hay cola de operaciones atómica, acuse de recibo ni reconexión por
  WebSocket.

## Comparación

| Opción | Precio mínimo | ¿Empuja cambios al instante? | Encaje con Prealertapp | Esfuerzo / riesgo |
|---|---:|---|---|---|
| **Supabase** (Postgres + Realtime) | **$0** (Free); Pro $25/mes | Sí: WebSocket de Realtime (`postgres_changes`) | Bueno: tablas SQL, Auth y RLS; el SQLite local sigue siendo la copia offline | Medio. Hay que hacer una outbox local y suscribirse al WebSocket; Free pausa proyectos tras 1 semana sin actividad |
| **Firebase Firestore** | **$0** (Spark); Blaze por uso | Sí: listeners `onSnapshot` | Regular: hay que trocear el estado en documentos; su SDK web pesa y no es SQL | Medio. Lógica offline y Auth ya vienen; lock-in y sin SQL |
| **PowerSync** | **$0** (Cloud Free); Pro desde $49/mes | Sí, motor de sincronización en tiempo real | Muy bueno para SQLite offline, pero el SDK de Tauri está **alpha** | Alto. Hay que usar su esquema y base Postgres/MySQL; la capa Rust local se cambia bastante |
| **Cloudflare Durable Objects + WebSocket** (a medida) | **$0** (Workers Free, DO SQLite); Paid $5/mes | Sí: WebSocket Hibernation | Muy bueno: ya usas Cloudflare R2 y se puede conservar el cifrado actual | Alto. Hay que escribir y mantener el Worker/DO, la autenticación y la recuperación de caídas |
| **PocketBase** (autoalojado) | $0 de licencia + VPS (~$4–6/mes) | Sí, por SSE (equivale a WebSocket para recibir) | Bueno: un binario con SQLite y panel de administración | Medio-alto. Hay que administrar servidor, TLS, backups y dominio |

## Detalle de las opciones recomendables

### Supabase — la más cómoda si no quiero administrar servidores

- Free: 500 MB de base, 5 GB de salida, 2 proyectos activos, 200 conexiones
  Realtime simultáneas y 2 millones de mensajes Realtime al mes. Pro: desde
  $25/mes, sin pausa por inactividad.
- Realtime usa un WebSocket: al insertar una fila de cambios, PostgreSQL la
  publica y Supabase la manda al instante a los demás equipos.
- Para Prealertapp: una tabla `sync_ops` (o tablas por entidad), una cuenta
  compartida por los dos dispositivos, Row Level Security, una cola local en
  SQLite y suscripción a `postgres_changes`. El SQLite local seguiría mandando
  cuando no haya internet.
- Ventaja: es Postgres normal, se puede auditar, hacer backup y consultar. No
  obliga a cambiar toda la UI.
- Contra: tenemos que implementar la cola y el merge de operaciones; el plan Free
  pausa el proyecto tras una semana sin uso (con uso normal no pasa; para
  evitarlo del todo hay que pasar a Pro).

### PowerSync — el más “local-first” de verdad

- Cloud Free: 2 GB sincronizados al mes, 500 MB alojados y hasta 50 clientes
  simultáneos. Pro: desde $49/mes, 30 GB al mes.
- Maneja automáticamente SQLite local, descarga de cambios, subida de ediciones
  y estado de sincronización. Se apoya en una base Postgres (puede ser la de
  Supabase) como fuente de verdad.
- Hay SDK oficial para Tauri: plugin en Rust + paquete JavaScript con SQLite
  nativo, sin WASM ni IndexedDB. Pero está marcado **alpha** y hoy conectar
  desde JavaScript no está soportado (hay que hacer el conector en Rust).
- Contra: es la mayor migración de las cuatro; nuestro `db.rs` actual se
  reemplazaría en gran parte. Es la opción a elegir si el objetivo es
  priorizar offline-first y no importa pagar/usar el SDK alpha.

### Cloudflare Durable Objects + WebSocket — la más barata y flexible

- Se puede empezar gratis: Workers Free ya incluye Durable Objects con backend
  SQLite. Límites diarios: 100.000 peticiones, 13.000 GB-s de duración,
  5 millones de filas leídas y 100.000 filas escritas, además de 5 GB de
  almacenamiento total. Para dos dispositivos con ediciones ocasionales sobra.
- Si se necesita más cupo o evitar los cortes diarios del plan gratuito:
  Workers Paid cuesta $5/mes por cuenta (no por proyecto) e incluye 1 millón de
  peticiones a Durable Objects y 400.000 GB-s al mes. Los excesos se cobran por
  uso: $0,15 por millón de peticiones adicionales y $12,50 por millón de GB-s
  adicionales; también se cobran las filas leídas/escritas y el almacenamiento
  SQLite. No se paga por “tokens”: se mide número de peticiones, tiempo activo y
  filas/almacenamiento.
- La conexión WebSocket es una petición; los mensajes salientes no se cobran y
  los entrantes cuentan con una proporción 20:1 para facturación. Con la API de
  WebSocket Hibernation el objeto duerme sin cerrar las conexiones y no genera
  duración mientras esté inactivo.
- Ya tienes R2 para las imágenes; ésta sería la forma natural de quedarse en
  Cloudflare. El Durable Object lleva la secuencia de cambios y los clientes
  reciben un WebSocket; al reconectar piden los cambios perdidos.
- Ventaja: el costo fijo es el más bajo y no hay límite práctico de
  proveedor. Se puede seguir cifrando del lado del cliente.
- Contra: el servidor es código nuestro (Worker + Durable Object), hay que
  hacer login/token, almacenamiento, migraciones y pruebas de reconexión.
  Buenos para invertir una o dos versiones; no es una solución “crear cuenta
  y listo”.

### Firebase Firestore — cómodo, pero no encaja tan bien

- Spark (gratis): 1 GiB alojado, 50.000 lecturas de documentos, 20.000
  escrituras y 20.000 borrados por día. Blaze es pago por uso.
- `onSnapshot` entrega actualizaciones en tiempo real y el SDK web tiene caché
  offline.
- Contra: es NoSQL, cada documento tiene límite de 1 MiB y habría que replantear
  los envíos/productos; el SDK que habría que integrar en la interfaz sin
  bundler es un cambio grande. El lock-in es fuerte.

## Mi recomendación

1. **Empezar por Supabase** si quieres algo administrado, barato y sin mantener
   un servidor. El tier Free alcanza de sobra para dos dispositivos y unos
   cientos de envíos. Solo necesitaríamos crear una cuenta, un proyecto y una
   cuenta de usuario para iniciar sesión en ambos equipos. Si molesta la pausa
   por inactividad, se pasa a Pro ($25/mes).
2. Si prefieres quedarte en **Cloudflare**, la opción con WebSocket real
   (Durable Objects) puede empezar en $0/mes (Workers Free), conserva R2 y no
   tiene un costo fijo mientras el uso quede dentro de los límites diarios;
   requiere construir el backend (Worker + Durable Object).
3. **PowerSync** sería la opción técnicamente más alineada con SQLite
   offline-first, pero su SDK de Tauri está alpha y es la migración más grande.
   Yo la dejaría como plan B o siguiente iteración.
4. No recomiendo pasar a Firebase para este modelo de datos.

## Fuentes oficiales

- Supabase, precios: https://supabase.com/pricing (y https://supabase.com/pricing.md)
- Supabase Realtime (Postgres Changes): https://supabase.com/docs/guides/realtime/postgres-changes
- Supabase Realtime, protocolo WebSocket: https://supabase.com/docs/guides/realtime/protocol
- PowerSync, precios: https://powersync.com/pricing (y https://powersync.com/pricing.md)
- PowerSync, SDK de Tauri (alpha, 31-mar-2026): https://releases.powersync.com/announcements/introducing-the-powersync-tauri-sdk-alpha
- Cloudflare Workers, precios: https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare Durable Objects, precios y WebSocket Hibernation: https://developers.cloudflare.com/durable-objects/platform/pricing/
- Firebase Firestore, cuotas gratuitas: https://firebase.google.com/docs/firestore/quotas
- Firebase Firestore, listeners en tiempo real: https://firebase.google.com/docs/firestore/query-data/listen
- PocketBase: https://pocketbase.io/
