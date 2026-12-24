# prealert-sync

Worker mínimo para avisar a los demás equipos que hay cambios nuevos en
Prealertapp. Usa un Durable Object (SQLite) con WebSocket Hibernation API.

- `GET /health`: estado público del Worker.
- `WS /ws?token=<sha256-de-la-frase>`: sala autenticada. Un mensaje JSON
  `{"type":"change"}` se reenvía a los demás clientes conectados.
- El Durable Object guarda los archivos cifrados de operaciones
  (`ops/<equipo>.papp`) en su almacenamiento SQLite. Las imágenes siguen en
  R2/S3 mediante el transporte de blobs.

## API de operaciones

Todas las rutas requieren `?token=<sha256-de-la-frase>`.

- `GET /api/ops?prefix=ops/` → `{"keys":["ops/<equipo>.papp", ...]}`.
- `GET /api/ops?key=ops/<equipo>.papp` → bytes del archivo cifrado (o `404`).
- `PUT /api/ops?key=ops/<equipo>.papp` con cuerpo binario → lo guarda.
- `DELETE /api/ops?key=ops/<equipo>.papp` → lo elimina (sólo pruebas).
- `GET /status` → `{"ok":true,"peers":<conexiones WebSocket>}`.

## Configurar el token

El token es el SHA-256 (hex) de la frase de sincronización de Prealertapp. Se
guarda como secreto del Worker; no está en este repo.

```powershell
npx wrangler secret put SYNC_TOKEN --config sync-worker/wrangler.jsonc
```

## Publicar

```powershell
npx wrangler deploy --config sync-worker/wrangler.jsonc
```
