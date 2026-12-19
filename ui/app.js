
let SEED = { envios: [], direcciones: [], marketplaces: [] };
const KEY = 'prealertapp.v1';

const CASILLEROS = ['Sin registrar','Zoom','Wedenvíos','LibertyExpress USA','LibertyExpress España','One Way Cargo','Otra'];
const TIENDAS = ['Sin registrar','AliExpress','Amazon','eBay','MercadoLibre','Temu','Shein','Otra'];
const TIPOS = ['Sin definir','Aéreo','Marítimo','Terrestre'];
const CLIP_ICON = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';

const DIR_SEED = [
  { id:'zoom', nombre:'Zoom', subtitulo:'USA · Miami', filas:[
    { k:'Nombre', v:'NOMBRE APELLIDO' },
    { k:'Dirección', v:'2240 NW, 114th Ave' },
    { k:'Código', v:'GUA-520789' },
    { k:'Unit', v:'ZOOM-GUA' },
    { k:'Ciudad', v:'Miami, Florida 33192' },
    { k:'Teléfono', v:'305-592-3972' }
  ]},
  { id:'wedenvios', nombre:'Wedenvíos', subtitulo:'Colombia · Cúcuta', filas:[
    { k:'Nombre', v:'CODIGO - Nombre Apellido' },
    { k:'Dirección', v:'PARQUE EMPRESARIAL BOCONO, BODEGA 14' },
    { k:'Dirección 2', v:'ANILLO VIAL ORIENTAL #7N-51' },
    { k:'Sector', v:'Bocono' },
    { k:'Departamento', v:'Norte de Santander' },
    { k:'Municipio', v:'Cucuta' },
    { k:'Código postal', v:'540004' },
    { k:'Teléfono', v:'+57 3024877981' }
  ]},
  { id:'liberty-usa', nombre:'LibertyExpress', subtitulo:'USA · Doral, FL', filas:[
    { k:'Full Name', v:'Nombre Apellido' },
    { k:'Address Line 1', v:'8952 NW 24th Ter, Doral, FL 33172' },
    { k:'Address Line 2', v:'VE-7438326' },
    { k:'City', v:'Doral' },
    { k:'State', v:'Florida' },
    { k:'ZIP', v:'33172' },
    { k:'Country', v:'United States' },
    { k:'Phone', v:'(305) 5009199' }
  ]},
  { id:'liberty-es', nombre:'LibertyExpress', subtitulo:'España · Lugo', filas:[
    { k:'Nombre', v:'Nombre Apellido' },
    { k:'Dirección L1', v:'Calle Camino Real 13, Galerías, local 6, 27004, Lugo' },
    { k:'Dirección L2', v:'VE-7438326' },
    { k:'Ciudad', v:'' },
    { k:'Provincia', v:'' },
    { k:'ZIP', v:'27004' },
    { k:'País', v:'España' },
    { k:'Phone', v:'+34 685864492' }
  ]},
  { id:'oneway-maritimo', nombre:'One Way Cargo · Marítimo', subtitulo:'USA · Miami', filas:[
    { k:'Name', v:'MARITIMO - CODIGO - Nombre Apellido' },
    { k:'Address', v:'8440 NW 66th St.' },
    { k:'City', v:'Miami' },
    { k:'State', v:'Florida' },
    { k:'Zip Code', v:'33195' },
    { k:'Phone', v:'(305) 999 1745' }
  ]},
  { id:'oneway-aereo', nombre:'One Way Cargo · Aéreo', subtitulo:'USA · Miami', filas:[
    { k:'Name', v:'AEREO - CODIGO - Nombre Apellido' },
    { k:'Address', v:'8440 NW 66th St.' },
    { k:'City', v:'Miami' },
    { k:'State', v:'Florida' },
    { k:'Zip Code', v:'33195' },
    { k:'Phone', v:'(305) 999 1745' }
  ]}
];
const TIPO_ICONS = {
  'Aéreo': '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12 22 2l-7 20-4.2-7.3L2 12z"/></svg>',
  'Marítimo': '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 18c2.2-2.2 4.4-2.2 6.6 0s4.4 2.2 6.6 0 4.4-2.2 6.6 0"/><path d="M4 14V8l8-4 8 4v6"/></svg>',
  'Terrestre': '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h11v9H3zM14 10h4l3 3v2h-7z"/><circle cx="7" cy="18.5" r="1.6"/><circle cx="17.5" cy="18.5" r="1.6"/></svg>'
};

const STATUS = {
  'En tránsito al casillero':'blue',
  'En casillero (listo)':'amber',
  'En tránsito a VZLA':'violet',
  'Recibido en VZLA':'green',
  'Retrasado (+45 días)':'red',
  'Sin casillero asignado':'gray'
};
const TABS = [
  { id:'all', label:'Todas', tone:'' },
  { id:'casillero', label:'En casillero', tone:'amber' },
  { id:'transito', label:'En tránsito', tone:'' },
  { id:'entregado', label:'Entregados', tone:'green' },
  { id:'retrasado', label:'Retrasados', tone:'red' },
  { id:'sincas', label:'Sin casillero', tone:'' },
  { id:'prealerta', label:'Prealertados', tone:'green' },
  { id:'sinprealerta', label:'Sin prealerta', tone:'red' }
];

/* ---------------- state ---------------- */
let state = normalize({ envios: [], direcciones: [] });
let view = 'envios';
let tab = 'all';
let fCasillero = '';
let fTienda = '';
let orden = 'reciente';
let query = '';
const expanded = new Set();
const checked = new Set();
let sheetId = null;
let pasteTarget = null;
let modoSel = false;
let pressTimer = null;

function toggleCheck(id){
  if (checked.has(id)) checked.delete(id); else checked.add(id);
  if (!checked.size) modoSel = false;
  renderRows();
}

let ignorarClick = false;

function armarPulsacionLarga(){
  const cont = document.getElementById('rows');
  if (!cont) return;
  let x0 = 0, y0 = 0;
  const soltar = () => { clearTimeout(pressTimer); pressTimer = null; };

  cont.addEventListener('pointerdown', ev => {
    const card = ev.target.closest('.row-card');
    if (!card || ev.target.closest('input,select,textarea')) return;
    ignorarClick = false;
    x0 = ev.clientX; y0 = ev.clientY;
    soltar();
    pressTimer = setTimeout(() => {
      pressTimer = null;
      // El navegador manda un clic al soltar: hay que ignorarlo o la
      // selección recién hecha se deshace en el acto.
      ignorarClick = true;
      modoSel = true;
      checked.add(card.dataset.id);
      armarAtras();
      if (navigator.vibrate) navigator.vibrate(20);
      renderRows();
    }, 480);
  });

  // Solo se cancela si el dedo se mueve de verdad (antes valía cualquier temblor).
  cont.addEventListener('pointermove', ev => {
    if (!pressTimer) return;
    if (Math.abs(ev.clientX - x0) > 14 || Math.abs(ev.clientY - y0) > 14) soltar();
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => cont.addEventListener(n, soltar));
  window.addEventListener('scroll', soltar, { passive: true });
}

function normalize(d){
  if (!Array.isArray(d.envios)) d.envios = [];
  if (!Array.isArray(d.direcciones) || !d.direcciones.length) d.direcciones = JSON.parse(JSON.stringify(DIR_SEED));
  for (const e of d.envios){
    const costoLegacy = Number(e.costoBs) > 0;
    if (e.tasaBcv == null) e.tasaBcv = costoLegacy ? (d.tasa != null ? d.tasa : null) : null;
    if (e.tasaUsdt == null) e.tasaUsdt = costoLegacy ? (d.tasa != null ? d.tasa : null) : null;
    if (e.costoUsd == null){
      e.costoUsd = (costoLegacy && Number(e.tasaBcv) > 0)
        ? Math.round((Number(e.costoBs) / Number(e.tasaBcv)) * 100) / 100
        : null;
      // si no hay tasa con la que convertir, el monto viejo no se pierde: queda anotado
      if (e.costoUsd == null && costoLegacy){
        const marca = 'Costo envío original:';
        if (!String(e.notas || '').includes(marca)){
          e.notas = (e.notas ? e.notas + ' — ' : '') + marca + ' ' + Number(e.costoBs).toFixed(2) + ' Bs (cárgalo de nuevo en USD)';
        }
      }
    }
    delete e.costoBs;
    if (!e.code) e.code = e.id || 'ENV-000';
    if (!e.id || /^ENV-\d+$/.test(e.id)) e.id = newId();
    if (!Array.isArray(e.productos)) e.productos = [];
    for (const p of e.productos){ if (!p.id) p.id = newId(); }
    if (e.prealertado == null) e.prealertado = false;
    if (!e.tipo) e.tipo = 'Sin definir';
    if (e.volumen === undefined) e.volumen = null;
    for (const p of e.productos){ if (!p.imagen) p.imagen = ''; }
    if (typeof e.archivado !== 'boolean') e.archivado = false;
    if (!e.fechaTasa) e.fechaTasa = e.fechaCasillero || '';
  }
  return d;
}
const TAURI = typeof window !== 'undefined' && window.__TAURI__ && window.__TAURI__.core;
try {
  if (typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent || '') && document.documentElement && document.documentElement.classList) {
    document.documentElement.classList.add('android');
  }
} catch (e) {}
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
let programarSyncTimer = null;
let dirty = false;        // cambios en pantalla que aún no están en disco
let pendingSync = false;  // guardado en disco pero no subido a la nube
let lastSync = '';
/* Caché de HTML de filas: evita reconstruir tarjetas e imágenes al filtrar,
   buscar o cambiar de pestaña. Se invalida cuando los datos cambian. */
let rowCache = new Map();
let rowCacheVer = 0;
function invalidarFilas(){ rowCacheVer++; rowCache.clear(); }

function save(){
  invalidarFilas();
  dirty = true;
  updateSyncBadge();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    await STORE.save(state);
    dirty = false;
    pendingSync = true;
    try { localStorage.setItem('prealertapp.pending', '1'); } catch (e) {}
    updateSyncBadge();
    programarSync();
  }, 250);
}

async function flushSave(){
  clearTimeout(saveTimer);
  await STORE.save(state);
  dirty = false;
  pendingSync = true;
  try { localStorage.setItem('prealertapp.pending', '1'); } catch (e) {}
  updateSyncBadge();
  programarSync();
}

/// Tras cualquier cambio, sincroniza solo unos segundos después. Los botones
/// siguen mostrando el estado (Guardar y sincronizar / Sincronizar cambios / Al día).
function programarSync(){
  if (!autoSync || !TAURI) return;
  clearTimeout(programarSyncTimer);
  programarSyncTimer = setTimeout(() => {
    if (dirty || syncing){ programarSync(); return; }
    if (!pendingSync) return;
    syncRun({ silent: true });
  }, 2500);
}

function syncState(){
  if (syncing) return { k: 'pending', txt: 'Sincronizando…' };
  if (dirty) return { k: 'dirty', txt: 'Guardar y sincronizar' };
  if (pendingSync) return { k: 'pending', txt: 'Sincronizar cambios' };
  if (lastSync) return { k: 'ok', txt: 'Al día' };
  return { k: 'idle', txt: 'Sincronizar' };
}

function updateSyncBadge(){
  const b = document.getElementById('syncQuick');
  const l = document.getElementById('syncQuickLabel');
  if (!b || !l) return;
  const s = syncState();
  l.textContent = s.txt;
  b.dataset.sync = s.k;
}

/* ---------------- helpers ---------------- */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const num = v => { const n = Number(v); return isFinite(n) ? n : 0; };
const fmtUsd = n => '$' + num(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmtBs = n => num(n).toLocaleString('es-VE',{minimumFractionDigits:2,maximumFractionDigits:2}) + ' Bs';
const fmtDate = s => {
  const d = s ? s.split('-') : null;
  if (!d || d.length !== 3) return '—';
  const meses = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  return Number(d[2]) + ' ' + (meses[Number(d[1])-1] || '') + ' ' + d[0];
};
const today = () => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())); };
const dparse = s => { if(!s) return null; const p = s.split('-').map(Number); if(p.length!==3||!p[0]||!p[1]||!p[2]) return null; return new Date(Date.UTC(p[0],p[1]-1,p[2])); };
const daysBetween = (a,b) => a && b ? Math.round((b-a)/86400000) : null;

function statusOf(e){
  if (e.fechaEntrega) return 'Recibido en VZLA';
  if (e.fechaEnvio) return 'En tránsito a VZLA';
  if ((e.casillero||'Sin registrar') === 'Sin registrar') return 'Sin casillero asignado';
  if (e.fechaCasillero) return 'En casillero (listo)';
  const d = daysBetween(dparse(e.fechaPedido), today());
  if (d !== null && d > 45) return 'Retrasado (+45 días)';
  return 'En tránsito al casillero';
}
function diasCasillero(e){
  const p = dparse(e.fechaPedido); if (!p) return null;
  const c = dparse(e.fechaCasillero);
  return c ? daysBetween(p,c) : daysBetween(p,today());
}
function diasEsperando(e){
  if ((e.casillero||'Sin registrar') === 'Sin registrar') return null;
  const c = dparse(e.fechaCasillero);
  const fin = dparse(e.fechaEntrega);
  return daysBetween(c, fin || today());
}
function diasTotal(e){
  const p = dparse(e.fechaPedido), k = dparse(e.fechaEntrega);
  return (p && k) ? daysBetween(p,k) : null;
}

/* Días con etiquetas que se entienden:
   - tarjeta: un solo dato según en qué punto está el envío
   - hoja: tres fases del recorrido (al casillero, en casillero, en tránsito) */
