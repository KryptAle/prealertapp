// Genera src-tauri/icons/icon.png (512x512) y icon.ico (multitamaño).
// Uso: node tools/make-icon.mjs
//
// Tauri exige el .ico en Windows para el recurso del ejecutable, incluso si el
// bundle usa PNG. El .ico lleva PNG comprimidos de 16 a 256 px.

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const BASE = 512;
const RADIUS = 112 / BASE; // proporción del radio
const CHECK = [
  [150 / BASE, 268 / BASE, 232 / BASE, 342 / BASE],
  [232 / BASE, 342 / BASE, 372 / BASE, 190 / BASE]
];
const THICK = 36 / BASE;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

function roundedRectAlpha(x, y, size, radiusPx) {
  const half = size / 2;
  const dx = Math.max(Math.abs(x - half) - (half - radiusPx), 0);
  const dy = Math.max(Math.abs(y - half) - (half - radiusPx), 0);
  const d = Math.sqrt(dx * dx + dy * dy) - radiusPx;
  return clamp(0.5 - d, 0, 1);
}

function segDist(x, y, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const wx = x - x1;
  const wy = y - y1;
  const len2 = vx * vx + vy * vy;
  const t = len2 === 0 ? 0 : clamp((wx * vx + wy * vy) / len2, 0, 1);
  return Math.hypot(x - (x1 + t * vx), y - (y1 + t * vy));
}

/** Devuelve un buffer RGBA de size×size con el icono dibujado. */
function render(size) {
  const out = Buffer.alloc(size * size * 4);
  const radiusPx = RADIUS * size;
  const thick = Math.max(1.2, THICK * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;

      const t = clamp((x / size) * 0.5 + (y / size) * 0.5, 0, 1);
      let r = lerp(79, 124, t);
      let g = lerp(70, 58, t);
      let b = lerp(229, 237, t);

      let dCheck = Infinity;
      for (const [x1, y1, x2, y2] of CHECK) {
        dCheck = Math.min(dCheck, segDist(x / size, y / size, x1, y1, x2, y2));
      }
      const checkA = clamp(thick / size / 2 + 1.5 / size - dCheck, 0, 1) * (dCheck * size < thick / 2 + 1 ? 1 : 0);
      const a2 = clamp((thick / 2 + 0.5 - dCheck * size) / 1.2, 0, 1);
      const ca = Math.max(checkA, a2);
      r = lerp(r, 255, ca);
      g = lerp(g, 255, ca);
      b = lerp(b, 255, ca);

      out[i] = Math.round(r);
      out[i + 1] = Math.round(g);
      out[i + 2] = Math.round(b);
      out[i + 3] = Math.round(roundedRectAlpha(x, y, size, radiusPx) * 255);
    }
  }
  return out;
}

/* ---------- codificación PNG ---------- */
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

function toPng(size, rgba) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  let o = 0;
  for (let y = 0; y < size; y++) {
    raw[o++] = 0;
    rgba.copy(raw, o, y * size * 4, (y + 1) * size * 4);
    o += size * 4;
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

/** ICO con entradas PNG (soportado desde Windows Vista). */
function toIco(sizes) {
  const images = sizes.map((s) => ({ size: s, png: toPng(s, render(s)) }));

  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // tipo: icono
  header.writeUInt16LE(images.length, 4);

  let offset = 6 + images.length * 16;
  const entries = [];
  for (const img of images) {
    const e = Buffer.alloc(16);
    e[0] = img.size >= 256 ? 0 : img.size; // 0 significa 256
    e[1] = img.size >= 256 ? 0 : img.size;
    e[2] = 0;
    e[3] = 0;
    e.writeUInt16LE(1, 4); // planos
    e.writeUInt16LE(32, 6); // bits por pixel
    e.writeUInt32LE(img.png.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += img.png.length;
    entries.push(e);
  }

  return Buffer.concat([header, ...entries, ...images.map((i) => i.png)]);
}

/* ---------- escribir ---------- */
const here = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
const icondir = path.join(here, '..', 'src-tauri', 'icons');
fs.mkdirSync(icondir, { recursive: true });

const png512 = toPng(BASE, render(BASE));
fs.writeFileSync(path.join(icondir, 'icon.png'), png512);

const ico = toIco([16, 24, 32, 48, 64, 128, 256]);
fs.writeFileSync(path.join(icondir, 'icon.ico'), ico);

console.log(JSON.stringify({
  png: { bytes: png512.length, size: '512x512' },
  ico: { bytes: ico.length, count: ico.readUInt16LE(4), sizes: '16,24,32,48,64,128,256' }
}, null, 2));
