/*
 * Prealertapp: aviso de cambios en tiempo real.
 *
 * El Worker autentica la conexión y delega en un único Durable Object (con
 * almacenamiento SQLite). El object actúa como sala: reenvía cada aviso de
 * "cambio" a los demás clientes conectados. No guarda datos de envíos.
 *
 * El token es el SHA-256 de la frase de sincronización; la frase nunca viaja.
 */

const ROOM = 'prealertapp';

async function tokenMatches(provided, configured) {
  if (!configured || !provided) return false;
  const enc = new TextEncoder();
  const a = enc.encode(provided);
  const b = enc.encode(configured);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export class SyncRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/health') {
      return Response.json({ ok: true, peers: this.ctx.getWebSockets().length });
    }
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket', { status: 426 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    let data;
    try { data = JSON.parse(message); } catch { return; }
    if (!data || typeof data !== 'object') return;

    if (data.type === 'ping') {
      try { ws.send(JSON.stringify({ type: 'pong' })); } catch {}
      return;
    }
    if (data.type !== 'change') return;

    const out = JSON.stringify({ type: 'change', at: Date.now() });
    for (const peer of this.ctx.getWebSockets()) {
      if (peer === ws) continue;
      try { peer.send(out); } catch {}
    }
  }

  async webSocketClose(ws, code, reason) {
    try {
      if (code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code)) ws.close(code, reason);
      else ws.close();
    } catch {}
  }

  async webSocketError() {}
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/health') {
      return Response.json({ ok: true, service: 'prealert-sync' });
    }
    if (url.pathname === '/status') {
      const token = url.searchParams.get('token') || '';
      if (!(await tokenMatches(token, env.SYNC_TOKEN))) {
        return new Response('Unauthorized', { status: 401 });
      }
      const id = env.SYNC_ROOM.idFromName(ROOM);
      return env.SYNC_ROOM.get(id).fetch(new Request('https://do/health'));
    }
    if (url.pathname === '/ws') {
      const token = url.searchParams.get('token') || '';
      if (!(await tokenMatches(token, env.SYNC_TOKEN))) {
        return new Response('Unauthorized', { status: 401 });
      }
      const id = env.SYNC_ROOM.idFromName(ROOM);
      return env.SYNC_ROOM.get(id).fetch(request);
    }
    return new Response('Not found', { status: 404 });
  }
};