function diasTarjeta(e){
  const p = dparse(e.fechaPedido), c = dparse(e.fechaCasillero), v = dparse(e.fechaEnvio), k = dparse(e.fechaEntrega);
  const hoy = today();
  if (!p) return { n: null, label: '', tip: 'Sin fecha de pedido' };
  if (k) return { n: daysBetween(p,k), label: 'hasta recibido', tip: 'Total: días desde el pedido hasta recibido en VZLA' };
  if (v) return { n: daysBetween(v,hoy), label: 'en tránsito', tip: 'Días desde que salió hacia VZLA (aún no llega)' };
  if (c) return { n: daysBetween(c,hoy), label: 'en casillero', tip: 'Días desde que llegó al casillero (aún no sale hacia VZLA)' };
  return { n: daysBetween(p,hoy), label: 'desde el pedido', tip: 'Días desde que hiciste el pedido (aún no llega al casillero)' };
}
function fasesDias(e){
  const p = dparse(e.fechaPedido), c = dparse(e.fechaCasillero), v = dparse(e.fechaEnvio), k = dparse(e.fechaEntrega);
  const hoy = today();
  const yaSalio = !!(v || k); // si ya salió/recibió sin fecha de casillero, no está "esperando"
  const cas = p ? (c ? daysBetween(p,c) : (yaSalio ? null : daysBetween(p,hoy))) : null;
  const casLbl = (c || yaSalio) ? 'Días al casillero' : 'Esperando al casillero';
  const esp = c ? (v ? daysBetween(c,v) : (k ? daysBetween(c,k) : daysBetween(c,hoy))) : null;
  const tot = v ? (k ? daysBetween(v,k) : daysBetween(v,hoy)) : null;
  return {
    cas, casLbl,
    esp, espLbl: 'Días en casillero',
    tot, totLbl: 'Días en tránsito',
    casTip: c ? 'Días desde el pedido hasta que llegó al casillero'
              : 'Días desde el pedido esperando que llegue al casillero',
    espTip: 'Días que estuvo o lleva en el casillero (desde que llegó hasta que salió hacia VZLA)',
    totTip: 'Días que estuvo o lleva en tránsito desde que salió hacia VZLA'
  };
}
function valorEnvio(e){ return (e.productos||[]).reduce((a,p) => a + num(p.valor) * (num(p.cant)||1), 0); }
function costoBs(e){
  const t = num(e.tasaBcv), u = num(e.costoUsd);
  return (t > 0 && u > 0) ? u * t : null;
}
function costoUsdt(e){
  const b = costoBs(e), t = num(e.tasaUsdt);
  return (b !== null && t > 0) ? b / t : null;
}
function casilleroPartes(valor){
  const s = String(valor || '');
  const i = s.indexOf(' (');
  if (i < 0) return { nombre: s, detalle: '' };
  return { nombre: s.slice(0, i), detalle: s.slice(i + 1) };
}

function casilleroHtml(valor){
  const p = casilleroPartes(valor || 'Sin registrar');
  return p.detalle
    ? `<b class="cas-n">${esc(p.nombre)}</b><span class="cas-d">${esc(p.detalle)}</span>`
    : esc(p.nombre);
}

function casilleroNombres(){
  const deDir = (state.direcciones || [])
    .filter(d => d && d.nombre)
    .map(d => d.subtitulo ? d.nombre + ' (' + d.subtitulo + ')' : d.nombre);
  return deDir.length ? deDir : CASILLEROS;
}

function valoresCasillero(){
  const usados = state.envios.map(e => e.casillero || 'Sin registrar');
  return [...new Set(usados.concat(casilleroNombres()))].sort((a,b) => a.localeCompare(b));
}

function casilleroOpciones(actual){
  const lista = casilleroNombres().slice();
  if (actual && !lista.includes(actual)) lista.unshift(actual);
  if (!lista.includes('Sin registrar')) lista.unshift('Sin registrar');
  return lista;
}

function envioById(id){ return state.envios.find(e => e.id === id) || null; }
function newId(){
  try { return crypto.randomUUID(); }
  catch (e) { return 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
}
function nextEnvioCode(){
  let max = 0;
  for (const e of state.envios){
    const m = /^ENV-(\d+)$/.exec(e.code || e.id || '');
    if (m) max = Math.max(max, Number(m[1]));
  }
  return 'ENV-' + String(max + 1).padStart(3, '0');
}
function nextProdId(){ return newId(); }
let toastTimer = null;
function toast(msg){
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

/* ---------------- deshacer: 5 segundos para acciones importantes ---------------- */
let undoSnapshot = null;
let undoTimer = null;
function ofrecerDeshacer(mensaje, snapshot){
  undoSnapshot = snapshot;
  const bar = document.getElementById('undoBar');
  const txt = document.getElementById('undoText');
  if (!bar || !txt) return;
  txt.textContent = mensaje;
  bar.classList.add('on');
  document.body.classList.add('undo-on');
  clearTimeout(undoTimer);
  undoTimer = setTimeout(ocultarDeshacer, 5000);
}
function ocultarDeshacer(){
  clearTimeout(undoTimer);
  undoSnapshot = null;
  const bar = document.getElementById('undoBar');
  if (bar) bar.classList.remove('on');
  document.body.classList.remove('undo-on');
}
function deshacerUltimo(){
  if (!undoSnapshot) return;
  const snap = undoSnapshot;
  ocultarDeshacer();
  try {
    state = normalize(JSON.parse(snap));
    checked.clear(); modoSel = false;
    save(); render();
    if (sheetId){ if (envioById(sheetId)) refreshSheet(); else closeSheet(); }
    toast('Deshecho');
  } catch (e) { toast('No se pudo deshacer'); }
}
(() => { const b = document.getElementById('undoBtn'); if (b) b.addEventListener('click', deshacerUltimo); })();

/* ---------------- theme ---------------- */
const THEME_KEY = 'prealertapp.theme';
const ICON_SUN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const ICON_MOON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
function currentTheme(){ try { return localStorage.getItem(THEME_KEY) || 'dark'; } catch(e) { return 'dark'; } }
function applyTheme(t){
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem(THEME_KEY, t); } catch(e) {}
  const b = $('#themeBtn');
  if (b){ b.innerHTML = t === 'dark' ? ICON_SUN : ICON_MOON; b.title = t === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'; }
  document.querySelectorAll('[data-theme-set]').forEach(x => x.classList.toggle('dark', x.dataset.themeSet === t));
}
function toggleTheme(){ applyTheme(currentTheme() === 'dark' ? 'light' : 'dark'); }

/* ---------------- imágenes ---------------- */
const IMG_MAX = 260;   // lado mayor al guardar; mantiene la proporción original
function shrinkImage(file){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        try {
          const w = img.width || img.naturalWidth;
          const h = img.height || img.naturalHeight;
          const scale = Math.min(1, IMG_MAX / Math.max(w, h));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(w * scale));
          canvas.height = Math.max(1, Math.round(h * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.75));
        } catch (err) { reject(err); }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
function productAt(key){
  const parts = String(key).split(':');
  const e = envioById(parts[0]);
  if (!e || !e.productos) return null;
  const p = e.productos[Number(parts[1])];
  return p ? { e, p } : null;
}
function leerComoDataUrl(file){
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(new Error('no se pudo leer el archivo'));
    r.onload = () => resolve(r.result);
    r.readAsDataURL(file);
  });
}

async function setImage(key, file){
  const hit = productAt(key);
  if (!hit){ toast('No encontré ese producto'); return; }
  try {
    hit.p.imagen = await shrinkImage(file);
  } catch (err) {
    // Si el WebView del teléfono no puede decodificarla (por ejemplo HEIC),
    // se guarda tal cual mientras no sea desmedida.
    if (file.size <= 3 * 1024 * 1024) {
      try { hit.p.imagen = await leerComoDataUrl(file); }
      catch (e2) { toast('No se pudo leer la imagen'); return; }
    } else {
      toast('Imagen no compatible o demasiado grande (' + Math.round(file.size / 1024) + ' KB)');
      return;
    }
  }
  pasteTarget = null; armImage();
  save();
  renderRows();
  refreshSheet();
  toast('Imagen puesta · ' + (hit.p.nombre ? hit.p.nombre.slice(0, 28) : 'producto'));
}

// Cualquier error no previsto se ve en pantalla en vez de morir en la consola.
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('error', ev => {
  try { toast('Error: ' + String(ev.message || '').slice(0, 90)); } catch (e) {}
});
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('unhandledrejection', ev => {
  try {
    const r = ev.reason;
    toast('Error: ' + String((r && r.message) || r || '').slice(0, 90));
  } catch (e) {}
});
document.addEventListener('paste', async ev => {
  const items = ev.clipboardData && ev.clipboardData.items;
  if (!items) return;
  let file = null;
  for (const it of items) if (it.type && it.type.indexOf('image/') === 0) { file = it.getAsFile(); break; }
  if (!file) return;
  ev.preventDefault();
  if (!pasteTarget){ toast('Haz clic en el recuadro de un producto y pega ahí'); return; }
  await setImage(pasteTarget, file);
});

/* ---------------- filtering ---------------- */
function tabMatch(e, id){
  const st = statusOf(e);
  switch(id){
    case 'casillero': return st === 'En casillero (listo)';
    case 'transito': return st === 'En tránsito al casillero' || st === 'En tránsito a VZLA';
    case 'entregado': return st === 'Recibido en VZLA';
    case 'retrasado': return st === 'Retrasado (+45 días)';
    case 'sincas': return st === 'Sin casillero asignado';
    case 'prealerta': return !!e.prealertado;
    // sin tracking no se puede prealertar: esos no cuentan como pendientes
    case 'sinprealerta': return !!e.tracking && !e.prealertado;
    default: return true;
  }
}
function visible(){
  const q = query.trim().toLowerCase();
  let list = state.envios.filter(e => {
    if (view === 'archivados') { if (!e.archivado) return false; }
    else if (e.archivado) return false;
    if (!tabMatch(e, tab)) return false;
    if (fCasillero && (e.casillero||'Sin registrar') !== fCasillero) return false;
    if (fTienda && (e.tienda||'Sin registrar') !== fTienda) return false;
    if (!q) return true;
    return [e.id,e.tracking,e.casillero,e.tienda,e.notas]
      .concat((e.productos||[]).map(p => p.nombre)).join(' ').toLowerCase().includes(q);
  });
  const cmp = {
    reciente: (a,b) => (b.fechaPedido||'').localeCompare(a.fechaPedido||''),
    antiguo:  (a,b) => (a.fechaPedido||'').localeCompare(b.fechaPedido||''),
    valor:    (a,b) => valorEnvio(b) - valorEnvio(a),
    espera:   (a,b) => (diasEsperando(b) ?? -1) - (diasEsperando(a) ?? -1)
  }[orden];
  return list.sort(cmp);
}

/* ---------------- render ---------------- */
function renderTabs(){
  $('#tabs').innerHTML = TABS.map(t => {
    const universo = state.envios.filter(e => view === 'archivados' ? e.archivado : !e.archivado);
    const n = t.id === 'all' ? universo.length : universo.filter(e => tabMatch(e,t.id)).length;
    return `<button class="tab ${tab===t.id?'on':''}" data-tab="${t.id}">
      ${t.label}<span class="badge${t.id==='all'?'':' '+t.tone}">${n}</span></button>`;
  }).join('');
}
function headFilter(id, options, active, title){
  return `<div class="fbtn ${active?'on':''}" title="${esc(title)}">${FUNNEL_ICON}${CHEV_ICON}
    <select id="${id}">${options}</select></div>`;
}
function renderHeadRow(list){
  const items = list || visible();
  const casOpts = ['<option value="">Todos los casilleros</option>']
    .concat(valoresCasillero().map(c => `<option value="${esc(c)}" ${fCasillero===c?'selected':''}>${esc(c)}</option>`)).join('');
  const tieOpts = ['<option value="">Todos los marketplaces</option>']
    .concat(valoresMarketplace().map(c => `<option value="${esc(c)}" ${fTienda===c?'selected':''}>${esc(c)}</option>`)).join('');
  const ordOpts = ORDENES.map(o => `<option value="${o.v}" ${orden===o.v?'selected':''}>${o.l}</option>`).join('');
  const allChk = items.length > 0 && items.every(e => checked.has(e.id));
  $('#listHead').innerHTML = `
    <div><input type="checkbox" id="chkAll" ${allChk?'checked':''}></div>
    <div class="th"><span class="th-lbl">Envío / Fecha</span>${headFilter('fOrden', ordOpts, orden!=='reciente', 'Ordenar')}</div>
    <div class="th"><span class="th-lbl">Tracking</span></div>
    <div class="th"><span class="th-lbl ${fCasillero?'act':''}" title="${esc(fCasillero||'Casillero')}">${esc(fCasillero || 'Casillero')}</span>${headFilter('fCasillero', casOpts, !!fCasillero, 'Filtrar por casillero')}</div>
    <div class="th"><span class="th-lbl ${fTienda?'act':''}" title="${esc(fTienda||'Marketplace')}">${esc(fTienda || 'Marketplace')}</span>${headFilter('fTienda', tieOpts, !!fTienda, 'Filtrar por tienda')}</div>
    <div class="th"><span class="th-lbl">Estado</span></div>
    <div class="th"><span class="th-lbl">Paquete</span></div>
    <div class="th"><span class="th-lbl">Días</span></div>`;
}
function renderHead(){
  const titulos = { envios:'Envíos', archivados:'Archivados', resumen:'Resumen', casilleros:'Casilleros', marketplaces:'Marketplaces', ajustes:'Ajustes' };
  $('#pageTitle').textContent = titulos[view] || 'Envíos';
  $('#exportBtn').style.display = (view === 'envios' || view === 'archivados') ? '' : 'none';
  const sm = $('#searchMini');
  if (sm) sm.style.display = (view === 'envios' || view === 'archivados') ? '' : 'none';
  const nb = $('#newBtn'), lbl = $('#newBtnLbl');
  if (nb && lbl){
    if (view === 'envios'){ nb.style.display = ''; lbl.textContent = 'Nuevo envío'; }
    else if (view === 'casilleros'){ nb.style.display = ''; lbl.textContent = 'Nuevo casillero'; }
    else if (view === 'marketplaces'){ nb.style.display = ''; lbl.textContent = 'Nuevo marketplace'; }
    else nb.style.display = 'none';
  }
}

const TYPE_ICON = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8v8a2 2 0 0 1-1 1.73l-7 4a2 2 0 0 1-2 0l-7-4A2 2 0 0 1 3 16V8a2 2 0 0 1 1-1.73l7-4a2 2 0 0 1 2 0l7 4A2 2 0 0 1 21 8z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>';
const FUNNEL_ICON = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M3 6h13M8 12h11M13 18h6"/></svg>';
const CHEV_ICON = '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>';
const ORDENES = [
  { v:'reciente', l:'Más recientes' },
  { v:'antiguo',  l:'Más antiguos' },
  { v:'valor',    l:'Mayor valor' },
  { v:'espera',   l:'Más días esperando' }
];
const CHECK_ICON = '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 13 4 4L19 7"/></svg>';
const X_ICON = '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';

function preBadge(e){
  return `<button class="pre ${e.prealertado?'on':'off'}" data-pre="${esc(e.id)}" title="${e.prealertado?'Quitar prealerta':'Marcar como prealertado'}">
    ${e.prealertado ? CHECK_ICON + 'Prealertado' : X_ICON + 'Sin prealerta'}</button>`;
}

