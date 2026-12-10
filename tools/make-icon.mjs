// Genera src-tauri/icons/icon.png (512x512) sin dependencias externas.
// Uso: node tools/make-icon.mjs
//
// Diseño: cuadrado redondeado con degradado índigo→violeta y un check blanco.

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const S = 512;
const RADIUS = 112;
const px = new Uint8Array(S * S * 3);

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

function roundedRectAlpha(x, y, size, radius) {
  const half = size / 2;
  const dx = Math.max(Math.abs(x - half) - (half - radius), 0);
  const dy = Math.max(Math.abs(y - half) - (half - radius), 0);
  const d = Math.sqrt(dx * dx + dy * dy) - radius;
  return clamp(0.5 - d, 0, 1);
}

function segDist(x, y, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const wx = x - x1;
  const wy = y - y1;
  const len2 = vx * vx + vy * vy;
  const t = len2 === 0 ? 0 : clamp((wx * vx + wy * vy) / len2, 0, 1);
  const cx = x1 + t * vx;
  const cy = y1 + t * vy;
  return Math.hypot(x - cx, y - cy);
}

const CHECK = [
  [150, 268, 232, 342],
  [232, 342, 372, 190],
];
const THICK = 36;

for (let y = 0; y < S; y++) {
  for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 3;

    // degradado diagonal
    const t = clamp((x / S) * 0.5 + (y / S) * 0.5, 0, 1);
    let r = lerp(79, 124, t);
    let g = lerp(70, 58, t);
    let b = lerp(229, 237, t);

    // check blanco
    let dCheck = Infinity;
    for (const [x1, y1, x2, y2] of CHECK) {
      dCheck = Math.min(dCheck, segDist(x, y, x1, y1, x2, y2));
    }
    const checkA = clamp(THICK / 2 + 0.5 - dCheck, 0, 1);
    r = lerp(r, 255, checkA);
    g = lerp(g, 255, checkA);
    b = lerp(b, 255, checkA);

    // transparencia fuera del cuadrado redondeado (se calcula en la 2ª pasada)

    // PNG sin canal alfa: se compone sobre el color de fondo del borde
    // (se emite RGBA para conservar las esquinas transparentes)
    px[i] = Math.round(r);
    px[i + 1] = Math.round(g);
    px[i + 2] = Math.round(b);
  }
}

// segunda pasada: alfa
const alphaBuf = new Uint8Array(S * S);
for (let y = 0; y < S; y++) {
  for (let x = 0; x < S; x++) {
    alphaBuf[y * S + x] = Math.round(roundedRectAlpha(x, y, S, RADIUS) * 255);
  }
}

/* ---------- codificar PNG RGBA ---------- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

const raw = Buffer.alloc(S * (S * 4 + 1));
let o = 0;
for (let y = 0; y < S; y++) {
  raw[o++] = 0; // filtro none
  for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 3;
    raw[o++] = px[i];
    raw[o++] = px[i + 1];
    raw[o++] = px[i + 2];
    raw[o++] = alphaBuf[y * S + x];
  }
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(S, 0);
ihdr.writeUInt32BE(S, 4);
ihdr[8] = 8; // profundidad
ihdr[9] = 6; // RGBA
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

const out = path.join(path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1'), '..', 'src-tauri', 'icons', 'icon.png');
fs.writeFileSync(out, png);
console.log(JSON.stringify({ archivo: out, bytes: png.length, size: `${S}x${S}` }));
