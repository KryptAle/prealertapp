// Prueba de humo del frontend sin navegador: ejecuta ui/app.js en un contexto
// con DOM simulado y comprueba que el arranque asíncrono hidrata el estado.
//
// Uso: node tools/smoke.mjs

import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1'), '..');
const app = fs.readFileSync(path.join(REPO, 'ui', 'app.js'), 'utf8');
const seed = JSON.parse(fs.readFileSync(path.join(REPO, 'tools', 'fixtures', 'seed.json'), 'utf8'));

const el = () => ({
  innerHTML: '', textContent: '', value: '', className: '', style: {}, dataset: {}, checked: false,
  classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
  addEventListener() {}, removeEventListener() {}, appendChild() {}, remove() {},
  insertAdjacentHTML() {}, setAttribute() {}, removeAttribute() {}, getAttribute: () => null,
  querySelector: () => el(), querySelectorAll: () => [], closest: () => null,
  focus() {}, select() {}, scrollIntoView() {}, click() {}
});

const store = {};
const ctx = {
  console,
  setTimeout, clearTimeout, Date, Math, JSON, Number, String, Boolean, Array, Object,
  isFinite, parseInt, parseFloat, RegExp, Promise, Error,
  document: {
    querySelector: () => el(),
    querySelectorAll: () => [],
    getElementById: () => null,
    createElement: () => el(),
    addEventListener() {},
    documentElement: { setAttribute() {}, getAttribute: () => 'dark' },
    body: el()
  },
  localStorage: {
    getItem: (k) => (k in store ? store[k] : (k === 'prealertapp.v1' ? JSON.stringify(seed) : null)),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  },
  fetch: async () => ({ ok: true, json: async () => seed }),
  crypto: { randomUUID: () => 'uuid-' + Math.random().toString(16).slice(2, 10) },
  navigator: {},
  confirm: () => true,
  alert: () => {},
  Blob: function () {},
  URL: { createObjectURL: () => 'blob:', revokeObjectURL() {} },
  FileReader: function () {},
  Image: function () {},
  CSS: { escape: (s) => String(s) }
};
ctx.window = ctx;
ctx.globalThis = ctx;

const probe = `
;globalThis.__probe = () => ({
  envios: state.envios.length,
  productos: state.envios.reduce((a, e) => a + (e.productos || []).length, 0),
  direcciones: (state.direcciones || []).length,
  primero: state.envios[0] ? {
    code: state.envios[0].code,
    tipoId: typeof state.envios[0].id,
    esUuid: /^[0-9a-f]{8}-[0-9a-f]{4}/.test(state.envios[0].id),
    prods: state.envios[0].productos.length
  } : null
});
`;

vm.createContext(ctx);
try {
  vm.runInContext(app + probe, ctx, { filename: 'app.js' });
} catch (e) {
  console.error('FALLO al evaluar app.js: ' + e.message);
  process.exit(1);
}

await new Promise((r) => setTimeout(r, 50));

const r = ctx.__probe();
const checks = [
  ['60 envíos cargados', r.envios === 60],
  ['204 productos', r.productos === 204],
  ['6 direcciones', r.direcciones === 6],
  ['código visible conservado', r.primero && r.primero.code === 'ENV-001'],
  ['id es uuid', r.primero && r.primero.esUuid],
  ['productos del primer envío', r.primero && r.primero.prods === 7]
];

let bad = 0;
for (const [name, ok] of checks) {
  if (!ok) bad++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name);
}
console.log('\n' + (checks.length - bad) + '/' + checks.length + ' comprobaciones pasaron');
process.exit(bad ? 1 : 0);