function hoyLocal(){
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + m + '-' + dia;
}

function accionRapida(e){
  if (!e.fechaPedido) return '';
  if (!e.fechaCasillero)
    return `<button class="qa" data-quick="casillero" data-id="${esc(e.id)}" title="Marcar hoy como llegada al casillero">Marcar llegada</button>`;
  // Solo tiene sentido cuando el paquete ya salió hacia VZLA.
  if (statusOf(e) === 'En tránsito a VZLA')
    return `<button class="qa" data-quick="entrega" data-id="${esc(e.id)}" title="Marcar hoy como recibido en VZLA">Marcar recibido</button>`;
  return '';
}

function marcarHoy(id, campo){
  const e = envioById(id); if (!e) return;
  const snap = JSON.stringify(state);
  e[campo] = hoyLocal();
  save(); render();
  ofrecerDeshacer(campo === 'fechaCasillero' ? 'Marcado: llegó al casillero' : 'Marcado: recibido en VZLA', snap);
}

const RECIBIDOS = ['En casillero (listo)', 'En tránsito a VZLA', 'Recibido en VZLA'];
function recibido(e){ return RECIBIDOS.includes(statusOf(e)); }
function thumbsHtml(e){
  const imgs = (e.productos || []).filter(p => p.imagen).slice(0, 9);
  return imgs.map(p => `<img src="${p.imagen}" alt="" loading="lazy" decoding="async">`).join('');
}

function ordHtml(e){
  const pre = e.tracking && !recibido(e) ? preBadge(e) : '';
  return `<div class="ord-top">
      <b>${esc(e.code || e.id)}</b>
      <div class="ord-badges">
        ${!e.tracking ? '<span class="trk none">sin tracking</span>' : pre}
      </div>
    </div>
    <span>${fmtDate(e.fechaPedido)}</span>
    ${pre}`;
}

function rowHtml(e){
  const st = statusOf(e);
  const tone = STATUS[st] || 'gray';
  const prods = (e.productos||[]).length;
  const dCard = diasTarjeta(e);
  const isOpen = expanded.has(e.id);
  const isChk = checked.has(e.id);
  const diasB = dCard.n !== null ? (dCard.n + ' d') : '—';

  return `<div class="row-card tone-${tone} ${isOpen?'open':''}" data-id="${esc(e.id)}">
    <div class="row-main">
      <div class="c-chk"><input type="checkbox" data-chk="${esc(e.id)}" ${isChk?'checked':''}></div>
      <div class="ord">${ordHtml(e)}</div>
      <div class="c-trk">${e.tracking
        ? `<span class="trk" title="${esc(e.tracking)}">${esc(e.tracking)}</span>`
        : `<span class="trk none">sin tracking</span>`}${e.tipo && e.tipo !== 'Sin definir'
        ? `<span class="tipo">${TIPO_ICONS[e.tipo] || ''}${esc(e.tipo)}</span>` : ''}</div>
      <div class="cell c-cas${e.casillero?"":" cell-empty"}" title="${esc(e.casillero||'Sin registrar')}">${casilleroHtml(e.casillero)}</div>
      <div class="cell c-tie${e.tienda?"":" cell-empty"}" title="${esc(e.tienda||'Sin registrar')}">${esc(e.tienda || 'Sin registrar')}</div>
      <div class="c-est"><span class="pill ${tone}" data-cell="estado">${esc(st)}</span>${accionRapida(e)}</div>
      <div class="pkg c-paq"><b data-cell="prods">${prods} producto${prods===1?'':'s'}</b><span data-cell="valor">${fmtUsd(valorEnvio(e))}</span></div>
      <div class="dias c-dia" title="${esc(dCard.tip)}"><b data-cell="dias">${diasB}</b><span data-cell="diasLbl">${esc(dCard.label)}</span></div>
      <div class="c-imgs">${thumbsHtml(e)}</div>
    </div>
  </div>`;
}

/* ---------------- volumen por medidas (alto × largo × ancho) ---------------- */
const FT3_A_M3 = 0.028316846592;
const M3_A_FT3 = 1 / FT3_A_M3;
const VOL_KEY = 'prealertapp.volDim';
function volCacheGet(id){
  try {
    const all = JSON.parse(localStorage.getItem(VOL_KEY) || '{}');
    return (all && all[id]) || null;
  } catch (e) { return null; }
}
function volCacheSet(id, val){
  try {
    const all = JSON.parse(localStorage.getItem(VOL_KEY) || '{}');
    if (val) all[id] = val; else delete all[id];
    localStorage.setItem(VOL_KEY, JSON.stringify(all));
  } catch (e) {}
}
function volLabel(e){
  const v = num(e.volumen);
  if (!(v > 0)) return { txt: 'Colocar medidas', has: false };
  const c = volCacheGet(e.id);
  const ft = c && c.mostrar === 'ft3';
  const val = ft ? v * M3_A_FT3 : v;
  const txt = val.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return { txt: txt + ' ' + (ft ? 'ft³' : 'm³'), has: true };
}
function cerrarVolModal(){
  const ov = document.querySelector('.vol-overlay');
  if (ov) ov.remove();
  marcarAtrasNativo();
}
function abrirVolModal(id){
  const e = envioById(id);
  if (!e) return;
  cerrarVolModal();
  const c = volCacheGet(id) || {};
  const ov = document.createElement('div');
  ov.className = 'overlay vol-overlay';
  ov.innerHTML = `<div class="modal vol-modal" role="dialog" aria-modal="true" aria-label="Volumen">
    <h3>Volumen</h3>
    <p>Escribe alto, largo y ancho. El resultado queda en el envío.</p>
    <div class="fields vol-dims">
      <div class="field"><label>Alto</label>
        <input type="number" step="0.01" min="0" inputmode="decimal" id="volAlto" value="${c.a ?? ''}" placeholder="0.00"></div>
      <div class="field"><label>Largo</label>
        <input type="number" step="0.01" min="0" inputmode="decimal" id="volLargo" value="${c.l ?? ''}" placeholder="0.00"></div>
      <div class="field"><label>Ancho</label>
        <input type="number" step="0.01" min="0" inputmode="decimal" id="volAncho" value="${c.w ?? ''}" placeholder="0.00"></div>
    </div>
    <div class="fields">
      <div class="field"><label>Medidas en</label>
        <select id="volUnidad">
          <option value="m"${(c.u || 'm') === 'm' ? ' selected' : ''}>Metros (m)</option>
          <option value="ft"${c.u === 'ft' ? ' selected' : ''}>Pies (ft)</option>
          <option value="in"${c.u === 'in' ? ' selected' : ''}>Pulgadas (in)</option>
          <option value="cm"${c.u === 'cm' ? ' selected' : ''}>Centímetros (cm)</option>
        </select></div>
      <div class="field"><label>Mostrar en</label>
        <select id="volMostrar">
          <option value="m3"${(c.mostrar || 'm3') === 'm3' ? ' selected' : ''}>m³</option>
          <option value="ft3"${c.mostrar === 'ft3' ? ' selected' : ''}>ft³</option>
        </select></div>
    </div>
    <div class="vol-res" id="volRes"></div>
    <div class="modal-actions">
      ${num(e.volumen) > 0 ? '<button type="button" class="btn sm danger" id="volQuitar">Quitar volumen</button>' : ''}
      <span class="vol-spacer"></span>
      <button type="button" class="btn" id="volCancel">Cancelar</button>
      <button type="button" class="btn dark" id="volAplicar">Usar volumen</button>
    </div>
  </div>`;
  document.body.appendChild(ov);
  const q = s => ov.querySelector(s);
  const fmt = n => num(n).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const calc = () => {
    const a = num(q('#volAlto').value), l = num(q('#volLargo').value), w = num(q('#volAncho').value);
    const u = q('#volUnidad').value;
    const factor = { m: 1, ft: 0.3048, in: 0.0254, cm: 0.01 }[u] || 1;
    const m3 = a * l * w * factor * factor * factor;
    const ok = a > 0 && l > 0 && w > 0;
    const res = q('#volRes');
    res.textContent = ok
      ? `Resultado: ${fmt(m3)} m³ · ${fmt(m3 * M3_A_FT3)} ft³`
      : (num(e.volumen) > 0 ? 'Guardado: ' + volLabel(e).txt : 'Completa las tres medidas');
    return { ok, m3, a, l, w, u };
  };
  ov.addEventListener('input', calc);
  ov.addEventListener('change', calc);
  ov.addEventListener('click', ev => {
    if (ev.target === ov || ev.target.closest('#volCancel')){ cerrarVolModal(); return; }
    if (ev.target.closest('#volQuitar')){
      const snap = JSON.stringify(state);
      e.volumen = null; volCacheSet(id, null);
      save(); cerrarVolModal(); refreshSheet(); refreshRow(e.id);
      ofrecerDeshacer('Volumen quitado', snap);
      return;
    }
    if (ev.target.closest('#volAplicar')){
      const r = calc();
      if (!r.ok){ toast('Completa alto, largo y ancho'); return; }
      const snap = JSON.stringify(state);
      e.volumen = Math.round(r.m3 * 1e6) / 1e6;
      volCacheSet(id, { a: r.a, l: r.l, w: r.w, u: r.u, mostrar: q('#volMostrar').value });
      save(); cerrarVolModal(); refreshSheet(); refreshRow(e.id);
      ofrecerDeshacer('Volumen guardado: ' + volLabel(e).txt, snap);
    }
  });
  calc();
  marcarAtrasNativo();
  setTimeout(() => { const i = q('#volAlto'); if (i) i.focus(); }, 30);
}

