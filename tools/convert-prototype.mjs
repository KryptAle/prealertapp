// Convierte el prototipo HTML en los archivos del frontend de Tauri.
// Uso: node tools/convert-prototype.mjs
//
// Entrada : ../../src-app-v3.html  y  ../../app-seed.json  (prototipo)
// Salida  : ui/index.html, ui/app.js, ui/seed.json
//
// Es una herramienta de migración de una sola vez: los archivos generados se
// versionan y el prototipo no se necesita para compilar la app.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { randomUUID } from 'node:crypto';

const HERE = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
const REPO = path.resolve(HERE, '..');
const PROTO = path.resolve(REPO, '..');

const read = (p) => fs.readFileSync(p, 'utf8');
const must = (src, from, to, label) => {
  if (!src.includes(from)) throw new Error('ancla no encontrada: ' + label);
  return src.split(from).join(to);
};

const html = read(path.join(PROTO, 'src-app-v3.html'));
const seedSrc = JSON.parse(read(path.join(PROTO, 'app-seed.json')));

/* ---------- 1. separar los dos bloques <script> ---------- */
const blocks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if (blocks.length !== 2) throw new Error('esperaba 2 bloques <script>, hay ' + blocks.length);
const bootScript = blocks[0][1].trim();   // tema inicial
let app = blocks[1][1];                   // aplicación

/* ---------- 2. ajustes del frontend ---------- */

// 2.1 la semilla deja de estar incrustada: se carga desde seed.json
app = must(app, 'const SEED = __SEED__;', 'let SEED = { envios: [], direcciones: [] };', 'SEED');

// 2.2 almacenamiento: SQLite vía Tauri, localStorage como respaldo en navegador
const storeBlock = `const TAURI = typeof window !== 'undefined' && window.__TAURI__ && window.__TAURI__.core;
const STORE = {
  async load(){
    if (TAURI){
      try { return await TAURI.invoke('load_state'); }
      catch (e) { console.error('load_state', e); }
    }
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  },
  async save(data){
    if (TAURI){
      try { await TAURI.invoke('save_state', { data }); return; }
      catch (e) { console.error('save_state', e); toast('No se pudo guardar: ' + e); return; }
    }
    try { localStorage.setItem(KEY, JSON.stringify(data)); }
    catch (e) { toast('No se pudo guardar (¿imágenes muy grandes?)'); }
  }
};

let saveTimer = null;
function save(){
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { STORE.save(state); }, 200);
}`;

const oldLoad = `function load(){
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const d = JSON.parse(raw); if (d && Array.isArray(d.envios)) return normalize(d); }
  } catch(e) {}
  return normalize(JSON.parse(JSON.stringify(SEED)));
}
let saveTimer = null;
function save(){
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch(e){ toast('No se pudo guardar (¿imágenes muy grandes?)'); }
  }, 200);
}`;
app = must(app, oldLoad, storeBlock, 'load/save');

// 2.3 el estado arranca vacío y se hidrata en boot()
app = must(app, 'let state = load();', "let state = normalize({ envios: [], direcciones: [] });", 'state init');

// 2.4 identidad estable (uuid) separada del código visible (ENV-061)
const oldIds = `function nextEnvioId(){
  let max = 0;
  for (const e of state.envios){ const m = /^ENV-(\\d+)$/.exec(e.id||''); if (m) max = Math.max(max, Number(m[1])); }
  return 'ENV-' + String(max+1).padStart(3,'0');
}
function nextProdId(){
  let max = 0;
  for (const e of state.envios) for (const p of (e.productos||[])){
    const m = /^PRD-(\\d+)$/.exec(p.id||''); if (m) max = Math.max(max, Number(m[1]));
  }
  return 'PRD-' + String(max+1).padStart(4,'0');
}`;
const newIds = `function newId(){
  try { return crypto.randomUUID(); }
  catch (e) { return 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
}
function nextEnvioCode(){
  let max = 0;
  for (const e of state.envios){
    const m = /^ENV-(\\d+)$/.exec(e.code || e.id || '');
    if (m) max = Math.max(max, Number(m[1]));
  }
  return 'ENV-' + String(max + 1).padStart(3, '0');
}
function nextProdId(){ return newId(); }`;
app = must(app, oldIds, newIds, 'nextEnvioId');

// 2.5 migración de datos viejos dentro de normalize()
const oldNorm = `    if (!Array.isArray(e.productos)) e.productos = [];
    if (e.prealertado == null) e.prealertado = false;`;
const newNorm = `    if (!e.code) e.code = e.id || 'ENV-000';
    if (!e.id || /^ENV-\\d+$/.test(e.id)) e.id = newId();
    if (!Array.isArray(e.productos)) e.productos = [];
    for (const p of e.productos){ if (!p.id) p.id = newId(); }
    if (e.prealertado == null) e.prealertado = false;`;
app = must(app, oldNorm, newNorm, 'normalize');

// 2.6 el código visible en la fila
app = must(app, '<b>${esc(e.id)}</b>', '<b>${esc(e.code || e.id)}</b>', 'código en fila');

