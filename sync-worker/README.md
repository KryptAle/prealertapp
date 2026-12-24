# prealert-sync

Worker mínimo para avisar a los demás equipos que hay cambios nuevos en
Prealertapp. Usa un Durable Object (SQLite) con WebSocket Hibernation API.

- `GET /health`: estado público del Worker.
- `WS /ws?token=<sha256-de-la-frase>`: sala autenticada. Un mensaje JSON
  `{"type":"change"}` se reenvía a los demás clientes conectados.
- El Durable Object no almacena envíos ni imágenes; los datos siguen cifrados en
  el almacenamiento S3/R2 actual.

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