function panelHtml(e){
  const fd = fasesDias(e);
  const cBs = costoBs(e), cU = costoUsdt(e);
  const kg = num(e.peso);
  const vol = num(e.volumen);
  const usaVol = !(kg > 0) && vol > 0;
  const porUnidad = usaVol ? vol : kg;
  const st = statusOf(e), tone = STATUS[st] || 'gray';
  const vlab = volLabel(e);
  const prods = e.productos || [];
  const total = valorEnvio(e);
  const HITOS = [
    ['fechaPedido', 'Pedido'],
    ['fechaCasillero', 'Llegó al casillero'],
    ['fechaEnvio', 'Enviado a VZLA'],
    ['fechaEntrega', 'Recibido en VZLA']
  ];

  return `<div class="panel-inner" data-panel="${esc(e.id)}">
    <div class="pblk">
      <h4>Paquete <span class="pill ${tone} p-pill" data-pill-paquete>${esc(st)}</span></h4>
      <div class="fields">
        <div class="field f-wide"><label>Tracking</label>
          <input class="mono" data-f="tracking" value="${esc(e.tracking||'')}" placeholder="Número de guía del courier" spellcheck="false" autocomplete="off"></div>
        <div class="field"><label>Casillero</label>
          <select data-f="casillero">${casilleroOpciones(e.casillero).map(c => `<option ${c===e.casillero?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
        <div class="field"><label>Marketplace</label>
          <select data-f="tienda">${marketplaceOpciones(e.tienda).map(c => `<option ${c===e.tienda?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
        <div class="field"><label>Tipo de envío</label>
          <select data-f="tipo">${TIPOS.map(c => `<option ${c===(e.tipo||'Sin definir')?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
        <div class="field"><label>Peso (kg)</label>
          <input type="number" step="0.01" min="0" data-f="peso" value="${e.peso ?? ''}" placeholder="0.00"></div>
        <div class="field"><label>Volumen</label>
          <button type="button" class="vol-btn${vlab.has ? ' has' : ''}" data-vol="${esc(e.id)}" title="Alto × largo × ancho">
            <span>${esc(vlab.txt)}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
          </button></div>
      </div>
    </div>

    <div class="pblk">
      <h4>Recorrido</h4>
      <div class="recorrido">
        ${HITOS.map(([f, etiqueta]) => `
          <div class="hito ${e[f] ? 'hecho' : ''}" data-hito="${f}">
            <div class="hline"><i></i></div>
            <div class="hlbl">${etiqueta}</div>
            <div class="hdate">
              <input type="date" data-f="${f}" value="${esc(e[f] || '')}">
              <button type="button" class="hbtn" data-hoy="${f}" title="Poner la fecha de hoy">Hoy</button>
            </div>
          </div>`).join('')}
      </div>
    </div>

    <div class="pblk">
      <h4>Costos</h4>
      <div class="fields">
        <div class="field"><label>Costo de envío ($ BCV)</label>
          <input type="number" step="0.01" min="0" data-f="costoUsd" value="${e.costoUsd ?? ''}" placeholder="0.00"></div>
        <div class="field"><label>Fecha de la tasa</label>
          <input type="date" data-f="fechaTasa" value="${esc(e.fechaTasa || e.fechaCasillero || '')}"></div>
        <div class="field"><label>Tasa BCV</label>
          <input type="number" step="0.01" min="0" data-f="tasaBcv" value="${e.tasaBcv == null ? '' : num(e.tasaBcv).toFixed(2)}" placeholder="0.00"></div>
        <div class="field"><label>Tasa USDT</label>
          <input type="number" step="0.01" min="0" data-f="tasaUsdt" value="${e.tasaUsdt == null ? '' : num(e.tasaUsdt).toFixed(2)}" placeholder="0.00"></div>
        <div class="field"><label>&nbsp;</label>
          <button class="btn sm" data-act="traertas" data-id="${esc(e.id)}">Traer tasas del día</button></div>
      </div>
    </div>

    <div class="stats">
      <div class="stat" title="${esc(fd.casTip)}"><b data-s="dCas">${fd.cas ?? '—'}</b><small data-s="dCasLbl">${esc(fd.casLbl)}</small></div>
      <div class="stat" title="${esc(fd.espTip)}"><b data-s="dEsp">${fd.esp ?? '—'}</b><small data-s="dEspLbl">${esc(fd.espLbl)}</small></div>
      <div class="stat" title="${esc(fd.totTip)}"><b data-s="dTot">${fd.tot ?? '—'}</b><small data-s="dTotLbl">${esc(fd.totLbl)}</small></div>
      <div class="stat money"><b data-s="cBs">${cBs!==null?fmtBs(cBs):'—'}</b><small>Costo en bolívares</small></div>
      <div class="stat money"><b data-s="cUsdt">${cU!==null?fmtUsd(cU):'—'}</b><small>Costo en USDT</small></div>
      <div class="stat money" data-s="kgCell" title="${usaVol
        ? 'Costo del envío en USDT dividido entre el volumen (m³)'
        : 'Costo del envío en USDT dividido entre el peso (kg)'}"><b data-s="kgUsdt">${(porUnidad>0&&cU!==null)?fmtUsd(cU/porUnidad):'—'}</b><small data-s="kgLbl">Costo por ${usaVol ? 'm³' : 'kg'} (USDT)</small></div>
    </div>

    <div class="sec">
      <div class="sec-h">
        <h4>${prods.length === 1 ? 'Producto' : 'Productos'}</h4>
        <button class="btn sm dark" data-act="add" data-id="${esc(e.id)}">+ Añadir</button>
      </div>
      <div class="ph"><span></span><span>Descripción</span><span>USDT</span><span></span></div>
      <div data-prods="${esc(e.id)}">
        ${prods.length ? prods.map((p,i) => {
          const key = e.id + ':' + i;
          return `
          <div class="prod" data-pi="${i}">
            <div class="pthumb ${pasteTarget===key?'armed':''}" data-img="${esc(key)}" tabindex="0" title="Clic aquí y pega con Ctrl+V">
              ${p.imagen ? `<img src="${p.imagen}" alt="" loading="lazy" decoding="async">` : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`}
            </div>
            <input data-pf="nombre" value="${esc(p.nombre||'')}" placeholder="Nombre del producto">
            <input class="num" data-pf="valor" type="number" step="0.01" min="0" value="${p.valor ?? ''}" placeholder="0.00">
            <button class="del" data-move="${esc(key)}" title="Mover a otro envío">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13"/><path d="m13 6 6 6-6 6"/></svg>
        </button>
        <button class="del" data-act="delprod" data-id="${esc(e.id)}" data-del="${i}" title="Quitar">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>`;
        }).join('') : `<div style="padding:14px 2px;color:var(--faint);font-size:13px">Sin productos cargados.</div>`}
      </div>
      <div class="ptotal"><span>Total en productos</span><b data-s="total">${fmtUsd(total)}</b></div>
    </div>

    <div class="sec">
      <div class="sec-h"><h4>Notas</h4></div>
      <div class="field">
        <textarea data-f="notas" placeholder="Tracking alterno, incidencias, número de guía del casillero…">${esc(e.notas||'')}</textarea>
      </div>
    </div>

    <div class="p-actions">
      ${(!e.tracking && !e.prealertado)
        ? `<button class="btn sm" data-pre="${esc(e.id)}" disabled title="Añade el tracking para poder prealertar">Marcar prealerta</button>`
        : `<button class="btn sm ${e.prealertado?'':'dark'}" data-pre="${esc(e.id)}">${e.prealertado ? 'Prealertado · quitar' : 'Marcar prealerta'}</button>`}
      <div style="flex:1"></div>
      <button class="btn sm" data-act="dup" data-id="${esc(e.id)}">Duplicar</button>
      <button class="btn sm danger" data-act="delenv" data-id="${esc(e.id)}">Eliminar envío</button>
    </div>
  </div>`;
}

function renderRows(){
  const list = visible();
  renderHeadRow(list);
  const host = $('#rows');
  const empty = $('#tableEmpty');
  if (!list.length){
    host.innerHTML = '';
    empty.innerHTML = `<div class="empty">
      <div class="ico"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></div>
      <h3>Sin resultados</h3><p>Prueba con otra pestaña, otro filtro o limpia la búsqueda.</p></div>`;
  } else {
    empty.innerHTML = '';
    const partes = new Array(list.length);
    for (let i = 0; i < list.length; i++){
      const e = list[i];
      const sig = rowCacheVer + '|' + (checked.has(e.id) ? 1 : 0) + '|' + (expanded.has(e.id) ? 1 : 0);
      let entry = rowCache.get(e.id);
      if (!entry || entry.sig !== sig){
        entry = { sig, html: rowHtml(e) };
        rowCache.set(e.id, entry);
      }
      partes[i] = entry.html;
    }
    host.innerHTML = partes.join('');
  }
  renderBulk();
}
function renderBulk(){
  const n = checked.size;
  document.body.classList.toggle('sel-mode', modoSel || n > 0);
  $('#bulk').classList.toggle('on', n > 0);
  $('#bulkCount').textContent = n;
  const w = $('#bulkWord');
  if (w) w.textContent = n === 1 ? 'envío' : 'envíos';
  const tot = $('#bulkTotals');
  if (tot){
    const sel = state.envios.filter(e => checked.has(e.id));
    const prods = sel.reduce((a,e) => a + (e.productos||[]).length, 0);
    const valor = sel.reduce((a,e) => a + valorEnvio(e), 0);
    const envio = sel.reduce((a,e) => a + (num(e.costoUsd) || 0), 0);
    tot.textContent = n
      ? prods + ' producto' + (prods === 1 ? '' : 's') + ' · productos ' + fmtUsd(valor) +
        ' · envío ' + fmtUsd(envio) + ' · total ' + fmtUsd(valor + envio)
      : '';
  }
  const all = visible();
  const allChk = $('#chkAll');
  if (allChk) allChk.checked = all.length > 0 && all.every(e => checked.has(e.id));
  marcarAtrasNativo();
}

const CAS_COLORS = {
  'Sin registrar':'#94A3B8',
  'Zoom':'#7C7CF0',
  'Wedenvíos':'#E0B45C',
  'LibertyExpress USA':'#8AB4F0',
  'LibertyExpress España':'#77D3A2',
  'One Way Cargo':'#F97316',
  'Otra':'#E8928D'
};
const CAS_PALETA = ['#7C7CF0','#77D3A2','#E0B45C','#8AB4F0','#E8928D','#B49BF0','#F97316','#14B8A6','#EC4899','#60A5FA'];
function colorCasillero(nombre, i){
  const n = String(nombre || '');
  if (CAS_COLORS[n]) return CAS_COLORS[n];
  const claves = Object.keys(CAS_COLORS).filter(k => k !== 'Sin registrar' && k !== 'Otra');
  const porNombre = claves.find(k => n.toLowerCase().includes(k.toLowerCase()));
  if (porNombre) return CAS_COLORS[porNombre];
  return CAS_PALETA[i % CAS_PALETA.length];
}
function donutHtml(items, total, cap){
  const R = 72, C = 2 * Math.PI * R, GAP = 2.4;
  if (!total) {
    return `<svg viewBox="0 0 200 200" class="donut">
      <circle cx="100" cy="100" r="${R}" fill="none" stroke="var(--line)" stroke-width="26"></circle>
      <text x="100" y="106" text-anchor="middle" class="donut-lbl">Sin datos</text></svg>`;
  }
  let acc = 0;
  const segs = items.filter(it => it.value > 0).map(it => {
    const sweep = (it.value / total) * C;
    const len = Math.max(0.6, sweep - GAP);
    const off = -acc;
    acc += sweep;
    return `<circle cx="100" cy="100" r="${R}" fill="none" stroke="${it.color}" stroke-width="26"
      stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}"
      stroke-dashoffset="${off.toFixed(2)}" transform="rotate(-90 100 100)"></circle>`;
  }).join('');
  return `<svg viewBox="0 0 200 200" class="donut">
    <circle cx="100" cy="100" r="${R}" fill="none" stroke="var(--line)" stroke-width="26"></circle>
    ${segs}
    <text x="100" y="95" text-anchor="middle" class="donut-lbl">${esc(cap || 'Total')}</text>
    <text x="100" y="122" text-anchor="middle" class="donut-num">${total}</text>
  </svg>`;
}

function bars(rows){  const max = Math.max(1, ...rows.map(r => r.value));
  return rows.map(r => `<div class="rline">
    <div class="lbl" title="${esc(r.label)}">${esc(r.label)}</div>
    <div class="bar"><i style="width:${Math.round(r.value/max*100)}%"></i></div>
    <b>${r.display || fmtUsd(r.value)}</b>
  </div>`).join('') || `<div style="color:var(--faint);font-size:13px">Sin datos.</div>`;
}
function renderResumen(){
  const total = state.envios.reduce((a,e) => a + valorEnvio(e), 0);
  const enCas = state.envios.filter(e => statusOf(e) === 'En casillero (listo)');
  const valCas = enCas.reduce((a,e) => a + valorEnvio(e), 0);
  const entr = state.envios.filter(e => statusOf(e) === 'Recibido en VZLA').length;
  const prods = state.envios.reduce((a,e) => a + (e.productos||[]).length, 0);
  const cUsd = state.envios.reduce((a,e) => a + (num(e.costoUsd) || 0), 0);
  const cUsdt = state.envios.reduce((a,e) => a + (costoUsdt(e) || 0), 0);
  const conCosto = state.envios.filter(e => num(e.costoUsd) > 0).length;

  $('#kpiGrid').innerHTML = `
    <div class="kpi"><small>Total comprado</small><b>${fmtUsd(total)}</b><i>${prods} productos</i></div>
    <div class="kpi"><small>En casillero</small><b>${fmtUsd(valCas)}</b><i>${enCas.length} envíos esperando</i></div>
    
    <div class="kpi"><small>Costo de envío ($ BCV)</small><b>${fmtUsd(cUsd)}</b><i>${conCosto} envíos con costo</i></div>
    <div class="kpi"><small>Costo de envío (USDT)</small><b>${fmtUsd(cUsdt)}</b><i>según la tasa de cada envío</i></div>`;

  const cas = {};
  for (const e of state.envios){
    const k = e.casillero || 'Sin registrar';
    cas[k] = cas[k] || { n:0, v:0 };
    cas[k].n++; cas[k].v += valorEnvio(e);
  }

  // dona: cantidad de envíos por casillero
  const donutItems = Object.entries(cas)
    .map(([k, v], i) => ({ label: k, value: v.n, color: colorCasillero(k, i) }))
    .sort((a, b) => b.value - a.value);
  const totalEnvios = donutItems.reduce((a, b) => a + b.value, 0);
  const dHost = $('#donutCasillero');
  if (dHost) dHost.innerHTML = donutHtml(donutItems, totalEnvios, 'Total');
  const lHost = $('#legendCasillero');
  if (lHost) lHost.innerHTML = donutItems.map(it =>
    `<div class="lg"><i style="background:${it.color}"></i><span>${esc(it.label)}</span><b>${it.value}</b></div>`).join('');

  $('#byCasillero').innerHTML = bars(Object.entries(cas).sort((a,b)=>b[1].v-a[1].v)
    .map(([k,v]) => ({ label: k + '  ·  ' + v.n + ' envíos', value: v.v })));

  $('#byEstado').innerHTML = bars(Object.entries(
    state.envios.reduce((acc,e) => { const s = statusOf(e); acc[s] = (acc[s]||0)+1; return acc; }, {})
  ).sort((a,b)=>b[1]-a[1]).map(([k,n]) => ({ label: k, value: n, display: String(n) })));

  const anios = {};
  for (const e of state.envios){
    const y = (e.fechaPedido||'').slice(0,4) || '—';
    anios[y] = (anios[y]||0) + valorEnvio(e);
  }
  $('#byAnio').innerHTML = bars(Object.entries(anios).sort().map(([k,v]) => ({ label: k, value: v })));
}

function renderAjustes(){
  const prods = state.envios.reduce((a,e) => a + (e.productos||[]).length, 0);
  const conImg = state.envios.reduce((a,e) => a + (e.productos||[]).filter(p => p.imagen).length, 0);
  const preal = state.envios.filter(e => e.prealertado).length;
  $('#ajCount').textContent = state.envios.length + ' envíos';
  $('#ajInfo').textContent = `${state.envios.length} envíos · ${prods} productos · ${conImg} con imagen · ${preal} prealertados. Guardado en este navegador.`;
  syncLoad();
}

function copyText(txt, msg){
  const ok = () => toast(msg || 'Copiado');
  const fallback = () => {
    try {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      ok();
    } catch (e) { toast('No se pudo copiar'); }
  };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(txt).then(ok).catch(fallback);
      return;
    }
  } catch (e) {}
  fallback();
}

function renderMarketplaces(){
  const lista = state.marketplaces || [];
  $('#mkGrid').innerHTML = lista.length ? lista.map(m => `
    <div class="dir-card" data-mk="${esc(m.id)}">
      <div class="dir-h">
        <div style="flex:1;min-width:0">
          <input class="dh dh-title" data-mknombre value="${esc(m.nombre || '')}" placeholder="Nombre de la tienda" spellcheck="false">
          <input class="dh dh-sub" data-mkpais value="${esc(m.pais || '')}" placeholder="País o zona" spellcheck="false">
        </div>
        <button class="btn sm danger" data-mkdel="${esc(m.id)}">Quitar</button>
      </div>
    </div>`).join('')
    : '<div class="dir-card"><div class="dir-body" style="padding:16px">Aún no hay tiendas. Pulsa “Nuevo marketplace”.</div></div>';
}

function nuevoMarketplace(){
  state.marketplaces = state.marketplaces || [];
  state.marketplaces.push({ id: newId(), nombre: '', pais: '' });
  save(); render();
}

function marketplaceOpciones(actual){
  const base = (state.marketplaces || []).filter(m => m && m.nombre)
    .map(m => m.pais ? m.nombre + ' (' + m.pais + ')' : m.nombre);
  const lista = base.length ? base : TIENDAS.slice();
  if (!lista.includes('Sin registrar')) lista.unshift('Sin registrar');
  if (actual && !lista.includes(actual)) lista.unshift(actual);
  return lista;
}

function valoresMarketplace(){
  const usados = state.envios.map(e => e.tienda || 'Sin registrar');
  return [...new Set(usados.concat(marketplaceOpciones('').filter(v => v !== 'Otra')))].sort((a,b) => a.localeCompare(b));
}

function renderCasilleros(){
  const dirs = state.direcciones || [];
  $('#dirGrid').innerHTML = dirs.map(d => `
    <div class="dir-card" data-dir="${esc(d.id)}">
      <div class="dir-h">
        <div style="flex:1;min-width:0">
          <input class="dh dh-title" data-dirname value="${esc(d.nombre || '')}" placeholder="Nombre del casillero" spellcheck="false">
          <input class="dh dh-sub" data-dirsub value="${esc(d.subtitulo || '')}" placeholder="País · ciudad" spellcheck="false">
        </div>
        <button class="btn sm" data-copyall="${esc(d.id)}">${CLIP_ICON} Copiar</button>
      </div>
      <div class="dir-body">
        ${(d.filas || []).map((f, i) => `
          <div class="dir-row" data-row="${i}">
            <input class="k" data-f="k" value="${esc(f.k || '')}" placeholder="Campo" spellcheck="false">
            <input class="v" data-f="v" value="${esc(f.v || '')}" placeholder="Valor" spellcheck="false">
            <button class="dir-copy" data-copyrow="${esc(d.id)}" data-i="${i}" title="Copiar valor">${CLIP_ICON}</button>
            <button class="dir-del" data-delrow="${esc(d.id)}" data-i="${i}" title="Quitar campo">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>`).join('')}
      </div>
      <div class="dir-foot">
        <button class="btn sm plain" data-addrow="${esc(d.id)}">+ Añadir línea</button>
        <div style="flex:1"></div>
        <span style="font-size:11.5px;color:var(--faint)">${(d.filas || []).length} campos</span>
        <button class="btn sm danger" data-delcard="${esc(d.id)}" title="Eliminar este casillero">Eliminar</button>
      </div>
    </div>`).join('');
}

async function traerTasas(id, forzar){
  const e = envioById(id); if (!e) return;
  const fecha = e.fechaTasa || e.fechaCasillero || e.fechaPedido;
  if (!fecha){ toast('Indica la fecha de la tasa'); return; }
  const snap = JSON.stringify(state);
  try {
    const t = await TAURI.invoke('tasas_del_dia', { fecha });
    let puestos = 0;
    if (t.bcv != null && (forzar || !e.tasaBcv)){ e.tasaBcv = t.bcv; puestos++; }
    if (t.usdt != null && (forzar || !e.tasaUsdt)){ e.tasaUsdt = t.usdt; puestos++; }
    if (!e.fechaTasa) e.fechaTasa = fecha;
    save(); render(); refreshSheet();
    if (puestos) ofrecerDeshacer('Tasas del ' + fmtDate(fecha) + ' guardadas', snap);
    else toast('Ya tenías tasas: no se tocaron');
  } catch (err) {
    toast('No se pudieron traer las tasas: ' + (err.message || err));
  }
}

function newCasillero(){
  state.direcciones = state.direcciones || [];
  const id = newId();
  state.direcciones.push({
    id, nombre:'Nuevo casillero', subtitulo:'',
    filas:[ { k:'Nombre', v:'' }, { k:'Dirección', v:'' }, { k:'Ciudad', v:'' }, { k:'Teléfono', v:'' } ]
  });
  save(); renderCasilleros();
  const el = document.querySelector(`[data-dir="${CSS.escape(id)}"] input.dh-title`);
  if (el){ el.focus(); el.select(); }
  toast('Casillero agregado');
}

function render(){
  document.body.classList.toggle('vista-envios', view === 'envios' || view === 'archivados');
  if (!(view === 'envios' || view === 'archivados')) document.body.classList.remove('buscar-abierto');
  if (sheetId && (view !== 'envios' && view !== 'archivados')) closeSheet();
  if (sheetId && !envioById(sheetId)) closeSheet();
  renderHead();
  document.querySelectorAll('.rail-item').forEach(b => b.classList.toggle('on', b.dataset.view === view));
  document.querySelectorAll('.view').forEach(v => v.classList.remove('on'));
  const contenedor = view === 'archivados' ? 'envios' : view;
  $('#view' + contenedor[0].toUpperCase() + contenedor.slice(1)).classList.add('on');
  if (view === 'envios' || view === 'archivados'){ renderTabs(); renderRows(); }
  else if (view === 'resumen') renderResumen();
  else if (view === 'casilleros') renderCasilleros();
  else if (view === 'marketplaces') renderMarketplaces();
  else renderAjustes();
  marcarAtrasNativo();
}

/* actualización fina: no re-renderiza para no perder el foco */
function refreshRow(id){
  const e = envioById(id); if (!e) return;
  updateSheetPill(e);
  const card = document.querySelector(`.row-card[data-id="${CSS.escape(id)}"]`);
  const panel = document.querySelector(`[data-panel="${CSS.escape(id)}"]`);
  const st = statusOf(e), tone = STATUS[st] || 'gray';

  if (card){
    const pill = card.querySelector('[data-cell="estado"]');
    if (pill){
      const cambio = pill.textContent !== st;
      pill.textContent = st;
      pill.className = 'pill ' + tone + (cambio ? ' bump' : '');
      if (cambio) setTimeout(() => pill.classList.remove('bump'), 260);
    }
    const tech = card.querySelector('.type');
    if (tech) tech.className = 'type ' + tone;

    // el tracking se edita en el panel: reflejarlo en la fila sin redibujar
    const trkEl = card.querySelector('.c-trk .trk');
    if (trkEl){
      const t = (e.tracking || '').trim();
      trkEl.textContent = t || 'sin tracking';
      trkEl.classList.toggle('none', !t);
      if (t) trkEl.setAttribute('title', t); else trkEl.removeAttribute('title');
    }
    // el código, la fecha y las insignias (sin tracking / prealerta) se rehacen
    const ordCell = card.querySelector('.ord');
    if (ordCell) ordCell.innerHTML = ordHtml(e);

    const pr = (e.productos||[]).length;
    const pEl = card.querySelector('[data-cell="prods"]'); if (pEl) pEl.textContent = pr + ' producto' + (pr===1?'':'s');
    const vEl = card.querySelector('[data-cell="valor"]'); if (vEl) vEl.textContent = fmtUsd(valorEnvio(e));
    const dCard = diasTarjeta(e);
    const dEl = card.querySelector('[data-cell="dias"]');
    if (dEl) dEl.textContent = dCard.n !== null ? (dCard.n+' d') : '—';
    const dLbl = card.querySelector('[data-cell="diasLbl"]');
    if (dLbl) dLbl.textContent = dCard.label;
    const dCell = card.querySelector('.c-dia');
    if (dCell) dCell.title = dCard.tip;
  }
  if (panel){
    const set = (k, v) => { const el = panel.querySelector(`[data-s="${k}"]`); if (el) el.textContent = v; };
    const fd = fasesDias(e);
    set('dCas', fd.cas ?? '—'); set('dCasLbl', fd.casLbl);
    set('dEsp', fd.esp ?? '—'); set('dEspLbl', fd.espLbl);
    set('dTot', fd.tot ?? '—'); set('dTotLbl', fd.totLbl);
    const cBs = costoBs(e), cU = costoUsdt(e), kg = num(e.peso), vol = num(e.volumen);
    const usaVol = !(kg > 0) && vol > 0;
    set('cBs', cBs !== null ? fmtBs(cBs) : '—');
    set('cUsdt', cU !== null ? fmtUsd(cU) : '—');
    set('kgUsdt', ((usaVol ? vol : kg) > 0 && cU!==null) ? fmtUsd(cU / (usaVol ? vol : kg)) : '—');
    set('kgLbl', usaVol ? 'Costo por m³ (USDT)' : 'Costo por kg (USDT)');
    const kgCell = panel.querySelector('[data-s="kgCell"]');
    if (kgCell) kgCell.title = usaVol
      ? 'Costo del envío en USDT dividido entre el volumen (m³)'
      : 'Costo del envío en USDT dividido entre el peso (kg)';
    set('total', fmtUsd(valorEnvio(e)));

    const pbtn = panel.querySelector('.p-actions [data-pre]');
    if (pbtn){
      const puede = !!e.tracking || !!e.prealertado;
      pbtn.disabled = !puede;
      pbtn.title = puede ? '' : 'Añade el tracking para poder prealertar';
      pbtn.className = 'btn sm' + (e.prealertado ? '' : (puede ? ' dark' : ''));
      pbtn.textContent = e.prealertado ? 'Prealertado · quitar' : 'Marcar prealerta';
    }
  }
}

/* ---------------- hoja del envío (panel aparte, como en Flutter) ---------------- */
function updateSheetPill(e){
  if (!e || !sheetId || e.id !== sheetId) return;
  const pill = document.getElementById('sheetPill');
  const st = statusOf(e), tone = STATUS[st] || 'gray';
  if (pill){ pill.textContent = st; pill.className = 'pill ' + tone; }
  document.querySelectorAll('[data-pill-paquete]').forEach(p => {
    p.textContent = st;
    p.className = 'pill ' + tone + ' p-pill';
  });
}

function openSheet(id){
  const e = envioById(id);
  if (!e) return;
  sheetId = id;
  expanded.clear(); expanded.add(id);
  pasteTarget = null;
  hidePrev();
  const body = document.getElementById('sheetBody');
  if (!body) return;
  body.innerHTML = panelHtml(e);
  const code = document.getElementById('sheetCode');
  if (code) code.textContent = e.code || id;
  updateSheetPill(e);
  const sh = document.getElementById('sheet');
  if (sh) sh.setAttribute('aria-hidden', 'false');
  document.body.classList.add('sheet-open');
  renderRows();
  body.scrollTop = 0;
}

function closeSheet(){
  if (!sheetId) return;
  sheetId = null;
  expanded.clear();
  pasteTarget = null;
  document.body.classList.remove('sheet-open');
  const sh = document.getElementById('sheet');
  if (sh) sh.setAttribute('aria-hidden', 'true');
  const body = document.getElementById('sheetBody');
  if (body) body.innerHTML = '';
  renderRows();
}

function refreshSheet(){
  if (!sheetId) return;
  const e = envioById(sheetId);
  if (!e){ closeSheet(); return; }
  const body = document.getElementById('sheetBody');
  if (body){
    const scroll = body.scrollTop;
    body.innerHTML = panelHtml(e);
    body.scrollTop = scroll;
  }
  const code = document.getElementById('sheetCode');
  if (code) code.textContent = e.code || sheetId;
  updateSheetPill(e);
}

/* Pinta el recorrido mirando solo si cada fecha está puesta. */
function paintRecorrido(){
  const host = document.getElementById('sheetBody');
  if (!host || !sheetId) return;
  const e = envioById(sheetId);
  if (!e) return;
  host.querySelectorAll('[data-hito]').forEach(h => {
    h.classList.toggle('hecho', !!e[h.dataset.hito]);
  });
}

function toggleOpen(id){
  hidePrev();
  if (sheetId === id) closeSheet();
  else openSheet(id);
}
function togglePrealerta(id){
  const e = envioById(id); if (!e) return;
  if (!e.tracking && !e.prealertado){ toast('Añade el tracking antes de prealertar'); return; }
  const snap = JSON.stringify(state);
  e.prealertado = !e.prealertado;
  e.prealertaFecha = e.prealertado ? new Date().toISOString().slice(0,10) : '';
  save(); renderTabs(); renderRows(); refreshSheet();
  ofrecerDeshacer(e.prealertado ? 'Envío marcado como prealertado' : 'Prealerta quitada', snap);
}

/* ---------------- events ---------------- */
$('#tabs').addEventListener('click', ev => {
  const b = ev.target.closest('[data-tab]'); if (!b) return;
  tab = b.dataset.tab; renderTabs(); renderRows();
});
$('#listHead').addEventListener('change', ev => {
  const t = ev.target;
  if (t.id === 'chkAll'){
    const all = visible();
    if (t.checked) all.forEach(e => checked.add(e.id));
    else all.forEach(e => checked.delete(e.id));
    renderRows(); return;
  }
  if (t.id === 'fCasillero'){ fCasillero = t.value; renderRows(); return; }
  if (t.id === 'fTienda'){ fTienda = t.value; renderRows(); return; }
  if (t.id === 'fOrden'){ orden = t.value; renderRows(); return; }
});
  let qTimer = null;
  $('#q').addEventListener('input', ev => {
    query = ev.target.value;
    clearTimeout(qTimer);
    // Al escribir se espera un instante para no redibujar en cada letra.
    if (!query){ renderRows(); return; }
    qTimer = setTimeout(renderRows, 110);
  });

/* un solo manejador: checkbox, fila completa o hoja del envío */
document.addEventListener('click', ev => {
  if (ev.target.closest('#sheetBg') || ev.target.closest('#sheetClose')){ closeSheet(); return; }
  if (ev.target.closest('#sheetSave')){
    // Guardar confirma el guardado sin cerrar; la X (o Escape) es la que cierra.
    flushSave().then(() => toast('Guardado'));
    return;
  }
  const volBtn = ev.target.closest('[data-vol]');
  if (volBtn){ abrirVolModal(volBtn.dataset.vol); return; }
  const hoyBtn = ev.target.closest('[data-hoy]');
  if (hoyBtn && sheetId){
    const e = envioById(sheetId);
    if (!e) return;
    const f = hoyBtn.dataset.hoy;
    const snap = JSON.stringify(state);
    e[f] = hoyLocal();
    if (f === 'fechaCasillero' && !e.fechaTasa) e.fechaTasa = e.fechaCasillero;
    if (!e.fechaPedido) e.fechaPedido = hoyLocal();
    save();
    refreshSheet();
    refreshRow(e.id);
    renderTabs();
    if ((f === 'fechaCasillero' || f === 'fechaTasa') && !e.tasaBcv && !e.tasaUsdt) traerTasas(e.id, false);
    ofrecerDeshacer('Fecha de hoy marcada', snap);
    return;
  }
  if (!ev.target.closest('[data-img]') && pasteTarget){ pasteTarget = null; armImage(); }
  const chk = ev.target.closest('[data-chk]');
  if (chk){
    const id = chk.dataset.chk;
    if (chk.checked) checked.add(id); else checked.delete(id);
    if (!checked.size) modoSel = false;
    renderRows();
    return;
  }
  if (ignorarClick){ ignorarClick = false; return; }
  const tt = ev.target.closest('[data-act="traertas"]');
  if (tt){ ev.stopPropagation(); traerTasas(tt.dataset.id, true); return; }
  const qk = ev.target.closest('[data-quick]');
  if (qk){ ev.stopPropagation(); marcarHoy(qk.dataset.id, qk.dataset.quick === 'casillero' ? 'fechaCasillero' : 'fechaEntrega'); return; }
  const mv = ev.target.closest('[data-move]');
  if (mv){ ev.stopPropagation(); moverProducto(mv.dataset.move); return; }
  if (ev.target.closest('[data-act]')) return;         // botones del panel (otro listener)
  const pre = ev.target.closest('[data-pre]');
  if (pre){ togglePrealerta(pre.dataset.pre); return; }
  const panel = ev.target.closest('[data-panel]');
  if (panel){
    const img = ev.target.closest('[data-img]');
    if (img){
      pasteTarget = img.dataset.img;
      armImage();
      // En táctil no hay Ctrl+V: se abre la galería directamente.
      if (img.blur) img.blur();
      if (isTouch()){ const p = document.getElementById('imgPicker'); if (p){ p.dataset.key = pasteTarget; p.click(); } }
    }
    return;                                            // clics dentro del panel no colapsan
  }
  const card = ev.target.closest('.row-card');
  if (card){
    if (modoSel){ ev.preventDefault(); toggleCheck(card.dataset.id); return; }
    toggleOpen(card.dataset.id);
  }
});

function armImage(){
  document.querySelectorAll('.pthumb').forEach(el => el.classList.toggle('armed', el.dataset.img === pasteTarget));
}

function isTouch(){
  // `hover: none` no es fiable en todos los WebView de Android: se combinan
  // varias señales para no quedarse sin selector en el teléfono.
  try {
    if (typeof navigator !== 'undefined') {
      if (navigator.maxTouchPoints > 0) return true;
      if (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '')) return true;
    }
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(hover: none)').matches;
    }
  } catch (e) {}
  return false;
}

// Galería del dispositivo: la única forma de poner una foto en Android.
// El input vive después de este script, así que se escucha en el documento:
// buscarlo al cargar devolvía null y el evento nunca se enganchaba.
document.addEventListener('change', async ev => {
  const picker = ev.target;
  if (!picker || picker.id !== 'imgPicker') return;
  const file = picker.files && picker.files[0];
  picker.value = '';
  const key = picker.dataset.key || pasteTarget;
  if (!file) return;
  if (!key) { toast('No sé a qué producto va la imagen'); return; }
  toast('Imagen elegida · ' + Math.round(file.size / 1024) + ' KB');
  await setImage(key, file);
});

/* vista previa de las imágenes del paquete al pasar el mouse */
let hpTimer = null, hpId = null;
function hidePrev(){
  clearTimeout(hpTimer);
  hpId = null;
  const el = $('#hoverPrev');
  if (el) el.classList.remove('on');
}
function showPrev(id, card){
  if (expanded.has(id)) return;            // 18: con la tarjeta abierta ya se ven las imágenes
  const e = envioById(id);
  if (!e) return;
  const imgs = (e.productos || []).filter(p => p.imagen);
  if (!imgs.length) return;
  const el = $('#hoverPrev');
  if (!el) return;
  const shown = imgs.slice(0, 12);
  const extra = imgs.length - shown.length;
  el.innerHTML = `<div class="hp-cap">${imgs.length} imagen${imgs.length===1?'':'es'}${extra>0?' · +'+extra+' más':''}</div>
    <div class="hp-grid">${shown.map(p => `<div class="hp-item"><img src="${p.imagen}" alt="" loading="lazy" decoding="async"></div>`).join('')}</div>`;
  el.classList.add('on');
  const r = card.getBoundingClientRect();
  const w = el.offsetWidth || 240, h = el.offsetHeight || 150;
  let left = r.left + 40;
  if (left + w > window.innerWidth - 12) left = Math.max(12, window.innerWidth - w - 12);
  // 19: se coloca debajo de la fila para no tapar sus datos
  let top = r.bottom + 10;
  if (top + h > window.innerHeight - 12) top = Math.max(12, r.top - h - 10);
  el.style.left = left + 'px';
  el.style.top = top + 'px';
}
$('#rows').addEventListener('mouseover', ev => {
  if (ev.target.closest('.row-panel')) { hidePrev(); return; }
  const card = ev.target.closest('.row-card');
  if (!card) { hidePrev(); return; }
  if (expanded.has(card.dataset.id)) { hidePrev(); return; }   // 18
  if (card.dataset.id === hpId) return;
  clearTimeout(hpTimer);
  hpId = card.dataset.id;
  hpTimer = setTimeout(() => showPrev(card.dataset.id, card), 170);
});
$('#rows').addEventListener('mouseleave', hidePrev);
$('.main').addEventListener('scroll', hidePrev);
$('.list-scroll').addEventListener('scroll', hidePrev);

/* acciones del panel (dentro de la hoja) */
document.addEventListener('click', ev => {
  const act = ev.target.closest('[data-act]');
  if (!act) return;
  const kind = act.dataset.act;
  const id = act.dataset.id;
  const e = envioById(id);
  if (kind === 'add' && e){
    e.productos.push({ id: nextProdId(), nombre:'', valor:null, cant:1 });
    save(); renderRows(); refreshSheet();
    const inputs = document.querySelectorAll(`[data-prods="${CSS.escape(id)}"] input[data-pf="nombre"]`);
    if (inputs.length) inputs[inputs.length-1].focus();
  } else if (kind === 'delprod' && e){
    const snap = JSON.stringify(state);
    e.productos.splice(Number(act.dataset.del), 1);
    save(); renderRows(); refreshSheet();
    ofrecerDeshacer('Producto quitado', snap);
  } else if (kind === 'dup' && e){
    const snap = JSON.stringify(state);
    const copy = JSON.parse(JSON.stringify(e));
    copy.id = newId(); copy.code = nextEnvioCode(); copy.tracking = '';
    copy.fechaCasillero = ''; copy.fechaEnvio = ''; copy.fechaEntrega = '';
    copy.productos = (copy.productos||[]).map(p => ({ ...p, id: nextProdId() }));
    state.envios.push(copy);
    pasteTarget = null;
    save(); render();
    openSheet(copy.id);
    ofrecerDeshacer('Envío duplicado', snap);
  } else if (kind === 'delenv' && e){
    if (!confirm('¿Eliminar el envío ' + (e.code || id) + ' y sus productos?')) return;
    const snap = JSON.stringify(state);
    state.envios = state.envios.filter(x => x.id !== id);
    expanded.delete(id); checked.delete(id);
    if (sheetId === id) closeSheet();
    save(); render(); ofrecerDeshacer('Envío eliminado', snap);
  }
});

armarPulsacionLarga();
$('#bulkClear').addEventListener('click', () => { checked.clear(); modoSel = false; document.body.classList.remove('sel-mode'); renderRows(); });
$('#bulkArch').addEventListener('click', () => {
  if (!checked.size) return;
  const snap = JSON.stringify(state);
  const seleccion = state.envios.filter(e => checked.has(e.id));
  const archivar = seleccion.some(e => !e.archivado);
  seleccion.forEach(e => { e.archivado = archivar; });
  const n = seleccion.length;
  checked.clear();
  save(); render();
  ofrecerDeshacer(archivar ? n + ' archivado(s)' : n + ' devuelto(s) a Envíos', snap);
});
$('#bulkDel').addEventListener('click', () => {
  if (!checked.size) return;
  if (!confirm('¿Eliminar ' + checked.size + ' envío(s) y sus productos?')) return;
  const snap = JSON.stringify(state);
  state.envios = state.envios.filter(e => !checked.has(e.id));
  checked.forEach(id => expanded.delete(id));
  checked.clear();
  save(); render(); ofrecerDeshacer('Envíos eliminados', snap);
});

/* inputs del panel (hoja) */
document.addEventListener('input', ev => {
  const inp = ev.target;
  const panel = inp.closest('[data-panel]');
  if (!panel) return;
  const id = panel.dataset.panel;
  const e = envioById(id); if (!e) return;

  const pf = inp.dataset.pf;
  if (pf){
    const prodRow = inp.closest('[data-pi]');
    const i = Number(prodRow.dataset.pi);
    e.productos[i][pf] = inp.type === 'number' ? (inp.value === '' ? null : num(inp.value)) : inp.value;
    save(); refreshRow(id); return;
  }
  const f = inp.dataset.f;
  if (f){
    e[f] = inp.type === 'number' ? (inp.value === '' ? null : num(inp.value)) : inp.value;
    if (f === 'fechaCasillero' && !e.fechaTasa) e.fechaTasa = e.fechaCasillero;
    save(); refreshRow(id);
    // Solo las fechas cambian el estado y con él los contadores de pestañas.
    if (f === 'fechaPedido' || f === 'fechaCasillero' || f === 'fechaEnvio' || f === 'fechaEntrega') renderTabs();
    paintRecorrido();
    // Al fijar la llegada al casillero se piden las tasas de ese día si faltan.
    if ((f === 'fechaCasillero' || f === 'fechaTasa') && !e.tasaBcv && !e.tasaUsdt) traerTasas(e.id, false);
  }
});
document.addEventListener('change', ev => {
  const inp = ev.target;
  if (inp.tagName === 'SELECT' && inp.dataset.f){
    const panel = inp.closest('[data-panel]'); if (!panel) return;
    const e = envioById(panel.dataset.panel); if (!e) return;
    e[inp.dataset.f] = inp.value;
    save();
    // casillero y tienda se ven en la fila: refresco completo
    if (inp.dataset.f === 'casillero' || inp.dataset.f === 'tienda') renderRows();
    refreshRow(e.id);
    if (inp.dataset.f === 'casillero') renderTabs();
  }
});

function crearNuevo(){
  if (view === 'casilleros'){ newCasillero(); return; }
  if (view === 'marketplaces'){ nuevoMarketplace(); return; }
  const last = state.envios[state.envios.length - 1];
  const e = {
    id: newId(), code: nextEnvioCode(), tracking:'', casillero:'Sin registrar', tienda:'Sin registrar',
    fechaPedido: hoyLocal(),
    fechaCasillero:'', fechaEnvio:'', fechaEntrega:'',
    peso:null, volumen:null, costoUsd:null,
    tasaBcv: null,
    tasaUsdt: null,
    tipo: last && last.tipo ? last.tipo : 'Sin definir',
    imagen:'', notas:'', productos:[]
  };
  state.envios.push(e);
  pasteTarget = null;
  tab = 'all'; fCasillero = ''; fTienda = ''; query = '';
  $('#q').value = '';
  view = 'envios';
  save(); render();
  openSheet(e.id);
  toast('Envío creado');
}
$('#newBtn').addEventListener('click', crearNuevo);
(() => {
  const b = document.getElementById('fabNuevo');
  if (b) b.addEventListener('click', crearNuevo);
})();
(() => {
  const b = document.getElementById('fabBuscar');
  if (!b) return;
  b.addEventListener('click', alternarBusqueda);
})();
function alternarBusqueda(){
  if (document.body.classList.contains('buscar-abierto')){ cerrarBusqueda(); return; }
  document.body.classList.add('buscar-abierto');
  const q = $('#q');
  if (q){ q.focus(); try { q.select(); } catch (e) {} }
  marcarAtrasNativo();
}
function cerrarBusqueda(){
  document.body.classList.remove('buscar-abierto');
  query = '';
  const q = $('#q');
  if (q) q.value = '';
  renderRows();
  marcarAtrasNativo();
}

document.querySelector('.rail').addEventListener('click', ev => {
  const b = ev.target.closest('[data-view]'); if (!b) return;
  if (sheetId) closeSheet();
  view = b.dataset.view; render();
});

/* Android: deslizar el dedo a los lados cambia de panel (mismo orden del rail) */
const ORDEN_VISTAS = ['envios','archivados','resumen','casilleros','marketplaces','ajustes'];
function cambiarVistaGesto(dir){
  const i = ORDEN_VISTAS.indexOf(view);
  if (i < 0) return false;
  const j = i + dir;
  if (j < 0 || j >= ORDEN_VISTAS.length) return false;
  if (sheetId) closeSheet();
  if (document.body.classList.contains('buscar-abierto')) cerrarBusqueda();
  view = ORDEN_VISTAS[j];
  render();
  const v = document.querySelector('.view.on');
  if (v && document.documentElement.classList.contains('android')){
    const clase = dir > 0 ? 'pp-desde-der' : 'pp-desde-izq';
    v.classList.remove('pp-desde-der','pp-desde-izq');
    void v.offsetWidth;
    v.classList.add(clase);
    setTimeout(() => v.classList.remove(clase), 240);
  }
  return true;
}
let gestoVista = null;
document.addEventListener('touchstart', ev => {
  gestoVista = null;
  if (!document.documentElement.classList.contains('android')) return;
  if (!ev.touches || ev.touches.length !== 1) return;
  if (sheetId || modoSel || checked.size) return;
  if (document.querySelector('.overlay')) return;
  const target = ev.target;
  if (target && target.closest && target.closest('.rail, .fab-col, .tabs, .undo-bar, .bulk, .search-mini, .sheet, .overlay')) return;
  const t = ev.touches[0];
  gestoVista = { x: t.clientX, y: t.clientY, t: Date.now() };
}, { passive: true });
document.addEventListener('touchmove', ev => {
  const g = gestoVista;
  if (!g || !ev.touches || ev.touches.length !== 1) return;
  const t = ev.touches[0];
  const dx = t.clientX - g.x, dy = t.clientY - g.y;
  // Si el movimiento es claramente horizontal, el gesto es nuestro:
  // se evita el scroll horizontal / navegación del navegador.
  if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.3 && ev.cancelable) ev.preventDefault();
}, { passive: false });
document.addEventListener('touchend', ev => {
  const g = gestoVista; gestoVista = null;
  if (!g || !ev.changedTouches || !ev.changedTouches.length) return;
  const t = ev.changedTouches[0];
  const dx = t.clientX - g.x, dy = t.clientY - g.y;
  if (Date.now() - g.t > 700) return;
  if (Math.abs(dx) < 64) return;
  if (Math.abs(dx) < Math.abs(dy) * 1.6) return;
  cambiarVistaGesto(dx < 0 ? 1 : -1);
}, { passive: true });
document.addEventListener('touchcancel', () => { gestoVista = null; }, { passive: true });