// 2.7 creación y duplicado usan uuid + código
app = must(app, "id: nextEnvioId(), tracking:'', casillero:'Sin registrar', tienda:'Sin registrar',",
  "id: newId(), code: nextEnvioCode(), tracking:'', casillero:'Sin registrar', tienda:'Sin registrar',", 'nuevo envío');
app = must(app, '    copy.id = nextEnvioId(); copy.tracking = \'\';',
  '    copy.id = newId(); copy.code = nextEnvioCode(); copy.tracking = \'\';', 'duplicar');
app = must(app, "const id = 'dir-' + Date.now().toString(36) + Math.floor(Math.random()*99);", 'const id = newId();', 'nuevo casillero');
app = must(app, "if (!confirm('¿Eliminar el envío ' + id + ' y sus productos?')) return;",
  "if (!confirm('¿Eliminar el envío ' + (e.code || id) + ' y sus productos?')) return;", 'confirmar borrado');

// 2.8 arranque asíncrono
const oldBoot = `applyTheme(currentTheme());
render();`;
const newBoot = `async function boot(){
  try {
    if (!SEED.envios.length){
      const r = await fetch('./seed.json');
      if (r.ok) SEED = await r.json();
    }
  } catch (e) { console.warn('seed', e); }
  let saved = null;
  try { saved = await STORE.load(); } catch (e) { console.warn('load', e); }
  state = normalize(saved || JSON.parse(JSON.stringify(SEED)));
  applyTheme(currentTheme());
  render();
}
boot();`;
app = must(app, oldBoot, newBoot, 'arranque');

/* ---------- 3. index.html ---------- */
let index = html
  .replace(blocks[0][0], '<script src="./boot-theme.js"></script>')
  .replace(blocks[1][0], '<script src="./app.js"></script>')
  .replace('<title>Prealertas · control de envíos</title>',
           '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; img-src \'self\' data:; style-src \'self\' \'unsafe-inline\'; script-src \'self\'">\n<title>Prealertapp · control de envíos</title>');

/* ---------- 4. semilla en el modelo nuevo ---------- */
const dirMatch = app.match(/const DIR_SEED = (\[[\s\S]*?\n\]);/);
if (!dirMatch) throw new Error('no encontré DIR_SEED');
const DIR_SEED = vm.runInNewContext('(' + dirMatch[1] + ')');

const seed = {
  version: 1,
  generado: new Date().toISOString(),
  envios: seedSrc.envios.map((e) => {
    const notas = e.notas || '';
    const conCosto = Number(e.costoBs) > 0
      ? (notas ? notas + ' — ' : '') + 'Costo envío original: ' + Number(e.costoBs).toFixed(2) + ' Bs'
      : notas;
    return {
      id: randomUUID(),
      code: e.id,
      tracking: e.tracking || '',
      casillero: e.casillero || 'Sin registrar',
      tienda: e.tienda || 'Sin registrar',
      tipo: 'Sin definir',
      fechaPedido: e.fechaPedido || '',
      fechaCasillero: e.fechaCasillero || '',
      fechaEnvio: e.fechaEnvio || '',
      fechaEntrega: e.fechaEntrega || '',
      peso: e.peso ?? null,
      costoUsd: null,
      tasaBcv: null,
      tasaUsdt: null,
      notas: conCosto,
      prealertado: false,
      prealertaFecha: '',
      productos: (e.productos || []).map((p) => ({
        id: randomUUID(),
        nombre: p.nombre || '',
        valor: p.valor ?? null,
        cant: p.cant ?? 1,
        imagen: ''
      }))
    };
  }),
  direcciones: DIR_SEED
};

/* ---------- 5. escribir ---------- */
const ui = path.join(REPO, 'ui');
fs.mkdirSync(ui, { recursive: true });
fs.writeFileSync(path.join(ui, 'index.html'), index, 'utf8');
fs.writeFileSync(path.join(ui, 'app.js'), app, 'utf8');
fs.writeFileSync(path.join(ui, 'boot-theme.js'), bootScript + '\n', 'utf8');
fs.writeFileSync(path.join(ui, 'seed.json'), JSON.stringify(seed, null, 2), 'utf8');

// comprobaciones de humo sobre lo generado
const out = fs.readFileSync(path.join(ui, 'app.js'), 'utf8');
const checks = {
  'sin __SEED__': !out.includes('__SEED__'),
  'usa STORE': out.includes('const STORE ='),
  'arranque async': out.includes('async function boot()'),
  'uuid': out.includes('function newId()'),
  'codigo visible': out.includes('esc(e.code || e.id)'),
  'localStorage de respaldo': out.includes('localStorage.setItem')
};
const bad = Object.entries(checks).filter(([, v]) => !v).map(([k]) => k);
if (bad.length) throw new Error('fallaron: ' + bad.join(', '));

console.log(JSON.stringify({
  envios: seed.envios.length,
  productos: seed.envios.reduce((a, e) => a + e.productos.length, 0),
  direcciones: seed.direcciones.length,
  app_js_bytes: out.length,
  checks: Object.keys(checks).length
}, null, 2));