/* direcciones de casilleros */
$('#dirGrid').addEventListener('input', ev => {
  const inp = ev.target;
  const card = inp.closest('[data-dir]'); if (!card) return;
  const d = (state.direcciones || []).find(x => x.id === card.dataset.dir);
  if (!d) return;
  if (inp.hasAttribute('data-dirname')){ d.nombre = inp.value; save(); return; }
  if (inp.hasAttribute('data-dirsub')){ d.subtitulo = inp.value; save(); return; }
  if (inp.dataset.f !== 'k' && inp.dataset.f !== 'v') return;
  const row = inp.closest('[data-row]');
  const i = Number(row.dataset.row);
  if (!d.filas[i]) return;
  d.filas[i][inp.dataset.f] = inp.value;
  save();
});
$('#dirGrid').addEventListener('click', ev => {
  const add = ev.target.closest('[data-addrow]');
  if (add){
    const d = (state.direcciones || []).find(x => x.id === add.dataset.addrow);
    if (d){ d.filas.push({ k:'', v:'' }); save(); renderCasilleros(); }
    return;
  }
  const delRow = ev.target.closest('[data-delrow]');
  if (delRow){
    const d = (state.direcciones || []).find(x => x.id === delRow.dataset.delrow);
    if (d){ d.filas.splice(Number(delRow.dataset.i), 1); save(); renderCasilleros(); }
    return;
  }
  const delCard = ev.target.closest('[data-delcard]');
  if (delCard){
    const d = (state.direcciones || []).find(x => x.id === delCard.dataset.delcard);
    if (!d) return;
    if (!confirm('¿Eliminar el casillero "' + (d.nombre || 'sin nombre') + '"? Se perderán sus datos.')) return;
    state.direcciones = state.direcciones.filter(x => x.id !== d.id);
    save(); renderCasilleros(); toast('Casillero eliminado');
    return;
  }
  const all = ev.target.closest('[data-copyall]');
  if (all){
    const d = (state.direcciones || []).find(x => x.id === all.dataset.copyall);
    if (!d) return;
    const txt = (d.filas || []).map(f => (f.k ? f.k + ': ' : '') + (f.v || '')).join('\n');
    copyText(txt, 'Dirección de ' + d.nombre + ' copiada');
    return;
  }
  const one = ev.target.closest('[data-copyrow]');
  if (one){
    const d = (state.direcciones || []).find(x => x.id === one.dataset.copyrow);
    const f = d && d.filas[Number(one.dataset.i)];
    if (f && f.v) copyText(f.v, 'Copiado');
  }
});

$('#themeBtn').addEventListener('click', toggleTheme);
document.querySelectorAll('[data-theme-set]').forEach(b => {
  b.addEventListener('click', () => applyTheme(b.dataset.themeSet));
});

/* arrastrar y soltar imagen */
document.addEventListener('dragover', ev => {
  if (ev.target.closest && ev.target.closest('[data-img]')) ev.preventDefault();
});
document.addEventListener('drop', async ev => {
  const box = ev.target.closest && ev.target.closest('[data-img]');
  if (!box) return;
  ev.preventDefault();
  const file = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
  if (file && file.type.indexOf('image/') === 0) await setImage(box.dataset.img, file);
});

function exportDirGuardada(){ try { return localStorage.getItem('prealertapp.exportDir') || ''; } catch (e) { return ''; } }
async function elegirCarpeta(){
  const api = (window.__TAURI__ && window.__TAURI__.dialog) || null;
  if (!api || !api.open){ toast('Escribe la ruta a mano'); const i = $('#exportDir'); if (i) i.focus(); return; }
  try {
    const dir = await api.open({ directory: true, multiple: false });
    if (typeof dir === 'string' && dir){
      localStorage.setItem('prealertapp.exportDir', dir);
      const inp = $('#exportDir'); if (inp) inp.value = dir;
      toast('Carpeta guardada');
    }
  } catch (e) { toast('No se pudo abrir el selector'); }
}

async function doExport(){
  const json = JSON.stringify(state, null, 2);
  const fecha = hoyLocal();
  const esAndroid = /Android/i.test(navigator.userAgent);
  const carpeta = exportDirGuardada();
  // En Android se pregunta dónde guardar con el selector del sistema y se
  // escribe en el destino elegido (puede ser un content:// de SAF).
  if (TAURI && esAndroid){
    try {
      const api = window.__TAURI__.dialog;
      const destino = api && api.save
        ? await api.save({ defaultPath: 'prealertapp-' + fecha + '.json', filters: [{ name: 'JSON', extensions: ['json'] }] })
        : null;
      if (!destino){ toast('Exportación cancelada'); return; }
      await window.__TAURI__.fs.writeTextFile(destino, json);
      toast('Respaldo guardado en el destino elegido');
      return;
    } catch (e) {
      toast('No se pudo guardar: ' + (e.message || e));
      return;
    }
  }

  // En PC, si hay carpeta elegida, se escribe ahí directamente.
  if (TAURI && !esAndroid && carpeta){
    try {
      const sep = carpeta.indexOf('/') >= 0 && carpeta.indexOf('\\') < 0 ? '/' : '\\';
      const ruta = carpeta.replace(/[\\/]+$/, '') + sep + 'prealertapp-' + fecha + '.json';
      await TAURI.invoke('export_json', { path: ruta, contents: json });
      toast('Respaldo guardado en ' + ruta);
      return;
    } catch (e) {
      toast('No se pudo escribir en la carpeta: ' + (e.message || e));
    }
  }
  const blob = new Blob([json], { type:'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'prealertapp-' + new Date().toISOString().slice(0,10) + '.json';
  a.click(); URL.revokeObjectURL(a.href);
  toast('Respaldo descargado');
}
$('#exportDir').value = exportDirGuardada();
$('#exportDir').addEventListener('change', ev => {
  localStorage.setItem('prealertapp.exportDir', ev.target.value.trim());
  toast('Carpeta guardada');
});
$('#exportPick').addEventListener('click', elegirCarpeta);
$('#exportBtn').addEventListener('click', doExport);
$('#exportBtn2').addEventListener('click', doExport);
$('#importBtn').addEventListener('click', () => $('#fileIn').click());
$('#fileIn').addEventListener('change', async ev => {
  const f = ev.target.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!d || !Array.isArray(d.envios)) throw new Error('El archivo no tiene envíos');
    state = normalize(d); expanded.clear(); checked.clear();
    save(); render(); toast('Datos importados');
  } catch (err) { toast('No se pudo importar: ' + err.message); }
  ev.target.value = '';
});
function armarAtras(){
  // Se mantiene siempre un estado propio en el historial: así el gesto
  // atrás del sistema lo consume la app y nunca cierra de golpe.
  try { history.pushState({ app: 1 }, ''); } catch (e) {}
}

if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('popstate', () => {
  if (checked.size || modoSel){
    checked.clear(); modoSel = false; renderRows();
  }
  armarAtras();
});

$('#qClear').addEventListener('click', () => {
  const q = $('#q'); q.value = ''; query = ''; renderRows(); q.focus();
});

(() => {
  const grid = document.getElementById('mkGrid');
  if (!grid) return;
  grid.addEventListener('input', ev => {
    const card = ev.target.closest('[data-mk]'); if (!card) return;
    const m = (state.marketplaces || []).find(x => x.id === card.dataset.mk); if (!m) return;
    if (ev.target.hasAttribute('data-mknombre')) m.nombre = ev.target.value;
    else if (ev.target.hasAttribute('data-mkpais')) m.pais = ev.target.value;
    else return;
    save();
  });
  grid.addEventListener('click', ev => {
    const b = ev.target.closest('[data-mkdel]'); if (!b) return;
    if (!confirm('¿Quitar este marketplace?')) return;
    state.marketplaces = (state.marketplaces || []).filter(x => x.id !== b.dataset.mkdel);
    save(); render();
  });
})();

function moverProducto(key){
  const src = envioById(String(key).split(':')[0]);
  if (!src || !src.productos || !src.productos.length) return;
  const destinos = state.envios.filter(e => e.id !== src.id);
  if (!destinos.length){ toast('No hay otro envío al que moverlo'); return; }
  const marcados = new Set([Number(String(key).split(':')[1])]);
  const div = document.createElement('div');
  div.className = 'overlay';
  div.innerHTML = '<div class="modal"><h3>Mover productos</h3>' +
    '<p>Marca los que quieras pasar y elige el envío de destino.</p>' +
    '<div class="move-list">' +
      src.productos.map((p, i) =>
        '<label class="pick"><input type="checkbox" data-pick="' + i + '"' + (marcados.has(i) ? ' checked' : '') + '>' +
        '<span>' + esc(p.nombre || 'Producto') + '</span><b>' + fmtUsd(num(p.valor) * (num(p.cant) || 1)) + '</b></label>').join('') +
    '</div>' +
    '<div class="field"><label>Mover a</label><select id="mvDest">' +
      destinos.map(e => '<option value="' + esc(e.id) + '">' + esc(e.code) + ' · ' + fmtDate(e.fechaPedido) + (e.tracking ? ' · ' + esc(e.tracking) : '') + '</option>').join('') +
    '</select></div>' +
    '<div class="modal-actions"><button class="btn" data-move-cancel>Cancelar</button>' +
    '<button class="btn primary" data-move-go>Mover</button></div></div>';
  document.body.appendChild(div);
  div.addEventListener('change', ev => {
    const c = ev.target.closest('[data-pick]'); if (!c) return;
    if (c.checked) marcados.add(Number(c.dataset.pick)); else marcados.delete(Number(c.dataset.pick));
  });
  div.addEventListener('click', ev => {
    if (ev.target === div || ev.target.closest('[data-move-cancel]')){ div.remove(); return; }
    if (!ev.target.closest('[data-move-go]')) return;
    const sel = div.querySelector('#mvDest');
    const dst = sel ? envioById(sel.value) : null;
    if (!dst) return;
    const mover = src.productos.filter((p, i) => marcados.has(i));
    if (!mover.length){ toast('No hay productos marcados'); return; }
    const snap = JSON.stringify(state);
    src.productos = src.productos.filter((p, i) => !marcados.has(i));
    dst.productos = (dst.productos || []).concat(mover);
    div.remove(); save(); render(); refreshSheet();
    ofrecerDeshacer(mover.length + (mover.length === 1 ? ' producto movido a ' : ' productos movidos a ') + dst.code, snap);
  });
}

armarAtras();

// Android: el MainActivity llama a esta función al pulsar atrás.
// Devuelve 'seleccion' si había algo marcado (y lo quita) o 'salir' si no.
/* Gesto atrás (predictive back): mueve la capa superior (hoja, submenú,
   búsqueda o selección) y deja ver la pantalla anterior. Sin escalar la app. */
let atrasGesto = null;        // { tipo, el, bg, modal, base, baseModal, alto }
let atrasUltimo = 0;          // último progreso (respaldo sin puente nativo)
let atrasPintado = -1;        // último progreso aplicado al DOM
let atrasRaf = 0;
let atrasLimpiezaTimer = null;
let atrasDir = 1;             // 1 = desde borde izquierdo, -1 = desde borde derecho
let atrasUsarPuente = false;  // true si el puente nativo responde por frame
function atrasInicioGesto(){
  clearTimeout(atrasLimpiezaTimer);
  if (atrasRaf){ cancelAnimationFrame(atrasRaf); atrasRaf = 0; }
  if (atrasGesto) atrasRestaurar(atrasGesto);
  document.documentElement.classList.remove('atras-saliendo');
  atrasGesto = null;
  const hoja = document.querySelector('.sheet');
  const vol = document.querySelector('.vol-overlay');
  const buscar = document.querySelector('.search-mini');
  if (vol){
    const modal = vol.querySelector('.modal');
    atrasGesto = { tipo:'vol', el: vol, modal,
      baseModal: modal ? getComputedStyle(modal).transform : 'none' };
  } else if (sheetId && hoja){
    atrasGesto = { tipo:'hoja', el: hoja, bg: document.querySelector('.sheet-bg'),
      base: getComputedStyle(hoja).transform };
  } else if (document.body.classList.contains('buscar-abierto') && buscar){
    atrasGesto = { tipo:'buscar', el: buscar,
      base: getComputedStyle(buscar).transform };
  } else if (checked.size || modoSel){
    const bulk = document.querySelector('.bulk');
    if (bulk) atrasGesto = { tipo:'seleccion', el: bulk,
      base: getComputedStyle(bulk).transform, alto: bulk.offsetHeight || 56 };
  } else {
    // Nada que cerrar dentro de la app: el gesto saldría al inicio.
    atrasGesto = { tipo:'salir', el: document.body };
    document.documentElement.classList.add('atras-saliendo');
  }
  // Puente nativo: dirección del borde y lectura de progreso por frame.
  atrasDir = 1;
  atrasUsarPuente = false;
  try {
    if (window.prealertBack && typeof window.prealertBack.edge === 'function'){
      atrasDir = Number(window.prealertBack.edge()) === 1 ? -1 : 1;
    }
    if (window.prealertBack && typeof window.prealertBack.progreso === 'function'){
      const prueba = Number(window.prealertBack.progreso());
      if (isFinite(prueba)){
        atrasUsarPuente = true;
        if (typeof window.prealertBack.lectura === 'function') window.prealertBack.lectura(true);
      }
    }
  } catch (e) { atrasUsarPuente = false; }
  atrasUltimo = 0;
  atrasPintado = -1;
  if (!atrasGesto) return;
  document.documentElement.classList.add('atras-arrastrando');
  atrasAplicar(0);
  atrasPintado = 0;
  atrasRaf = requestAnimationFrame(atrasBucle);
}
function atrasAplicar(p){
  const g = atrasGesto; if (!g) return;
  const x = atrasDir * p * (window.innerWidth + 40);
  if (g.tipo === 'hoja'){
    g.el.style.transform = 'translateX(' + x + 'px)' + (g.base && g.base !== 'none' ? ' ' + g.base : '');
    if (g.bg) g.bg.style.opacity = String(Math.max(0, 1 - p));
  } else if (g.tipo === 'vol'){
    g.el.style.opacity = String(Math.max(0, 1 - p * 0.85));
    if (g.modal) g.modal.style.transform = 'translateX(' + x + 'px)' +
      (g.baseModal && g.baseModal !== 'none' ? ' ' + g.baseModal : '');
  } else if (g.tipo === 'buscar'){
    g.el.style.transform = 'translateX(' + x + 'px)' + (g.base && g.base !== 'none' ? ' ' + g.base : '');
    g.el.style.opacity = String(Math.max(0, 1 - p));
  } else if (g.tipo === 'seleccion'){
    g.el.style.transform = 'translateY(' + (p * g.alto) + 'px)' + (g.base && g.base !== 'none' ? ' ' + g.base : '');
    g.el.style.opacity = String(Math.max(0, 1 - p));
  } else if (g.tipo === 'salir'){
    const dx = atrasDir * p * window.innerWidth * 0.10;
    const s = 1 - 0.08 * p;
    g.el.style.transform = 'translateX(' + dx + 'px) scale(' + s + ')';
    g.el.style.borderRadius = (22 * p) + 'px';
    g.el.style.overflow = 'hidden';
    g.el.style.boxShadow = p > 0
      ? '0 ' + (24 * p) + 'px ' + (70 * p) + 'px rgba(0,0,0,' + (0.5 * p) + ')'
      : '';
  }
}
function atrasBucle(){
  atrasRaf = 0;
  const g = atrasGesto; if (!g) return;
  let p = atrasUltimo;
  if (atrasUsarPuente){
    try {
      // En Android se lee el progreso nativo una vez por frame (vsync).
      const n = Number(window.prealertBack.progreso());
      if (isFinite(n)) p = n;
      else {
        atrasUsarPuente = false;
        try { window.prealertBack.lectura(false); } catch (e) {}
      }
    } catch (e) { atrasUsarPuente = false; }
  }
  const q = Math.max(0, Math.min(1, p));
  if (Math.abs(q - atrasPintado) > 0.0005){
    atrasAplicar(q);
    atrasPintado = q;
  }
  atrasRaf = requestAnimationFrame(atrasBucle);
}
function atrasProgresoGesto(p){
  // Respaldo para pruebas y navegadores sin puente nativo.
  if (!atrasGesto) return;
  const q = Number(p);
  if (isFinite(q)) atrasUltimo = Math.max(0, Math.min(1, q));
}
function atrasRestaurar(g){
  if (!g) return;
  if (g.tipo === 'hoja'){
    g.el.style.transform = '';
    if (g.bg) g.bg.style.opacity = '';
  } else if (g.tipo === 'vol'){
    g.el.style.opacity = '';
    if (g.modal) g.modal.style.transform = '';
  } else if (g.tipo === 'salir'){
    g.el.style.transform = '';
    g.el.style.borderRadius = '';
    g.el.style.overflow = '';
    g.el.style.boxShadow = '';
  } else {
    g.el.style.transform = '';
    g.el.style.opacity = '';
  }
}
function atrasLimpiarGesto(){
  clearTimeout(atrasLimpiezaTimer);
  if (atrasRaf){ cancelAnimationFrame(atrasRaf); atrasRaf = 0; }
  const g = atrasGesto;
  atrasGesto = null;
  atrasRestaurar(g);
  document.documentElement.classList.remove('atras-arrastrando','atras-saliendo');
}
function atrasCancelaGesto(){
  if (!atrasGesto) return;
  const g = atrasGesto;
  clearTimeout(atrasLimpiezaTimer);
  if (atrasRaf){ cancelAnimationFrame(atrasRaf); atrasRaf = 0; }
  document.documentElement.classList.remove('atras-arrastrando'); // reactiva transiciones
  atrasRestaurar(g);
  atrasLimpiezaTimer = setTimeout(() => { if (atrasGesto === g) atrasLimpiarGesto(); }, 220);
}
function atrasFinGesto(){
  if (!atrasGesto) return;
  // Deja la capa donde quedó; el cierre la oculta y luego se limpia.
  if (atrasRaf){ cancelAnimationFrame(atrasRaf); atrasRaf = 0; }
  clearTimeout(atrasLimpiezaTimer);
  atrasLimpiezaTimer = setTimeout(atrasLimpiarGesto, 90);
}
window.__atrasInicio = atrasInicioGesto;
window.__atrasProgreso = atrasProgresoGesto;
window.__atrasCancela = atrasCancelaGesto;
window.__atrasFin = atrasFinGesto;

// Avisa al MainActivity si hay algo que cerrar para que decida si puede
// animar la salida predictiva (finish síncrono) o debe consumir el gesto.
function marcarAtrasNativo(){
  try {
    const pb = window.prealertBack;
    if (!pb || typeof pb.consumir !== 'function') return;
    const vol = document.querySelector ? !!document.querySelector('.vol-overlay') : false;
    const buscando = document.body && document.body.classList && document.body.classList.contains('buscar-abierto');
    const consumir = !!vol || !!sheetId || !!buscando || checked.size > 0 || !!modoSel;
    pb.consumir(consumir);
  } catch (e) {}
}
window.__marcarAtrasNativo = marcarAtrasNativo;
window.__atrasAndroid = function(){
  if (document.querySelector('.vol-overlay')){ cerrarVolModal(); return 'seleccion'; }
  if (sheetId){ closeSheet(); return 'seleccion'; }
  if (document.body.classList.contains('buscar-abierto')){ cerrarBusqueda(); return 'seleccion'; }
  if (checked.size || modoSel){
    checked.clear(); modoSel = false; renderRows();
    return 'seleccion';
  }
  return 'salir';
};

document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape' && document.querySelector('.vol-overlay')){ cerrarVolModal(); return; }
  if (ev.key === 'Escape' && sheetId){ closeSheet(); return; }
  if (ev.key === 'Escape' && document.body.classList.contains('buscar-abierto')){
    cerrarBusqueda();
    return;
  }
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k'){
    ev.preventDefault(); $('#q').focus(); $('#q').select();
  }
});

/* ------------------------------ sincronización ------------------------------ */
const SYNC_FIELDS = ['transporte','carpeta','endpoint','bucket','region','accessKey','secretKey','frase'];

async function syncLoad(){
  if (!TAURI) return;
  try {
    const cfg = await TAURI.invoke('sync_get_config');
    let carpeta = cfg.carpeta || '';
    if (!carpeta) { try { carpeta = await TAURI.invoke('sync_default_folder'); } catch (e) {} }
    for (const f of SYNC_FIELDS){
      const el = document.getElementById('sy_' + f);
      if (!el) continue;
      el.value = f === 'carpeta' ? carpeta : (cfg[f] || '');
    }
    syncToggle();
    const chk = document.getElementById('sy_auto');
    if (chk) chk.checked = autoSync;
  } catch (e) { console.warn('sync_get_config', e); }
}

function syncToggle(){
  const sel = document.getElementById('sy_transporte');
  const esS3 = sel && sel.value === 's3';
  document.querySelectorAll('[data-s3]').forEach(el => { el.style.display = esS3 ? '' : 'none'; });
  document.querySelectorAll('[data-carpeta]').forEach(el => { el.style.display = esS3 ? 'none' : ''; });
}

async function syncSave(){
  if (!TAURI) return false;
  const cfg = {};
  for (const f of SYNC_FIELDS){
    const el = document.getElementById('sy_' + f);
    cfg[f] = el ? el.value : '';
  }
  await TAURI.invoke('sync_set_config', { cfg });
  return true;
}

async function syncRunInner(silent){
  const btn = document.getElementById('sy_run');
  const out = document.getElementById('sy_status');
  if (!TAURI){ if (!silent) toast('La sincronización solo funciona en la app instalada'); return; }
  const frase = (document.getElementById('sy_frase') || {}).value || '';
  if (frase.trim().length < 8){ if (!silent) toast('La frase debe tener al menos 8 caracteres'); return; }
  await syncSave();
  await flushSave();
  if (btn) btn.disabled = true;
  if (out) out.textContent = 'Sincronizando…';
  try {
    const r = await TAURI.invoke('sync_run');
    // Recargar desde la base solo si llegaron cambios de otro equipo (o si la
    // sincronización la pidió el usuario). En la automática silenciosa, lo
    // normal es que solo se suban los cambios propios: recargar y redibujar
    // ahí haría perder el foco mientras se escribe.
    const aplicadas = Number(r && r.aplicadas) || 0;
    if (!silent || aplicadas > 0){
      const fresh = await STORE.load();
      if (fresh){ state = normalize(fresh); invalidarFilas(); }
      render();
      if (sheetId){
        const bodySheet = document.getElementById('sheetBody');
        const editando = bodySheet && bodySheet.contains(document.activeElement);
        if (!envioById(sheetId)) closeSheet();
        else if (!editando) refreshSheet();
      }
    }
    pendingSync = false;
    lastSync = new Date().toISOString();
    try { localStorage.removeItem('prealertapp.pending'); } catch (e) {}
    updateSyncBadge();
    if (out) {
      const img = (r.imagenesSubidas || r.imagenesBajadas)
        ? ` · imágenes +${r.imagenesSubidas}/-${r.imagenesBajadas}` : '';
      out.textContent = `Enviadas ${r.enviadas} · aplicadas ${r.aplicadas} · omitidas ${r.omitidas}${img}`;
    }
    if (!silent) toast('Sincronizado');
  } catch (e) {
    if (out) out.textContent = 'Error: ' + e;
    if (!silent) toast('Falló la sincronización');
  } finally {
    if (btn) btn.disabled = false;
  }
}

['sy_transporte'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('change', syncToggle);
});
(() => { const b = document.getElementById('sy_run'); if (b) b.addEventListener('click', syncRun); })();
  (() => { const c = document.getElementById('sy_auto'); if (c) c.addEventListener('change', () => setAutoSync(c.checked)); })();

async function syncTest(){
  const out = document.getElementById('sy_status');
  const btn = document.getElementById('sy_test');
  if (!TAURI){ toast('Solo funciona en la app instalada'); return; }
  await syncSave();
  if (btn) btn.disabled = true;
  if (out) out.textContent = 'Probando conexión…';
  try {
    const msg = await TAURI.invoke('sync_test');
    if (out) out.textContent = msg;
    toast('Conexión correcta');
  } catch (e) {
    if (out) out.textContent = 'Error: ' + e;
    toast('No se pudo conectar');
  } finally {
    if (btn) btn.disabled = false;
  }
}
(() => { const b = document.getElementById('sy_test'); if (b) b.addEventListener('click', syncTest); })();
(() => { const b = document.getElementById('syncQuick'); if (b) b.addEventListener('click', syncRun); })();

/* --------------------------- cierre con aviso --------------------------- */
function closePromptQuitar(){
  const old = document.getElementById('closeOverlay');
  if (old) old.remove();
}

async function cerrarVentana(win){
  try { if (win && typeof win.destroy === 'function'){ await win.destroy(); return; } } catch (e) { console.warn('destroy', e); }
  try { if (win && typeof win.close === 'function'){ await win.close(); return; } } catch (e) { console.warn('close', e); }
  closePromptQuitar();
}

function showClosePrompt(win){
  closePromptQuitar();
  const div = document.createElement('div');
  div.id = 'closeOverlay';
  div.className = 'overlay';
  div.innerHTML = `
    <div class="modal">
      <h3>Hay cambios sin sincronizar</h3>
      <p>Están guardados en este equipo, pero no en la nube: el otro dispositivo no los verá hasta que sincronices. ¿Qué prefieres?</p>
      <div class="modal-actions">
        <button class="btn" id="clCancel">Cancelar</button>
        <button class="btn" id="clAnyway">Salir sin sincronizar</button>
        <button class="btn dark" id="clSync">Sincronizar y salir</button>
      </div>
    </div>`;
  document.body.appendChild(div);
  document.getElementById('clCancel').onclick = () => closePromptQuitar();
  document.getElementById('clAnyway').onclick = async () => {
    await cerrarVentana(win)
  };
  document.getElementById('clSync').onclick = async () => {
    const t = document.getElementById('clSync');
    t.disabled = true;
    t.textContent = 'Sincronizando…';
    try { await syncLoad(); await syncRun(); } catch (e) { console.warn('sync al cerrar', e); }
    if (!pendingSync) {
      await cerrarVentana(win)
    } else {
      t.disabled = false;
      t.textContent = 'Sincronizar y salir';
    }
  };
}

// Aviso al cerrar, sin Rust: se intercepta el cierre desde la API de ventana y
// solo en escritorio (en Android el cierre lo controla el sistema).
if (TAURI && window.__TAURI__.window && !/Android/i.test(navigator.userAgent)){
  (async () => {
    try {
      const win = window.__TAURI__.window.getCurrentWindow();
      await win.onCloseRequested(async (event) => {
        if (!dirty && !pendingSync) return;   // nada pendiente: cierra sin preguntar
        event.preventDefault();
        showClosePrompt(win);
      });
    } catch (e) { console.warn('aviso de cierre no disponible', e); }
  })();
}

/* --------------------- sincronización automática --------------------- */
let syncing = false;
let autoSync = true;
let autoTimer = null;
const AUTO_MS = 5 * 60 * 1000;

async function syncRun(opts){
  const silent = !!(opts && opts.silent);
  if (syncing) return;            // no encadenar sincronizaciones
  syncing = true;
  updateSyncBadge();
  try { await syncRunInner(silent); }
  finally { syncing = false; updateSyncBadge(); }
}

function scheduleAutoSync(){
  clearInterval(autoTimer);
  if (!autoSync || !TAURI) return;
  autoTimer = setInterval(() => { syncRun({ silent: true }); }, AUTO_MS);
}

function setAutoSync(on){
  autoSync = !!on;
  try { localStorage.setItem('prealertapp.auto', autoSync ? '1' : '0'); } catch (e) {}
  scheduleAutoSync();
}

// Al volver a la app (Android) conviene refrescar sin esperar al intervalo.
if (typeof document !== 'undefined'){
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && autoSync && TAURI) syncRun({ silent: true });
  });
}

async function boot(){
  try {
    let saved = null;
    // Modo demostracion para previsualizar el diseno con datos de ejemplo:
    // abrir index.html?demo=1 desde el servidor local.
    if (!TAURI && typeof location !== 'undefined' && location.search.indexOf('demo=1') >= 0) {
      try {
        const r = await fetch('/tools/fixtures/seed.json');
        if (r.ok) saved = await r.json();
      } catch (e) {}
    }
    if (!saved) { try { saved = await STORE.load(); } catch (e) { console.warn('load', e); } }
    // Sin datos guardados se empieza vacío: la app es para datos reales.
    state = normalize(saved || { envios: [], direcciones: [] });
    invalidarFilas();
    try { pendingSync = localStorage.getItem('prealertapp.pending') === '1'; } catch (e) {}
    applyTheme(currentTheme());
    updateSyncBadge();
    render();
    // Cargar la configuración aunque el usuario no abra Ajustes: la sincronización
    // automática necesita la frase y el destino ya mismo.
    try { autoSync = localStorage.getItem('prealertapp.auto') !== '0'; } catch (e) {}
    if (TAURI) TAURI.invoke('app_version').then(v => {
      const el = document.getElementById('appVer');
      if (el) el.textContent = 'v' + v;
    }).catch(() => {});
    await syncLoad();
    scheduleAutoSync();
    if (autoSync) setTimeout(() => { syncRun({ silent: true }); }, 500);
  } catch (e) {
    // Si el arranque falla, la ventana quedaría en negro sin explicación.
    try {
      document.body.innerHTML =
        '<div style="padding:28px;font:14px/1.6 system-ui,sans-serif">' +
        '<h2 style="margin:0 0 10px">No se pudo iniciar la interfaz</h2>' +
        '<p style="color:#666;margin:0 0 12px">Copia este mensaje y avísame:</p>' +
        '<pre style="white-space:pre-wrap;background:#f4f4f6;padding:12px;border-radius:8px">' +
        esc(String((e && e.stack) || e)) + '</pre></div>';
    } catch (_) {}
  }
}
boot();
