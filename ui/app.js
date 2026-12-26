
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
  'En casillero':'amber',
  'En tránsito a VZLA':'violet',
  'Recibido en VZLA':'green',
  'Retrasado':'red',
  'Sin casillero asignado':'gray'
};
/* Icono propio por estado (además del color, para no depender solo de él). */
const ST_ICON = {
  blue:'<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/>',
  amber:'<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>',
  green:'<path d="m5 12 4.5 4.5L19 7"/>',
  red:'<path d="M12 4v10"/><circle cx="12" cy="19" r="1.2" fill="currentColor" stroke="none"/>',
  gray:'<circle cx="12" cy="12" r="9"/><path d="M9.3 9.2a2.8 2.8 0 1 1 4.4 2.3c-1 .7-1.7 1.2-1.7 2.3"/><circle cx="12" cy="17.5" r="1.1" fill="currentColor" stroke="none"/>',
  violet:'<path d="M21 3 2 10l7 2.5L12 21z"/><path d="m9 12.5 6-4"/>'
};
function estadoPillHtml(st, tone){
  const t = ST_ICON[tone] ? tone : 'gray';
  return `<svg class="st-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ST_ICON[t]}</svg>${esc(st)}`;
}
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
let fEstado = '';
let fPaquete = '';
let fDias = '';
let orden = 'reciente';
let query = '';
const expanded = new Set();
const checked = new Set();
let sheetId = null;
let sheetBackId = null;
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
    for (const p of e.productos){
      if (!p.id) p.id = newId();
      if (p.venta === undefined) p.venta = null;
      if (p.estadoLlegada !== 'llego' && p.estadoLlegada !== 'no-llego') p.estadoLlegada = '';
    }
    if (e.prealertado == null) e.prealertado = false;
    if (typeof e.pagado !== 'boolean') e.pagado = !!e.pagado;
    if (typeof e.pagoReferencia !== 'string') e.pagoReferencia = '';
    if (typeof e.pagoCaptura !== 'string') e.pagoCaptura = '';
    if (typeof e.guiaCasillero !== 'string') e.guiaCasillero = '';
    if (!e.tipo) e.tipo = 'Sin definir';
    if (e.volumen === undefined) e.volumen = null;
    if (!Array.isArray(e.trackingsConsolidados)) e.trackingsConsolidados = [];
    else e.trackingsConsolidados = e.trackingsConsolidados.map(t => String(t || '').trim()).filter(Boolean);
    if (typeof e.consolidadoEn !== 'string') e.consolidadoEn = '';
    for (const p of e.productos){ if (!p.imagen) p.imagen = ''; }
    if (typeof e.archivado !== 'boolean') e.archivado = false;
    if (typeof e.eliminadoEn !== 'string') e.eliminadoEn = '';
    if (!e.fechaTasa) e.fechaTasa = e.fechaCasillero || '';
  }
  return d;
}

function trackingsPaquete(e){
  const out = [];
  const vistos = new Set();
  for (const t of [e.tracking, ...(e.trackingsConsolidados || [])]){
    const s = String(t || '').trim();
    if (!s || vistos.has(s.toLowerCase())) continue;
    vistos.add(s.toLowerCase());
    out.push(s);
  }
  return out;
}

function puedeAbrirParcels(e){
  return !!(e && !esEnvioConsolidado(e) && !e.fechaCasillero && !e.fechaEnvio && !e.fechaEntrega && String(e.tracking || '').trim());
}

function urlParcels(e){
  const t = String((e && e.tracking) || '').trim();
  return t ? 'https://parcelsapp.com/en/tracking/' + encodeURIComponent(t) : '';
}

function abrirEnParcels(e){
  const url = urlParcels(e);
  if (!url){ toast('Añade el tracking para poder consultar en ParcelsApp'); return; }
  try {
    if (window.prealertBack && typeof window.prealertBack.abrirUrl === 'function'){
      window.prealertBack.abrirUrl(url);
      return;
    }
  } catch (err) {}
  if (TAURI){
    Promise.resolve(TAURI.invoke('abrir_url_externa', { url })).catch(() => {
      toast('No se pudo abrir ParcelsApp en el navegador');
    });
    return;
  }
  window.open(url, '_blank', 'noopener');
}

function esEnvioConsolidado(e){
  return !!(e && ((e.trackingsConsolidados || []).length || fuentesConsolidadas(e.id).length));
}

function normalizarBusqueda(s){
  return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function textoBusquedaEnvio(e){
  return normalizarBusqueda([
    e.id, e.code, e.tracking, ...(e.trackingsConsolidados || []),
    e.guiaCasillero, e.casillero, ...tiendasDeEnvio(e), e.tipo, e.notas,
    ...(e.productos || []).map(p => p.nombre)
  ].join(' '));
}

function fuentesConsolidadas(dstId){
  return state.envios.filter(e => !e.eliminadoEn && e.consolidadoEn === dstId);
}

function esConsolidadoVinculado(e){
  return esEnvioConsolidado(e) && !String(e.tracking || '').trim() && fuentesConsolidadas(e.id).length > 0;
}

/* Devuelve el paquete incluido y el producto original que corresponde a una
   fila de la lista agregada del consolidado (id = paquete::producto). */
function fuenteDeProductoConsolidado(dst, p){
  const id = String((p && p.id) || '');
  const sep = id.indexOf('::');
  if (sep < 1) return null;
  const src = envioById(id.slice(0, sep));
  if (!src || src.consolidadoEn !== dst.id) return null;
  const pid = id.slice(sep + 2);
  const i = (src.productos || []).findIndex(x => String(x.id || '') === pid);
  return i >= 0 ? { e: src, i } : null;
}

function productoEditable(e, i){
  const p = e && e.productos ? e.productos[i] : null;
  if (!p) return null;
  if (!esEnvioConsolidado(e)) return { e, i, p };
  const ref = fuenteDeProductoConsolidado(e, p);
  if (ref) return { e: ref.e, i: ref.i, p: ref.e.productos[ref.i] };
  // Consolidaciones viejas (1.3.29) sin vínculo con los productos originales:
  // se conservan editables directamente sobre el contenedor.
  return { e, i, p };
}

function faltanLlegadaConsolidado(e){
  if (!esEnvioConsolidado(e)) return [];
  return fuentesConsolidadas(e.id).filter(s => !s.fechaCasillero);
}

function fuentesCasilleroDistinto(e){
  if (!esEnvioConsolidado(e)) return [];
  const propio = e.casillero || 'Sin registrar';
  return fuentesConsolidadas(e.id).filter(s => (s.casillero || 'Sin registrar') !== propio);
}

function cambiarCasilleroConsolidado(e, valor){
  if (!e) return false;
  if (esEnvioConsolidado(e)){
    e.casillero = valor;
    for (const s of fuentesConsolidadas(e.id)) s.casillero = valor;
    return true;
  }
  if (!e.consolidadoEn) return false;
  const dst = envioById(e.consolidadoEn);
  if (!dst) return false;
  dst.casillero = valor;
  for (const s of fuentesConsolidadas(dst.id)) s.casillero = valor;
  return true;
}

function recalcularTrackingsConsolidados(dst){
  const vistos = new Set();
  const propio = String(dst.tracking || '').trim();
  if (propio) vistos.add(propio.toLowerCase());
  const out = [];
  for (const src of fuentesConsolidadas(dst.id)){
    for (const t of trackingsPaquete(src)){
      const k = t.toLowerCase();
      if (vistos.has(k)) continue;
      vistos.add(k); out.push(t);
    }
  }
  dst.trackingsConsolidados = out;
}

function consolidarEnvioEn(src, dst){
  if (!src || !dst || src.id === dst.id) return false;
  // Los productos originales quedan en el envío archivado. En el consolidado
  // se guarda una copia con id derivado para poder actualizarla o devolverla.
  const copias = (src.productos || []).map(p => ({ ...p, id: src.id + '::' + p.id }));
  dst.productos = (dst.productos || []).concat(copias);
  src.archivado = true;
  src.consolidadoEn = dst.id;
  recalcularTrackingsConsolidados(dst);
  expanded.delete(src.id); checked.delete(src.id);
  return true;
}

/* El envío consolidado es la vista viva de sus paquetes incluidos: se
   reconstruye desde ellos antes de pintar o guardar, para que agregar, editar
   o quitar un producto (o cambiar un tracking) en un paquete se refleje al
   instante en el consolidado. */
function reconciliarConsolidados(){
  let cambios = 0;
  for (const dst of state.envios){
    if (dst.eliminadoEn || String(dst.tracking || '').trim()) continue;
    const fuentes = fuentesConsolidadas(dst.id);
    if (!fuentes.length) continue;
    const firmaFuente = s => [s.tipo || '', s.fechaEnvio || '', s.fechaEntrega || '', s.costoUsd ?? null, s.tasaBcv ?? null, s.tasaUsdt ?? null, s.fechaTasa || ''];
    const antes = JSON.stringify([dst.productos || [], dst.fechaPedido || '', dst.fechaCasillero || '', dst.tienda || '', dst.trackingsConsolidados || [], fuentes.map(firmaFuente)]);
    const productos = [];
    for (const src of fuentes){
      for (const p of src.productos || []){
        productos.push({ ...p, id: src.id + '::' + p.id });
      }
      // El tipo, las fechas de salida/llegada y los costos son del envío
      // consolidado. Cada paquete incluido los muestra bloqueados y no
      // conserva un costo individual que pudiera duplicarse.
      src.tipo = dst.tipo || 'Sin definir';
      src.fechaEnvio = dst.fechaEnvio || '';
      src.fechaEntrega = dst.fechaEntrega || '';
      src.costoUsd = null; src.tasaBcv = null; src.tasaUsdt = null; src.fechaTasa = '';
    }
    dst.productos = productos;
    // El consolidado solo tiene las dos etapas de envío a VZLA. No debe
    // depender de la fecha de llegada al casillero. La fecha de pedido se
    // conserva como referencia interna (orden y reportes), sin mostrarse.
    dst.fechaPedido = fuentes.map(e => e.fechaPedido).filter(Boolean).sort()[0] || '';
    dst.fechaCasillero = '';
    // El marketplace es de cada paquete individual; un consolidado no tiene
    // una tienda general propia.
    dst.tienda = '';
    recalcularTrackingsConsolidados(dst);
    if (antes !== JSON.stringify([dst.productos, dst.fechaPedido, dst.fechaCasillero, dst.tienda, dst.trackingsConsolidados, fuentes.map(firmaFuente)])) cambios++;
  }
  return cambios;
}

function quitarEnvioConsolidado(src, dst){
  if (!src || !dst || src.consolidadoEn !== dst.id) return { ok: false, productos: 0 };
  const marca = src.id + '::';
  const antes = (dst.productos || []).length;
  dst.productos = (dst.productos || []).filter(p => !String(p.id || '').startsWith(marca));
  const productos = antes - dst.productos.length;
  src.consolidadoEn = '';
  src.archivado = false;
  recalcularTrackingsConsolidados(dst);
  return { ok: true, productos };
}

function valorMasComun(fuentes, campo, defecto){
  const cuenta = new Map();
  for (const e of fuentes){
    const v = String(e[campo] || defecto).trim() || defecto;
    cuenta.set(v, (cuenta.get(v) || 0) + 1);
  }
  let mejor = defecto, veces = -1;
  for (const [v, n] of cuenta){ if (n > veces){ mejor = v; veces = n; } }
  return mejor;
}

function crearEnvioConsolidado(fuentes){
  const ids = new Set();
  const lista = [];
  for (const e of fuentes || []){
    if (!e || ids.has(e.id)) continue;
    ids.add(e.id); lista.push(e);
  }
  if (lista.length < 2) return { ok:false, error:'Necesitas al menos dos paquetes para consolidar' };
  if (lista.some(e => e.eliminadoEn || e.archivado || e.consolidadoEn || esEnvioConsolidado(e))){
    return { ok:false, error:'Solo se pueden consolidar paquetes individuales activos' };
  }
  const fechasPedido = lista.map(e => e.fechaPedido).filter(Boolean).sort();
  const sumaCampo = campo => {
    const valores = lista.map(e => num(e[campo])).filter(v => v > 0);
    return valores.length ? Math.round(valores.reduce((a, b) => a + b, 0) * 1e6) / 1e6 : null;
  };
  const nuevo = {
    id: newId(), code: nextEnvioCode(), tracking: '', guiaCasillero: '',
    casillero: valorMasComun(lista, 'casillero', 'Sin registrar'),
    tienda: '',
    tipo: valorMasComun(lista, 'tipo', 'Sin definir'),
    fechaPedido: fechasPedido[0] || '', fechaCasillero: '',
    fechaEnvio: '', fechaEntrega: '', fechaTasa: '',
    peso: sumaCampo('peso'), volumen: sumaCampo('volumen'), volumenDetalle: null, costoUsd: sumaCampo('costoUsd'),
    tasaBcv: null, tasaUsdt: null, notas: '', imagen: '',
    prealertado: false, prealertaFecha: '', archivado: false, eliminadoEn: '',
    productos: [], trackingsConsolidados: [], consolidadoEn: '',
    pagado: false, pagoReferencia: '', pagoCaptura: ''
  };
  state.envios.push(nuevo);
  for (const src of lista){
    consolidarEnvioEn(src, nuevo);
    registrarHist(src.id, 'Consolidado en ' + nuevo.code);
  }
  registrarHist(nuevo.id, 'Envío consolidado creado con ' + lista.map(e => e.code).join(', '));
  return { ok:true, envio:nuevo };
}

function confirmarCrearConsolidado(fuentes){
  return new Promise(resolve => {
    const div = document.createElement('div');
    div.className = 'overlay';
    div.innerHTML = `<div class="modal consolidar-confirm" role="dialog" aria-modal="true" aria-labelledby="consTitle">
      <h3 id="consTitle">Crear envío consolidado</h3>
      <p>Se creará un <b>nuevo envío consolidado</b> con estos ${fuentes.length} paquetes. Los originales quedarán incluidos en el nuevo consolidado.</p>
      <div class="confirm-list">${fuentes.map(e => `<span class="confirm-chip">${esc(e.code)}</span>`).join('')}</div>
      <p class="wait-note">Se conservarán todos los trackings para buscar y revisar. Después puedes quitar cualquier paquete del consolidado.</p>
      <div class="modal-actions"><button class="btn" data-confirm-no>Cancelar</button><button class="btn primary" data-confirm-si>Crear consolidado</button></div>
    </div>`;
    let hecho = false;
    const terminar = valor => { if (hecho) return; hecho = true; div.remove(); resolve(valor); };
    div.addEventListener('click', ev => {
      if (ev.target === div || ev.target.closest('[data-confirm-no]')) terminar(false);
      else if (ev.target.closest('[data-confirm-si]')) terminar(true);
    });
    document.body.appendChild(div);
    const si = div.querySelector('[data-confirm-si]');
    if (si) setTimeout(() => si.focus(), 30);
  });
}

/* Confirmación propia: los diálogos nativos del WebView no devuelven una
   respuesta fiable (Aceptar y Cancelar terminaban con el mismo resultado). */
function confirmarAccion(mensaje, opciones){
  const o = opciones || {};
  return new Promise(resolve => {
    const div = document.createElement('div');
    div.className = 'overlay';
    div.innerHTML = `<div class="modal confirm-modal" role="alertdialog" aria-modal="true" aria-label="${esc(o.titulo || 'Confirmar acción')}">
      <h3>${esc(o.titulo || 'Confirmar acción')}</h3>
      <p>${esc(mensaje)}</p>
      <div class="modal-actions"><button class="btn" data-confirm-no>${esc(o.cancelar || 'Cancelar')}</button><button class="btn ${o.peligro ? 'danger' : 'primary'}" data-confirm-si>${esc(o.aceptar || 'Aceptar')}</button></div>
    </div>`;
    let hecho = false;
    const teclas = ev => {
      if (ev.key === 'Escape'){ ev.preventDefault(); terminar(false); }
    };
    const terminar = valor => {
      if (hecho) return;
      hecho = true; document.removeEventListener('keydown', teclas);
      div.remove(); resolve(valor);
    };
    div.addEventListener('click', ev => {
      if (ev.target === div || ev.target.closest('[data-confirm-no]')) terminar(false);
      else if (ev.target.closest('[data-confirm-si]')) terminar(true);
    });
    document.addEventListener('keydown', teclas);
    document.body.appendChild(div);
    const si = div.querySelector('[data-confirm-si]');
    if (si) setTimeout(() => si.focus(), 30);
  });
}

/* Para añadir un producto desde la lista agregada del consolidado hay que
   saber a cuál de los paquetes incluidos pertenece. */
function elegirPaqueteParaAgregar(dst){
  const fuentes = fuentesConsolidadas(dst.id);
  if (!fuentes.length) return Promise.resolve(null);
  if (fuentes.length === 1) return Promise.resolve(fuentes[0]);
  return new Promise(resolve => {
    const div = document.createElement('div');
    div.className = 'overlay';
    div.innerHTML = `<div class="modal add-consol-modal" role="dialog" aria-modal="true" aria-labelledby="addPkgTitle">
      <h3 id="addPkgTitle">Añadir producto al consolidado</h3>
      <p>¿A qué paquete incluido pertenece el producto nuevo?</p>
      <div class="add-pkg-list">${fuentes.map(s => `<button type="button" class="add-pkg" data-add-pkg="${esc(s.id)}"><b>${esc(s.code)}</b><small>${esc(trackingsPaquete(s).join(' · ') || 'Sin tracking')}</small></button>`).join('')}</div>
      <div class="modal-actions"><button type="button" class="btn" data-add-pkg-cancel>Cancelar</button></div>
    </div>`;
    let hecho = false;
    const fin = valor => { if (hecho) return; hecho = true; div.remove(); resolve(valor); };
    div.addEventListener('click', ev => {
      if (ev.target === div || ev.target.closest('[data-add-pkg-cancel]')){ fin(null); return; }
      const b = ev.target.closest('[data-add-pkg]'); if (!b) return;
      const s = envioById(b.dataset.addPkg);
      fin(s && s.consolidadoEn === dst.id ? s : null);
    });
    document.body.appendChild(div);
    const primero = div.querySelector('.add-pkg');
    if (primero) setTimeout(() => primero.focus(), 30);
  });
}

/* Las consolidaciones válidas de 1.3.30 usaban uno de los paquetes como
   contenedor. Al pasar al formato de envío consolidado nuevo, se deshacen una
   sola vez (los productos originales de cada paquete siguen intactos). Las
   consolidaciones de 1.3.29 no tienen esa información y no se tocan. */
function revertirConsolidadosViejos(){
  let revertidos = 0;
  for (const e of state.envios){
    if (e.eliminadoEn || e.consolidadoEn || !String(e.tracking || '').trim()) continue;
    const fuentes = fuentesConsolidadas(e.id);
    if (!fuentes.length) continue;
    const marcas = fuentes.map(s => s.id + '::');
    const copias = (e.productos || []).filter(p => marcas.some(m => String(p.id || '').startsWith(m)));
    if (!copias.length) continue;
    e.productos = (e.productos || []).filter(p => !marcas.some(m => String(p.id || '').startsWith(m)));
    e.trackingsConsolidados = [];
    for (const s of fuentes){
      s.consolidadoEn = ''; s.archivado = false;
      registrarHist(s.id, 'Devuelto a Envíos al actualizar el formato de consolidación');
    }
    registrarHist(e.id, 'Devuelto a Envíos al actualizar el formato de consolidación');
    revertidos++;
  }
  return revertidos;
}

/* ------------------------- ajustes locales y utilidades ------------------------- */
function cfgGet(clave, defecto){
  try { const raw = localStorage.getItem(clave); return raw == null ? defecto : JSON.parse(raw); }
  catch (e) { return defecto; }
}
function cfgSet(clave, val){ try { localStorage.setItem(clave, JSON.stringify(val)); } catch (e) {} }
let avisosCfg = Object.assign({ activo:false, dias:15, hora:9, sinTracking:true, sinPrealerta:true, enCasillero:true }, cfgGet('prealertapp.avisos', {}));
let repartoFleteCfg = cfgGet('prealertapp.reparto', 'valor');
if (!['valor','cantidad','iguales'].includes(repartoFleteCfg)) repartoFleteCfg = 'valor';
let backupCfg = Object.assign({ auto:true, keep:7, last:'', cadaDias:1 }, cfgGet('prealertapp.backup', {}));
let papeleraCfg = Object.assign({ dias:30 }, cfgGet('prealertapp.papelera', {}));
let historialCfg = (() => {
  const c = cfgGet('prealertapp.historial', {});
  if (c && Object.prototype.hasOwnProperty.call(c, 'visible')) return { visible: c.visible !== false };
  if (c && Object.prototype.hasOwnProperty.call(c, 'activo')) return { visible: c.activo !== false };
  return { visible: true };
})();
let duplicarCfg = cfgGet('prealertapp.duplicar', false) === true;
const SYNC_POLL_OPCIONES = [3, 5, 10, 15, 30, 60, 120, 300];
let syncPollCfg = Number(cfgGet('prealertapp.syncPoll', 3));
if (!SYNC_POLL_OPCIONES.includes(syncPollCfg)) syncPollCfg = 3;
let imgMaxCfg = Number(cfgGet('prealertapp.imgMax', 260));
if (![200, 260, 400, 600].includes(imgMaxCfg)) imgMaxCfg = 260;
let umbralesCfg = (() => {
  const c = cfgGet('prealertapp.umbrales', {}) || {};
  const n = (v, def) => { const x = Math.floor(Number(v)); return (isFinite(x) && x >= 1 && x <= 365) ? x : def; };
  return { retraso: n(c.retraso, 45), atasco: n(c.atasco, 15) };
})();

function enviosActivos(){ return state.envios.filter(e => !e.eliminadoEn && !e.archivado && !e.consolidadoEn); }
function enviosPapelera(){ return state.envios.filter(e => !!e.eliminadoEn); }

/* Historial local por envío (se guarda en este equipo) */
let histCache = null;
function histAll(){
  if (!histCache){
    histCache = cfgGet('prealertapp.hist', {});
    if (!histCache || typeof histCache !== 'object' || Array.isArray(histCache)) histCache = {};
  }
  return histCache;
}
function historialDe(id){ return histAll()[id] || []; }
function fmtTimestamp(iso){
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso || '');
    return d.toLocaleDateString('es-VE', { day:'2-digit', month:'2-digit', year:'numeric' }) + ' ' +
      d.toLocaleTimeString('es-VE', { hour:'2-digit', minute:'2-digit' });
  } catch (e) { return String(iso || ''); }
}
function historialItemsHtml(id){
  const arr = historialDe(id);
  if (!arr.length) return `<div class="hist-vacio">Sin cambios registrados en este equipo.</div>`;
  return `<ul class="hist-list">${arr.slice().reverse().slice(0, 40).map(h =>
    `<li><time>${esc(fmtTimestamp(h.t))}</time><span>${esc(h.m || '')}</span></li>`).join('')}</ul>${arr.length > 40 ? '<div class="hist-vacio">Mostrando los últimos 40 cambios.</div>' : ''}`;
}
function refrescarHistDOM(id){
  try {
    const host = document.querySelector(`[data-hist="${CSS.escape(id)}"]`);
    if (host) host.innerHTML = historialItemsHtml(id);
  } catch (e) {}
}
function registrarHist(id, msg){
  try {
    if (!id || !msg) return;
    const all = histAll();
    const arr = all[id] || (all[id] = []);
    arr.push({ t: new Date().toISOString(), m: String(msg) });
    if (arr.length > 80) arr.splice(0, arr.length - 80);
    cfgSet('prealertapp.hist', all);
    refrescarHistDOM(id);
  } catch (e) {}
}

/* Reparto del costo de envío entre los productos */
function metodoReparto(){ return ['valor','cantidad','iguales'].includes(repartoFleteCfg) ? repartoFleteCfg : 'valor'; }
function repartoFletePorEnvio(e){
  const prods = e.productos || [];
  if (!prods.length) return [];
  const flete = costoUsdt(e);
  if (!(flete > 0)) return prods.map(() => 0);
  const metodo = metodoReparto();
  let w;
  if (metodo === 'cantidad') w = prods.map(p => num(p.cant) || 1);
  else if (metodo === 'iguales') w = prods.map(() => 1);
  else w = prods.map(p => { const v = num(p.valor) * (num(p.cant) || 1); return v > 0 ? v : 0; });
  let total = w.reduce((a, b) => a + b, 0);
  if (!(total > 0)) { w = prods.map(() => 1); total = prods.length; }
  return w.map(x => flete * x / total);
}
function costoRealProducto(p, reparto){
  return num(p.valor) * (num(p.cant) || 1) + num(reparto);
}
function ventaTotalProducto(p){ return num(p.venta) * (num(p.cant) || 1); }
function gananciaEnvio(e){
  const rep = repartoFletePorEnvio(e);
  return (e.productos || []).reduce((a, p, i) => {
    const venta = ventaTotalProducto(p);
    if (!(venta > 0)) return a;
    return a + venta - costoRealProducto(p, rep[i]);
  }, 0);
}

/* Validaciones */
function erroresFechas(e){
  const out = [];
  const p = dparse(e.fechaPedido), c = dparse(e.fechaCasillero), v = dparse(e.fechaEnvio), k = dparse(e.fechaEntrega);
  if (esEnvioConsolidado(e)){
    if (v && k && k < v) out.push('La entrega es anterior al envío a VZLA.');
    return out;
  }
  if (p && c && c < p) out.push('La llegada al casillero es anterior al pedido.');
  if (p && v && v < p) out.push('El envío a VZLA es anterior al pedido.');
  if (c && v && v < c) out.push('El envío a VZLA es anterior a la llegada al casillero.');
  if (c && k && k < c) out.push('La entrega es anterior a la llegada al casillero.');
  if (v && k && k < v) out.push('La entrega es anterior al envío a VZLA.');
  if (p && k && k < p) out.push('La entrega es anterior al pedido.');
  return out;
}
function duplicadoTracking(e){
  const t = String(e.tracking || '').trim().toLowerCase();
  if (!t) return null;
  return enviosActivos().find(x => x.id !== e.id && String(x.tracking || '').trim().toLowerCase() === t) || null;
}
const FD_LBL = {
  fechaPedido: 'Pedido',
  fechaCasillero: 'Llegada al casillero',
  fechaEnvio: 'Enviado a VZLA',
  fechaEntrega: 'Recibido en VZLA',
  fechaTasa: 'Fecha de tasa'
};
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
let stateVersion = 0;     // sube con cada cambio local (para no pisar ediciones)
let savePromise = null;   // guardado actual; los siguientes esperan a este
let syncBlocking = false; // mientras corre la red de sync, guardar espera
let syncWaiters = [];
/* Caché de HTML de filas: evita reconstruir tarjetas e imágenes al filtrar,
   buscar o cambiar de pestaña. Se invalida cuando los datos cambian. */
let rowCache = new Map();
let rowCacheVer = 0;
function invalidarFilas(){ rowCacheVer++; rowCache.clear(); }

function save(){
  reconciliarConsolidados();
  invalidarFilas();
  stateVersion++;
  dirty = true;
  updateSyncBadge();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    // Mientras la red sincroniza, la interfaz sigue respondiendo: los cambios
    // se guardan justo al terminar (ver syncBlocking y syncRun).
    if (syncBlocking) return;
    void flushSave();
  }, 250);
}

async function flushSave(){
  clearTimeout(saveTimer);
  saveTimer = null;
  if (syncBlocking) await new Promise(res => syncWaiters.push(res));
  if (savePromise) return savePromise;
  savePromise = (async () => {
    try {
      // Si hubo más cambios mientras se escribía, se guarda la versión última.
      let v;
      do { v = stateVersion; await STORE.save(state); } while (stateVersion !== v);
      dirty = false;
      pendingSync = true;
      try { localStorage.setItem('prealertapp.pending', '1'); } catch (e) {}
      updateSyncBadge();
      programarSync();
      programarAvisos();
    } finally {
      savePromise = null;
    }
  })();
  return savePromise;
}

function liberarGuardadoSync(){
  syncBlocking = false;
  const ws = syncWaiters;
  syncWaiters = [];
  for (const w of ws) w();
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
}, 700);
}

function syncState(){
  // Las comprobaciones automáticas sin cambios pendientes son silenciosas:
  // no deben cambiar la etiqueta «Al día» ni hacer parpadear la interfaz.
  if (syncing && (syncingManual || pendingSync)) return { k: 'pending', txt: 'Sincronizando…' };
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
/* Si la fecha cae sábado o domingo, se consultan las tasas del lunes siguiente. */
function fechaConsultaTasa(fecha){
  const d = dparse(fecha);
  if (!d) return fecha;
  const dia = d.getUTCDay();
  if (dia !== 6 && dia !== 0) return fecha;
  d.setUTCDate(d.getUTCDate() + (dia === 6 ? 2 : 1));
  return d.toISOString().slice(0, 10);
}

function statusOf(e){
  if (e.fechaEntrega) return 'Recibido en VZLA';
  if (e.fechaEnvio) return 'En tránsito a VZLA';
  if (esEnvioConsolidado(e)){
    if ((e.casillero || 'Sin registrar') === 'Sin registrar') return 'Sin casillero asignado';
    return faltanLlegadaConsolidado(e).length ? 'En tránsito al casillero' : 'En casillero';
  }
  if ((e.casillero||'Sin registrar') === 'Sin registrar') return 'Sin casillero asignado';
  if (e.fechaCasillero) return 'En casillero';
  const d = daysBetween(dparse(e.fechaPedido), today());
  if (d !== null && d > umbralesCfg.retraso) return 'Retrasado';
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
  if (esEnvioConsolidado(e)){
    if (v && k) return { n: daysBetween(v,k), label: 'hasta recibido', tip: 'Días desde el envío a VZLA hasta recibido en VZLA' };
    if (v) return { n: daysBetween(v,hoy), label: 'en tránsito', tip: 'Días desde que salió hacia VZLA (aún no llega)' };
    return { n: null, label: '', tip: 'Aún no se ha enviado a VZLA' };
  }
  if (!p) return { n: null, label: '', tip: 'Sin fecha de pedido' };
  if (k) return { n: daysBetween(p,k), label: 'hasta recibido', tip: 'Total: días desde el pedido hasta recibido en VZLA' };
  if (v) return { n: daysBetween(v,hoy), label: 'en tránsito', tip: 'Días desde que salió hacia VZLA (aún no llega)' };
  if (c) return { n: daysBetween(c,hoy), label: 'en casillero', tip: 'Días desde que llegó al casillero (aún no sale hacia VZLA)' };
  return { n: daysBetween(p,hoy), label: 'desde el pedido', tip: 'Días desde que hiciste el pedido (aún no llega al casillero)' };
}
function fasesDias(e){
  const p = dparse(e.fechaPedido), c = dparse(e.fechaCasillero), v = dparse(e.fechaEnvio), k = dparse(e.fechaEntrega);
  const hoy = today();
  const desdePedido = p ? (k ? daysBetween(p, k) : daysBetween(p, hoy)) : null;
  const desdePedidoLbl = 'Días desde el pedido';
  const desdePedidoTip = k
    ? 'Días totales desde el pedido hasta recibido en VZLA'
    : 'Días transcurridos desde el pedido hasta hoy (aún no se ha recibido en VZLA)';
  if (esEnvioConsolidado(e)){
    const tot = v ? (k ? daysBetween(v,k) : daysBetween(v,hoy)) : null;
    return { cas:null, casLbl:'', esp:null, espLbl:'', tot, totLbl:'Días en tránsito',
      casTip:'', espTip:'', totTip:'Días que estuvo o lleva en tránsito desde que salió hacia VZLA',
      desdePedido, desdePedidoLbl, desdePedidoTip };
  }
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
    totTip: 'Días que estuvo o lleva en tránsito desde que salió hacia VZLA',
    desdePedido, desdePedidoLbl, desdePedidoTip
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
/* Qué parte del valor de los productos representa el envío. */
function porcentajeEnvio(e){
  const c = costoUsdt(e), v = valorEnvio(e);
  return (c !== null && v > 0) ? (c / v) * 100 : null;
}
function fmtPct(v){
  if (v === null || v === undefined || !isFinite(v)) return '—';
  return v.toLocaleString('es-VE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %';
}

function pagoHabilitado(e){
  if (!e || e.consolidadoEn) return false; // los incluidos no tienen pago propio
  const yaLlego = s => !!(s && (s.fechaCasillero || s.fechaEnvio || s.fechaEntrega));
  if (esEnvioConsolidado(e)){
    const fuentes = fuentesConsolidadas(e.id);
    return fuentes.length > 0 && fuentes.every(yaLlego);
  }
  return yaLlego(e);
}

function pagoBloqueHtml(e){
  const pagado = !!e.pagado;
  const cap = e.pagoCaptura || '';
  return `<div class="pago-bloque ${pagado ? 'pagado' : 'pendiente'}">
    <div class="pago-head">
      <div class="pago-title"><b>Pago del envío</b><small>${pagado ? 'Marcado como pagado' : 'Aún por pagar'}</small></div>
      <button type="button" class="pago-toggle ${pagado ? 'pagado' : 'pendiente'}" data-act="pago-toggle" data-id="${esc(e.id)}" title="${pagado ? 'Toca para volver a por pagar' : 'Toca para marcar como pagado'}">${pagado ? '✓ Pagado' : 'Por pagar'}</button>
    </div>
    <div class="fields pago-fields">
      <div class="field"><label>Número de referencia (opcional)</label>
        <input data-f="pagoReferencia" value="${esc(e.pagoReferencia || '')}" placeholder="Ej.: 0012345678" maxlength="120" spellcheck="false" autocomplete="off"></div>
      <div class="field pago-cap">
        <label>Captura del pago (opcional)</label>
        <div class="pago-cap-line">
          ${cap ? `<img class="pago-mini" src="${esc(cap)}" alt="Captura del pago">` : ''}
          <button type="button" class="btn sm" data-act="pago-captura" data-id="${esc(e.id)}">${cap ? 'Cambiar captura' : 'Adjuntar captura'}</button>
          ${cap ? `<button type="button" class="btn sm plain" data-act="pago-captura-quitar" data-id="${esc(e.id)}" title="Quitar captura de pago">Quitar</button>` : ''}
        </div>
      </div>
    </div>
  </div>`;
}

const ESTADOS_LLEGADA = [['', 'Sin verificar'], ['llego', 'Llegó'], ['no-llego', 'No llegó']];

function textoEnvioCorto(e){
  const c = costoUsdt(e);
  return c === null ? 'Envío —' : 'Envío ' + fmtUsd(c) + ' (' + fmtPct(porcentajeEnvio(e)) + ')';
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

function marketplaceHtml(valor){
  const p = casilleroPartes(valor || 'Sin registrar');
  return p.detalle
    ? `<b class="tie-n">${esc(p.nombre)}</b><span class="tie-d">${esc(p.detalle)}</span>`
    : esc(p.nombre);
}

function tiendasDeEnvio(e){
  const lista = esEnvioConsolidado(e)
    ? fuentesConsolidadas(e.id).map(s => s.tienda || 'Sin registrar')
    : [e.tienda || 'Sin registrar'];
  return [...new Set(lista)];
}

function casilleroNombres(){
  const deDir = (state.direcciones || [])
    .filter(d => d && d.nombre)
    .map(d => d.subtitulo ? d.nombre + ' (' + d.subtitulo + ')' : d.nombre);
  return deDir.length ? deDir : CASILLEROS;
}

function valoresCasillero(){
  const usados = enviosActivos().map(e => e.casillero || 'Sin registrar');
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
  // La barra de título nativa sigue al tema elegido (Windows/Linux).
  if (TAURI){
    try { Promise.resolve(TAURI.invoke('set_window_theme', { theme: t })).catch(() => {}); } catch(e) {}
  }
  const b = $('#themeBtn');
  if (b){ b.innerHTML = t === 'dark' ? ICON_SUN : ICON_MOON; b.title = t === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'; }
  document.querySelectorAll('[data-theme-set]').forEach(x => x.classList.toggle('dark', x.dataset.themeSet === t));
}
function toggleTheme(){ applyTheme(currentTheme() === 'dark' ? 'light' : 'dark'); }

/* ---------------- imágenes ---------------- */
function shrinkImage(file, maxLado, calidad){
  const limite = maxLado || imgMaxCfg;
  const q = calidad || 0.75;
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
          const scale = Math.min(1, limite / Math.max(w, h));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(w * scale));
          canvas.height = Math.max(1, Math.round(h * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', q));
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
  const hit = productoEditable(e, Number(parts[1]));
  return hit ? { e: hit.e, p: hit.p, i: hit.i } : null;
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

async function setPagoCaptura(id, file){
  const e = envioById(id);
  if (!e) return;
  try {
    // Un comprobante necesita más resolución que la miniatura de un producto.
    e.pagoCaptura = await shrinkImage(file, 1200, 0.82);
  } catch (err) {
    if (file.size <= 3 * 1024 * 1024) {
      try { e.pagoCaptura = await leerComoDataUrl(file); }
      catch (e2) { toast('No se pudo leer la captura'); return; }
    } else {
      toast('Captura no compatible o demasiado grande (' + Math.round(file.size / 1024) + ' KB)');
      return;
    }
  }
  registrarHist(e.id, 'Captura de pago adjuntada');
  save();
  refreshSheet();
  toast('Captura de pago adjuntada');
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
    case 'casillero': return st === 'En casillero';
    case 'transito': return st === 'En tránsito al casillero' || st === 'En tránsito a VZLA';
    case 'entregado': return st === 'Recibido en VZLA';
    case 'retrasado': return st === 'Retrasado';
    case 'sincas': return st === 'Sin casillero asignado';
    case 'prealerta': return !!e.prealertado;
    // sin tracking no se puede prealertar: esos no cuentan como pendientes
    case 'sinprealerta': return !!e.tracking && !e.prealertado;
    default: return true;
  }
}
function pasaFiltros(e){
  if (fEstado && statusOf(e) !== fEstado) return false;
  if (fPaquete){
    const r = PAQUETES_FILTROS.find(x => x.v === fPaquete);
    if (r){
      const n = (e.productos || []).length;
      if (n < r.min || n > r.max) return false;
    }
  }
  if (fDias){
    const n = diasTarjeta(e).n;
    if (fDias === 'sin') return n === null;
    const rangos = { '0-7':[0,7], '8-15':[8,15], '16-30':[16,30], '31-45':[31,45], '46+':[46, Infinity] };
    const r = rangos[fDias];
    if (!r) return true;
    if (n === null || n < r[0] || n > r[1]) return false;
  }
  return true;
}
function visible(){
  const q = query.trim().toLowerCase();
  let list = state.envios.filter(e => {
    if (e.eliminadoEn) return false;
    if (e.consolidadoEn) return false; // los incluidos viven dentro de su consolidado
    if (view === 'archivados') { if (!e.archivado) return false; }
    else if (e.archivado) return false;
    if (!tabMatch(e, tab)) return false;
    if (fCasillero && (e.casillero||'Sin registrar') !== fCasillero) return false;
    if (fTienda && !tiendasDeEnvio(e).includes(fTienda)) return false;
    if (!pasaFiltros(e)) return false;
    if (!q) return true;
    return textoBusquedaEnvio(e).includes(normalizarBusqueda(q));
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
    const universo = state.envios.filter(e => !e.eliminadoEn && !e.consolidadoEn && (view === 'archivados' ? e.archivado : !e.archivado));
    const n = t.id === 'all' ? universo.length : universo.filter(e => tabMatch(e,t.id)).length;
    return `<button class="tab ${tab===t.id?'on':''}" data-tab="${t.id}">
      ${t.label}<span class="badge${t.id==='all'?'':' '+t.tone}">${n}</span></button>`;
  }).join('');
}
function headFilter(id, options, active, title){
  return `<div class="fbtn ${active?'on':''}" title="${esc(title)}">${FUNNEL_ICON}${CHEV_ICON}
    <select id="${id}">${options}</select></div>`;
}
function etiquetaPaquete(v){
  if (v === '') return 'Paquete';
  const r = PAQUETES_FILTROS.find(x => x.v === v);
  return r ? (r.c || r.l) : 'Paquete';
}
function etiquetaDiaCorta(v){
  const d = DIAS_FILTROS.find(x => x.v === v);
  return d ? (d.c || d.l) : 'Días';
}
function renderHeadRow(list){
  const items = list || visible();
  const casOpts = ['<option value="">Todos los casilleros</option>']
    .concat(valoresCasillero().map(c => `<option value="${esc(c)}" ${fCasillero===c?'selected':''}>${esc(c)}</option>`)).join('');
  const tieOpts = ['<option value="">Todos los marketplaces</option>']
    .concat(valoresMarketplace().map(c => `<option value="${esc(c)}" ${fTienda===c?'selected':''}>${esc(c)}</option>`)).join('');
  const ordOpts = ORDENES.map(o => `<option value="${o.v}" ${orden===o.v?'selected':''}>${o.l}</option>`).join('');
  const estadoOpts = ['<option value="">Todos los estados</option>']
    .concat(Object.keys(STATUS).map(c => `<option value="${esc(c)}" ${fEstado===c?'selected':''}>${esc(c)}</option>`)).join('');
  const paqOpts = ['<option value="">Todos los paquetes</option>']
    .concat(PAQUETES_FILTROS.map(r => `<option value="${r.v}" ${fPaquete===r.v?'selected':''}>${esc(r.l)}</option>`)).join('');
  const diasOpts = ['<option value="">Todos los días</option>']
    .concat(DIAS_FILTROS.map(d => `<option value="${d.v}" ${fDias===d.v?'selected':''}>${esc(d.l)}</option>`)).join('');
  const allChk = items.length > 0 && items.every(e => checked.has(e.id));
  $('#listHead').innerHTML = `
    <div><input type="checkbox" id="chkAll" ${allChk?'checked':''}></div>
    <div class="th"><span class="th-lbl">Envío / Fecha</span>${headFilter('fOrden', ordOpts, orden!=='reciente', 'Ordenar')}</div>
    <div class="th"><span class="th-lbl">Tracking / Guía</span></div>
    <div class="th"><span class="th-lbl">Imágenes</span></div>
    <div class="th"><span class="th-lbl ${fCasillero?'act':''}" title="${esc(fCasillero||'Casillero')}">${esc(fCasillero || 'Casillero')}</span>${headFilter('fCasillero', casOpts, !!fCasillero, 'Filtrar por casillero')}</div>
    <div class="th"><span class="th-lbl ${fTienda?'act':''}" title="${esc(fTienda||'Marketplace')}">${esc(fTienda || 'Marketplace')}</span>${headFilter('fTienda', tieOpts, !!fTienda, 'Filtrar por tienda')}</div>
    <div class="th"><span class="th-lbl ${fEstado?'act':''}" title="${esc(fEstado || 'Estado')}">${esc(fEstado || 'Estado')}</span>${headFilter('fEstado', estadoOpts, !!fEstado, 'Filtrar por estado')}</div>
    <div class="th"><span class="th-lbl ${fPaquete!==''?'act':''}" title="${esc(fPaquete ? ((PAQUETES_FILTROS.find(r => r.v === fPaquete) || {}).l || 'Paquete') : 'Paquete')}">${esc(etiquetaPaquete(fPaquete))}</span>${headFilter('fPaquete', paqOpts, fPaquete!=='', 'Filtrar por cantidad de productos')}</div>
    <div class="th"><span class="th-lbl ${fDias?'act':''}" title="${esc(fDias ? (DIAS_FILTROS.find(d => d.v === fDias) || {}).l : 'Días')}">${esc(etiquetaDiaCorta(fDias))}</span>${headFilter('fDias', diasOpts, !!fDias, 'Filtrar por días')}</div>`;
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
const DIAS_FILTROS = [
  { v:'0-7', l:'0–7 días', c:'0–7 d' },
  { v:'8-15', l:'8–15 días', c:'8–15 d' },
  { v:'16-30', l:'16–30 días', c:'16–30 d' },
  { v:'31-45', l:'31–45 días', c:'31–45 d' },
  { v:'46+', l:'46 días o más', c:'46+ d' },
  { v:'sin', l:'Sin fecha' }
];
const PAQUETES_FILTROS = [
  { v:'sin', l:'Sin productos', c:'Sin prod.', min:0, max:0 },
  { v:'1-2', l:'1–2 productos', c:'1–2 prod.', min:1, max:2 },
  { v:'3-4', l:'3–4 productos', c:'3–4 prod.', min:3, max:4 },
  { v:'5-10', l:'5–10 productos', c:'5–10 prod.', min:5, max:10 },
  { v:'11+', l:'11 o más productos', c:'11+ prod.', min:11, max:Infinity }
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
  if (esEnvioConsolidado(e)){
    if (statusOf(e) === 'En tránsito a VZLA')
      return `<button class="qa" data-quick="entrega" data-id="${esc(e.id)}" title="Marcar hoy como recibido en VZLA">Marcar recibido</button>`;
    return '';
  }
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

const RECIBIDOS = ['En casillero', 'En tránsito a VZLA', 'Recibido en VZLA'];
const HITOS_ENVIO = [
  ['fechaPedido', 'Pedido'],
  ['fechaCasillero', 'Llegó al casillero'],
  ['fechaEnvio', 'Enviado a VZLA'],
  ['fechaEntrega', 'Recibido en VZLA']
];
function hitosRecorrido(e){
  if (esEnvioConsolidado(e)) return [['fechaEnvio', 'Enviado a VZLA'], ['fechaEntrega', 'Recibido en VZLA']];
  return HITOS_ENVIO;
}
/* Etapa a resaltar: la próxima fecha pendiente. Si ya se recibió, no hay etapa actual. */
function pasoActualRecorrido(e){
  if (e.fechaEntrega) return -1;
  return hitosRecorrido(e).findIndex(([f]) => !e[f]);
}
function recibido(e){ return RECIBIDOS.includes(statusOf(e)); }
function thumbsHtml(e){
  const imgs = (e.productos || []).filter(p => p.imagen).slice(0, 10);
  return imgs.map(p => `<img src="${p.imagen}" alt="" loading="lazy" decoding="async">`).join('');
}

function ordHtml(e){
  const esConsolidado = esEnvioConsolidado(e);
  const pre = !esConsolidado && e.tracking && !recibido(e) ? preBadge(e) : '';
  return `<div class="ord-top">
      <b>${esc(e.code || e.id)}</b>
      <div class="ord-badges">
        ${esConsolidado ? '' : (!e.tracking ? '<span class="trk none">sin tracking</span>' : pre)}
      </div>
    </div>
    <span>${fmtDate(e.fechaPedido)}</span>
    ${pre}`;
}

function cTrkHtml(e){
  const esConsolidado = esEnvioConsolidado(e);
  const consoCant = trackingsPaquete(e).length;
  const consoDest = e.consolidadoEn ? envioById(e.consolidadoEn) : null;
  const valorTrk = esConsolidado
    ? (e.guiaCasillero
      ? `<span class="trk guia-consolidado" title="Guía del casillero: ${esc(e.guiaCasillero)}"><span class="guia-lbl">Guía del casillero</span>${esc(e.guiaCasillero)}</span>`
      : `<span class="trk sin-guia" title="Este paquete consolidado todavía no tiene guía del casillero">Sin guía del casillero</span>`)
    : (e.tracking
      ? `<span class="trk" title="${esc(e.tracking)}">${esc(e.tracking)}</span>`
      : `<span class="trk none">sin tracking</span>`);
  return `${valorTrk}${e.tipo && e.tipo !== 'Sin definir'
    ? `<span class="tipo">${TIPO_ICONS[e.tipo] || ''}${esc(e.tipo)}</span>` : ''}${esConsolidado
    ? `<span class="consol-pill" title="Trackings del consolidado: ${esc(trackingsPaquete(e).join(' · '))}">Consolidado · ${consoCant}</span>` : ''}${e.consolidadoEn
    ? `<span class="consol-pill archived" title="Sus productos y trackings están en ${esc(consoDest ? consoDest.code : 'otro envío')}">Consolidado en ${esc(consoDest ? consoDest.code : 'otro envío')}</span>` : ''}`;
}

function rowHtml(e){
  const st = statusOf(e);
  const tone = STATUS[st] || 'gray';
  const prods = (e.productos||[]).length;
  const dCard = diasTarjeta(e);
  const isOpen = expanded.has(e.id);
  const isChk = checked.has(e.id);
  const diasB = dCard.n !== null ? (dCard.n + ' d') : '—';
  const tiendas = tiendasDeEnvio(e);
  const tiendaResumen = esEnvioConsolidado(e) && tiendas.length > 1
    ? `<b class="tie-n">${tiendas.length} tiendas</b>`
    : marketplaceHtml(tiendas[0] || 'Sin registrar');

  return `<div class="row-card tone-${tone} ${isOpen?'open':''}" data-id="${esc(e.id)}">
    <div class="row-main">
      <div class="c-chk"><input type="checkbox" data-chk="${esc(e.id)}" ${isChk?'checked':''}></div>
      <div class="ord">${ordHtml(e)}</div>
      <div class="c-trk">${cTrkHtml(e)}</div>
      <div class="c-imgs">${thumbsHtml(e)}</div>
      <div class="cell c-cas${e.casillero?"":" cell-empty"}" title="${esc(e.casillero||'Sin registrar')}">${casilleroHtml(e.casillero)}</div>
      <div class="cell c-tie${tiendas.length?"":" cell-empty"}" title="${esc(tiendas.join(' · ') || 'Sin registrar')}">${tiendaResumen}</div>
        <div class="c-est"><span class="pill st-pill ${tone}" data-cell="estado">${estadoPillHtml(st, tone)}</span>${accionRapida(e)}</div>
      <div class="pkg c-paq"><b data-cell="prods">${prods} producto${prods===1?'':'s'}</b><span data-cell="valor">${fmtUsd(valorEnvio(e))}</span><span class="pkg-pct" data-cell="pctEnvio" title="Costo de envío (USDT) y porcentaje del valor de los productos">${esc(textoEnvioCorto(e))}</span></div>
      <div class="dias c-dia" title="${esc(dCard.tip)}"><b data-cell="dias">${diasB}</b><span data-cell="diasLbl">${esc(dCard.label)}</span></div>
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
function migrarVolumenLocal(){
  let all = null;
  try { all = JSON.parse(localStorage.getItem(VOL_KEY) || '{}'); } catch (e) { return 0; }
  if (!all || typeof all !== 'object') return 0;
  let migradas = 0;
  for (const e of state.envios){
    if (e.volumenDetalle) continue;
    const c = all[e.id];
    if (c && num(e.volumen) > 0){ e.volumenDetalle = c; migradas++; }
  }
  // Ya vive dentro del envío y se sincroniza; no debe volver a leerse del
  // almacenamiento local de este equipo.
  try { localStorage.removeItem(VOL_KEY); } catch (e) {}
  return migradas;
}
function volLabel(e){
  const v = num(e.volumen);
  if (!(v > 0)) return { txt: 'Colocar medidas', has: false };
  const c = e.volumenDetalle;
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
  const c = e.volumenDetalle || {};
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
      e.volumen = null; e.volumenDetalle = null;
      registrarHist(e.id, 'Volumen quitado');
      save(); cerrarVolModal(); refreshSheet(); refreshRow(e.id);
      ofrecerDeshacer('Volumen quitado', snap);
      return;
    }
    if (ev.target.closest('#volAplicar')){
      const r = calc();
      if (!r.ok){ toast('Completa alto, largo y ancho'); return; }
      const snap = JSON.stringify(state);
      e.volumen = Math.round(r.m3 * 1e6) / 1e6;
      e.volumenDetalle = { a: r.a, l: r.l, w: r.w, u: r.u, mostrar: q('#volMostrar').value };
      registrarHist(e.id, 'Volumen guardado: ' + volLabel(e).txt);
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
  const st = statusOf(e), tone = STATUS[st] || 'gray';
  const vlab = volLabel(e);
  const prods = e.productos || [];
  const total = valorEnvio(e);
  const porc = porcentajeEnvio(e);
  const pasoActual = pasoActualRecorrido(e);
  const consoTrackings = trackingsPaquete(e);
  const consoDest = e.consolidadoEn ? envioById(e.consolidadoEn) : null;
  const fuentesConso = fuentesConsolidadas(e.id);
  const esConsolidado = (e.trackingsConsolidados || []).length > 0 || fuentesConso.length > 0;
  const hitos = hitosRecorrido(e);
  const faltanLlegada = esConsolidado ? faltanLlegadaConsolidado(e) : [];
  const consolidadoVinculado = esConsolidadoVinculado(e);
  const esIncluido = !!e.consolidadoEn;
  const tipoMostrado = esIncluido && consoDest ? (consoDest.tipo || 'Sin definir') : (e.tipo || 'Sin definir');
  const casillerosDistintos = esConsolidado ? fuentesCasilleroDistinto(e) : [];
  const casilleroDistintoHijo = esIncluido && consoDest && (e.casillero || 'Sin registrar') !== (consoDest.casillero || 'Sin registrar');
  const tituloProductos = esConsolidado
    ? (prods.length === 1 ? 'Producto del consolidado' : 'Productos del consolidado')
    : (prods.length === 1 ? 'Producto' : 'Productos');

  return `<div class="panel-inner" data-panel="${esc(e.id)}">
    <div class="pblk">
      <h4>${esConsolidado ? 'Envío consolidado' : 'Paquete'} <span class="pill st-pill ${tone} p-pill" data-pill-paquete>${estadoPillHtml(st, tone)}</span></h4>
      ${faltanLlegada.length ? `<div class="consol-wait" role="status">
        <b>Todavía falta que lleguen al casillero</b>
        <p>Puedes seguir editando el consolidado. Cuando lleguen, coloca la fecha en «Llegó al casillero» dentro de cada paquete pendiente.</p>
        <div class="wait-list consol-wait-list">${faltanLlegada.map(s => `<button type="button" class="wait-code" data-act="editar-consolidado" data-id="${esc(s.id)}" title="Abrir ${esc(s.code)}">${esc(s.code)}</button>`).join('')}</div>
      </div>` : ''}
      ${casillerosDistintos.length ? `<div class="consol-wait" role="alert">
        <b>Casillero distinto en paquetes incluidos</b>
        <p>El consolidado usa <b>${esc(e.casillero || 'Sin registrar')}</b>. Cambia el casillero aquí o en un paquete incluido para igualarlos en todos.</p>
        <div class="wait-list consol-wait-list">${casillerosDistintos.map(s => `<button type="button" class="wait-code" data-act="editar-consolidado" data-id="${esc(s.id)}" title="Abrir ${esc(s.code)}">${esc(s.code)} · ${esc(s.casillero || 'Sin registrar')}</button>`).join('')}</div>
        <button type="button" class="btn sm" style="margin-top:8px" data-act="igualar-casillero" data-id="${esc(e.id)}">Aplicar el casillero del consolidado a todos</button>
      </div>` : ''}
      ${e.consolidadoEn ? `<div class="consol-box enlazado">
        <div class="consol-box-h"><b>Incluido en el envío consolidado ${esc(consoDest ? consoDest.code : '')}</b></div>
        <div class="consol-hint">Edita aquí el tracking, el marketplace, tu guía del casillero, la llegada, los productos y las notas. El casillero se comparte con el consolidado; el tipo, las fechas de salida y recibo, y los costos se controlan allí.</div>
        <button type="button" class="btn sm" data-act="volver-consolidado" data-id="${esc(e.consolidadoEn)}">← Volver al consolidado</button>
      </div>` : ''}
      ${casilleroDistintoHijo ? `<div class="consol-wait" role="alert">
        <b>Casillero distinto</b>
        <p>Este paquete usa <b>${esc(e.casillero || 'Sin registrar')}</b>, pero el consolidado usa <b>${esc(consoDest.casillero || 'Sin registrar')}</b>. Cambia el casillero aquí o en el consolidado; se igualará en todos los paquetes incluidos.</p>
        <button type="button" class="btn sm" style="margin-top:8px" data-act="igualar-casillero" data-id="${esc(e.consolidadoEn)}">Usar el casillero del consolidado</button>
      </div>` : ''}
      ${esConsolidado ? `<div class="consol-box">
        <div class="consol-box-h"><b>Paquetes consolidados</b><span>${fuentesConso.length} paquete${fuentesConso.length === 1 ? '' : 's'} · ${consoTrackings.length} tracking${consoTrackings.length === 1 ? '' : 's'}</span></div>
        <div class="consol-chips">${consoTrackings.map(t => `<span class="consol-chip"><code>${esc(t)}</code></span>`).join('')}</div>
        ${fuentesConso.length ? `<div class="consol-fuentes">
          <div class="consol-subh">Paquetes incluidos</div>
          ${fuentesConso.map(s => {
            const sst = statusOf(s), stone = STATUS[sst] || 'gray';
            const scnt = (s.productos || []).length;
            const distinto = (s.casillero || 'Sin registrar') !== (e.casillero || 'Sin registrar');
            return `<div class="consol-fuente">
              <div class="consol-pk">
                <div class="consol-pk-top"><b>${esc(s.code)}</b><span class="pill st-pill ${stone} consol-pk-pill">${estadoPillHtml(sst, stone)}</span></div>
                <small class="consol-pk-trk">${esc(trackingsPaquete(s).join(' · ') || 'Sin tracking')}</small>
                <small class="consol-pk-meta">${fmtDate(s.fechaPedido)} · ${scnt} producto${scnt === 1 ? '' : 's'} · ${fmtUsd(valorEnvio(s))}</small>
                <small class="consol-pk-meta">${esc(s.casillero || 'Sin registrar')} · ${esc(s.tienda || 'Sin registrar')}</small>
                ${distinto ? `<small class="consol-pk-warn">Casillero distinto al del consolidado</small>` : ''}
                <small class="consol-pk-meta">${s.fechaCasillero ? 'Llegó al casillero ' + fmtDate(s.fechaCasillero) : 'Aún no ha llegado al casillero'}</small>
              </div>
              <span class="consol-acciones">
                ${puedeAbrirParcels(s) ? `<button type="button" class="btn sm" data-act="rastrear" data-id="${esc(s.id)}" title="Consultar ${esc(s.tracking)} en ParcelsApp">ParcelsApp ↗</button>` : ''}
                <button type="button" class="btn sm" data-act="editar-consolidado" data-id="${esc(s.id)}" title="Editar este paquete incluido">Editar</button>
                <button type="button" class="btn sm" data-act="desconsolidar" data-id="${esc(e.id)}" data-src="${esc(s.id)}" title="Quitar este paquete de la consolidación">Quitar</button>
              </span>
            </div>`;
          }).join('')}
        </div>` : ''}
      </div>` : ''}
      <div class="fields">
        ${!esConsolidado ? `<div class="field f-wide"><label>Tracking</label>
          <div class="tracking-line">
            <input class="mono" data-f="tracking" value="${esc(e.tracking||'')}" placeholder="Número de guía del courier" spellcheck="false" autocomplete="off">
            ${puedeAbrirParcels(e) ? `<button type="button" class="btn sm parcels-btn" data-act="rastrear" data-id="${esc(e.id)}" title="Abrir este tracking en ParcelsApp">Rastrear en ParcelsApp ↗</button>` : ''}
          </div>
          <div class="aviso" data-trk-warn></div></div>` : ''}
        <div class="field f-wide"><label>Guía del casillero</label>
          <input class="mono" data-f="guiaCasillero" value="${esc(e.guiaCasillero||'')}" placeholder="Número de guía del casillero" spellcheck="false" autocomplete="off"></div>
        <div class="field"><label>Casillero</label>
          <select data-f="casillero">${casilleroOpciones(e.casillero).map(c => `<option ${c===e.casillero?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
        ${esConsolidado ? '' : `<div class="field"><label>Marketplace</label>
          <select data-f="tienda">${marketplaceOpciones(e.tienda).map(c => `<option ${c===e.tienda?'selected':''}>${esc(c)}</option>`).join('')}</select></div>`}
        <div class="field"><label>Tipo de envío</label>
          <select data-f="tipo"${esIncluido ? ' disabled aria-disabled="true" title="Se define en el envío consolidado"' : ''}>${TIPOS.map(c => `<option ${c===tipoMostrado?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
        <div class="field"><label>Peso (kg)</label>
          <input type="number" step="0.01" min="0" data-f="peso" value="${e.peso ?? ''}" placeholder="0.00"></div>
        <div class="field"><label>Volumen</label>
          <button type="button" class="vol-btn${vlab.has ? ' has' : ''}" data-vol="${esc(e.id)}" title="Alto × largo × ancho">
            <span>${esc(vlab.txt)}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
          </button></div>
      </div>
      ${esConsolidado ? `<div class="consol-hint">Peso y volumen se suman de los paquetes como estimación. Puedes cambiarlos por los valores reales.</div>` : ''}
    </div>

    <div class="pblk">
      <h4>Recorrido</h4>
      <div class="recorrido" role="group" aria-label="Etapas del envío">
        ${hitos.map(([f, etiqueta], i) => {
          const fechaBloqueada = esIncluido && (f === 'fechaEnvio' || f === 'fechaEntrega');
          const valorFecha = fechaBloqueada && consoDest ? (consoDest[f] || '') : (e[f] || '');
          return `
          <div class="hito ${valorFecha ? 'hecho' : ''} ${i === pasoActual ? 'actual' : ''}" data-hito="${f}"${i === pasoActual ? ' aria-current="step"' : ''}>
            <div class="hline"><i>${valorFecha ? CHECK_ICON : i + 1}</i></div>
            <div class="hlbl">${etiqueta}</div>
            <div class="hdate">
              <input type="date" data-f="${f}" value="${esc(valorFecha)}"${fechaBloqueada ? ' disabled aria-disabled="true" title="Se define en el envío consolidado"' : ''}>
              ${fechaBloqueada ? '' : `<button type="button" class="hbtn" data-hoy="${f}" title="Poner la fecha de hoy">Hoy</button>`}
            </div>
          </div>`;
        }).join('')}
      </div>
      <div class="stats">
        ${esConsolidado
          ? `<div class="stat" title="${esc(fd.totTip)}"><b data-s="dTot">${fd.tot ?? '—'}</b><small data-s="dTotLbl">${esc(fd.totLbl)}</small></div>`
          : `<div class="stat" title="${esc(fd.casTip)}"><b data-s="dCas">${fd.cas ?? '—'}</b><small data-s="dCasLbl">${esc(fd.casLbl)}</small></div>
             <div class="stat" title="${esc(fd.espTip)}"><b data-s="dEsp">${fd.esp ?? '—'}</b><small data-s="dEspLbl">${esc(fd.espLbl)}</small></div>
             <div class="stat" title="${esc(fd.totTip)}"><b data-s="dTot">${fd.tot ?? '—'}</b><small data-s="dTotLbl">${esc(fd.totLbl)}</small></div>`}
        <div class="stat" title="${esc(fd.desdePedidoTip)}"><b data-s="dDesdePedido">${fd.desdePedido ?? '—'}</b><small data-s="dDesdePedidoLbl">${esc(fd.desdePedidoLbl)}</small></div>
      </div>
      ${esIncluido ? `<div class="consol-hint">Enviado a VZLA y Recibido en VZLA se toman del envío consolidado.</div>` : ''}
      <div class="aviso" data-warn></div>
    </div>

    <div class="sec">
      <div class="sec-h">
        <h4>${tituloProductos}</h4>
        <span class="sec-tools">
          ${esConsolidado ? `<span class="edit-hint">Se editan aquí o en su paquete incluido</span>` : ''}
          <button class="btn sm dark" data-act="add" data-id="${esc(e.id)}">+ Añadir</button>
        </span>
      </div>
      <div class="ph"><span></span><span>Descripción</span><span>USDT</span><span></span><span></span></div>
      <div data-prods="${esc(e.id)}">
        ${prods.length ? prods.map((p,i) => {
          const key = e.id + ':' + i;
          const origenP = esConsolidado ? fuenteDeProductoConsolidado(e, p) : null;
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
            <div class="prod-meta">
              <label>Venta unit. (USDT)
                <input class="num" data-pf="venta" type="number" step="0.01" min="0" value="${p.venta ?? ''}" placeholder="0.00">
              </label>
              ${esIncluido ? '' : `<span>Flete: <b data-pc="flete">—</b></span>
              <span>Costo real: <b data-pc="costo">—</b></span>
              <span>Ganancia: <b data-pc="gan">—</b></span>`}
            </div>
            ${e.fechaEntrega ? `<div class="prod-verif" role="group" aria-label="Verificación de llegada del producto">
              <span class="pv-lbl">Verificación</span>
              ${ESTADOS_LLEGADA.map(([v, lbl]) => `<button type="button" class="pvbtn ${v === 'llego' ? 'si' : v === 'no-llego' ? 'no' : 'sin'} ${(p.estadoLlegada || '') === v ? 'on' : ''}" data-verif-prod="${i}" data-verif-val="${v}" aria-pressed="${(p.estadoLlegada || '') === v}">${lbl}</button>`).join('')}
            </div>` : ''}
            ${origenP ? `<div class="prod-track"><span class="pt-code">${esc(origenP.e.code)}</span><span>Tracking: <b>${esc(trackingsPaquete(origenP.e).join(' · ') || 'Sin tracking')}</b></span></div>` : ''}
          </div>`;
        }).join('') : `<div style="padding:14px 2px;color:var(--faint);font-size:13px">Sin productos cargados.</div>`}
      </div>
      <div class="ptotal"><span>Total en productos (USDT)</span><b data-s="total">${fmtUsd(total)}</b></div>
    </div>

    ${esIncluido ? '' : `<div class="sec costos-sec">
      <div class="sec-h">
        <h4>Costo de envío</h4>
        <button class="btn sm" data-act="traertas" data-id="${esc(e.id)}" title="Si la fecha cae sábado o domingo, se usan las tasas del lunes siguiente">Traer tasas del día</button>
      </div>
      <div class="fields">
        <div class="field"><label>Costo de envío ($ BCV)</label>
          <input type="number" step="0.01" min="0" data-f="costoUsd" value="${e.costoUsd ?? ''}" placeholder="0.00"></div>
        <div class="field"><label>Fecha de la tasa</label>
          <input type="date" data-f="fechaTasa" value="${esc(e.fechaTasa || e.fechaCasillero || '')}"></div>
        <div class="field"><label>Tasa BCV</label>
          <input type="number" step="0.01" min="0" data-f="tasaBcv" value="${e.tasaBcv == null ? '' : num(e.tasaBcv).toFixed(2)}" placeholder="0.00"></div>
        <div class="field"><label>Tasa USDT</label>
          <input type="number" step="0.01" min="0" data-f="tasaUsdt" value="${e.tasaUsdt == null ? '' : num(e.tasaUsdt).toFixed(2)}" placeholder="0.00"></div>
      </div>
      <div class="stats cost-stats">
        <div class="stat money"><b data-s="cBs">${cBs!==null?fmtBs(cBs):'—'}</b><small>Costo en bolívares</small></div>
        <div class="stat money"><b data-s="cUsdt">${cU!==null?fmtUsd(cU):'—'}</b><small>Costo en USDT</small></div>
        <div class="stat money" title="Porcentaje del costo de envío respecto al valor de los productos"><b data-s="porcEnvio">${fmtPct(porc)}</b><small>Envío = % del valor de productos</small></div>
      </div>
      <div class="ptotal"><span>Total de envío (USDT)</span><b data-s="totalEnvio">${cU!==null ? fmtUsd(cU) : '—'}</b></div>
      <div class="ptotal"><span>Costo total real (productos + envío)</span><b data-s="totalReal">${fmtUsd(total + (cU || 0))}</b></div>
      <div class="ptotal"><span>Ganancia estimada (según venta)</span><b data-s="ganancia">${
        prods.some(p => num(p.venta) > 0) ? fmtUsd(gananciaEnvio(e)) : '—'}</b></div>
      ${pagoHabilitado(e) ? pagoBloqueHtml(e) : ''}
    </div>`}

    ${historialCfg.visible !== false ? `<div class="sec">
      <div class="sec-h"><h4>Historial</h4></div>
      <div data-hist="${esc(e.id)}">${historialItemsHtml(e.id)}</div>
    </div>` : ''}

    <div class="sec">
      <div class="sec-h"><h4>Notas</h4></div>
      <div class="field">
        <textarea data-f="notas" placeholder="Tracking alterno, incidencias, otros detalles…">${esc(e.notas||'')}</textarea>
      </div>
    </div>

    <div class="p-actions">
      ${!esConsolidado ? ((!e.tracking && !e.prealertado)
        ? `<button class="btn sm" data-pre="${esc(e.id)}" disabled title="Añade el tracking para poder prealertar">Marcar prealerta</button>`
        : `<button class="btn sm ${e.prealertado?'':'dark'}" data-pre="${esc(e.id)}">${e.prealertado ? 'Prealertado · quitar' : 'Marcar prealerta'}</button>`) : ''}
      ${!esConsolidado && !e.consolidadoEn ? `<button class="btn sm" data-act="consolidar" data-id="${esc(e.id)}">Consolidar envíos</button>` : ''}
      <div style="flex:1"></div>
      ${duplicarCfg && !e.consolidadoEn ? `<button class="btn sm" data-act="dup" data-id="${esc(e.id)}">Duplicar</button>` : ''}
      ${!e.consolidadoEn ? `<button class="btn sm danger" data-act="delenv" data-id="${esc(e.id)}">Eliminar envío</button>` : ''}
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
  actualizarBotonFiltros();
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
    const sel = enviosActivos().filter(e => checked.has(e.id));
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

/* ---------------- filtros del teléfono ---------------- */
function filtrosActivosCantidad(){
  let n = 0;
  if (tab !== 'all') n++;
  if (fCasillero) n++;
  if (fTienda) n++;
  if (fEstado) n++;
  if (fPaquete !== '') n++;
  if (fDias) n++;
  if (query.trim()) n++;
  return n;
}
function actualizarBotonFiltros(){
  const b = document.getElementById('filtrosBtn'); if (!b) return;
  const n = filtrosActivosCantidad();
  const c = document.getElementById('filtrosCount');
  if (c){ c.textContent = String(n); c.hidden = n === 0; }
  b.classList.toggle('con-filtros', n > 0);
  const ov = document.getElementById('filtrosOverlay');
  b.setAttribute('aria-expanded', ov && ov.classList.contains('on') ? 'true' : 'false');
}
function renderFiltrosMovil(){
  const host = document.getElementById('filtrosBody'); if (!host) return;
  const universo = state.envios.filter(e => !e.eliminadoEn && !e.consolidadoEn && (view === 'archivados' ? e.archivado : !e.archivado));
  const chips = TABS.map(t => {
    const n = t.id === 'all' ? universo.length : universo.filter(e => tabMatch(e, t.id)).length;
    return `<button type="button" class="fchip ${tab===t.id?'on':''}" data-mftab="${t.id}">${t.label}<span class="mf-count">${n}</span></button>`;
  }).join('');
  const casOpts = ['<option value="">Todos los casilleros</option>']
    .concat(valoresCasillero().map(c => `<option value="${esc(c)}" ${fCasillero===c?'selected':''}>${esc(c)}</option>`)).join('');
  const tieOpts = ['<option value="">Todos los marketplaces</option>']
    .concat(valoresMarketplace().map(c => `<option value="${esc(c)}" ${fTienda===c?'selected':''}>${esc(c)}</option>`)).join('');
  const estadoOpts = ['<option value="">Todos los estados</option>']
    .concat(Object.keys(STATUS).map(c => `<option value="${esc(c)}" ${fEstado===c?'selected':''}>${esc(c)}</option>`)).join('');
  const paqOpts = ['<option value="">Todos los paquetes</option>']
    .concat(PAQUETES_FILTROS.map(r => `<option value="${r.v}" ${fPaquete===r.v?'selected':''}>${esc(r.l)}</option>`)).join('');
  const diasOpts = ['<option value="">Todos los días</option>']
    .concat(DIAS_FILTROS.map(d => `<option value="${d.v}" ${fDias===d.v?'selected':''}>${esc(d.l)}</option>`)).join('');
  const ordOpts = ORDENES.map(o => `<option value="${o.v}" ${orden===o.v?'selected':''}>${o.l}</option>`).join('');
  host.innerHTML = `<div class="fgroup"><h4>Etapa</h4><div class="fchips">${chips}</div></div>
    <div class="fgrid">
      <label>Casillero<select id="mfCasillero">${casOpts}</select></label>
      <label>Marketplace<select id="mfTienda">${tieOpts}</select></label>
      <label>Estado<select id="mfEstado">${estadoOpts}</select></label>
      <label>Paquetes<select id="mfPaquete">${paqOpts}</select></label>
      <label>Días<select id="mfDias">${diasOpts}</select></label>
      <label>Ordenar por<select id="mfOrden">${ordOpts}</select></label>
    </div>`;
}
function abrirFiltrosMovil(){
  const ov = document.getElementById('filtrosOverlay'); if (!ov) return;
  mostrarCabecera();
  const sc = document.querySelector('.list-scroll');
  if (sc) ultimoScrollY = sc.scrollTop;
  renderFiltrosMovil();
  ov.classList.add('on');
  actualizarBotonFiltros();
  marcarAtrasNativo();
}
function cerrarFiltrosMovil(){
  const ov = document.getElementById('filtrosOverlay'); if (!ov) return;
  ov.classList.remove('on');
  const sc = document.querySelector('.list-scroll');
  if (sc) ultimoScrollY = sc.scrollTop;
  actualizarBotonFiltros();
  marcarAtrasNativo();
}
(function inicializarFiltrosMovil(){
  const btn = document.getElementById('filtrosBtn');
  const ov = document.getElementById('filtrosOverlay');
  if (!btn || !ov) return;
  btn.addEventListener('click', abrirFiltrosMovil);
  ov.addEventListener('click', ev => { if (ev.target === ov) cerrarFiltrosMovil(); });
  document.getElementById('filtrosCerrar').addEventListener('click', cerrarFiltrosMovil);
  document.getElementById('filtrosAplicar').addEventListener('click', cerrarFiltrosMovil);
  document.getElementById('filtrosLimpiar').addEventListener('click', () => {
    tab = 'all'; fCasillero = ''; fTienda = ''; fEstado = ''; fPaquete = ''; fDias = ''; orden = 'reciente'; query = '';
    const q = $('#q'); if (q) q.value = '';
    document.body.classList.remove('buscar-abierto');
    renderTabs(); renderRows(); renderFiltrosMovil(); actualizarBotonFiltros();
  });
  const host = document.getElementById('filtrosBody');
  host.addEventListener('click', ev => {
    const chip = ev.target.closest('[data-mftab]'); if (!chip) return;
    tab = chip.dataset.mftab;
    host.querySelectorAll('[data-mftab]').forEach(el => el.classList.toggle('on', el.dataset.mftab === tab));
    renderTabs(); renderRows(); actualizarBotonFiltros();
  });
  host.addEventListener('change', ev => {
    const t = ev.target;
    if (t.id === 'mfCasillero') fCasillero = t.value;
    else if (t.id === 'mfTienda') fTienda = t.value;
    else if (t.id === 'mfEstado') fEstado = t.value;
    else if (t.id === 'mfPaquete') fPaquete = t.value;
    else if (t.id === 'mfDias') fDias = t.value;
    else if (t.id === 'mfOrden') orden = t.value;
    else return;
    renderTabs(); renderRows(); actualizarBotonFiltros();
  });
})();

/* ---------------- encabezado que se esconde al bajar (Android) ---------------- */
let ultimoScrollY = 0;
let scrollCabeceraRaf = 0;
let cabeceraOculta = false;
function mostrarCabecera(){
  cabeceraOculta = false;
  document.documentElement.classList.remove('cabecera-oculta');
}
function reiniciarCabeceraScroll(){
  mostrarCabecera();
  const sc = document.querySelector('.list-scroll');
  ultimoScrollY = sc ? sc.scrollTop : 0;
}
function sincronizarAltoCabecera(){
  const h = document.querySelector('.page-head'); if (!h) return;
  const alto = Math.round(h.getBoundingClientRect().height * 10) / 10;
  if (alto > 0) document.documentElement.style.setProperty('--cabecera-alto', alto + 'px');
}
function actualizarCabeceraPorScroll(){
  scrollCabeceraRaf = 0;
  const sc = document.querySelector('.list-scroll'); if (!sc) return;
  if (!document.documentElement.classList.contains('android') ||
      !window.matchMedia('(max-width:780px)').matches ||
      document.body.classList.contains('buscar-abierto') ||
      sheetId || document.querySelector('.filtros-overlay.on')) return;
  const y = sc.scrollTop, dy = y - ultimoScrollY;
  if (y <= 12){ ultimoScrollY = y; mostrarCabecera(); return; }
  if (dy > 6){
    ultimoScrollY = y;
    cabeceraOculta = true;
    document.documentElement.classList.add('cabecera-oculta');
  } else if (dy < -6){
    ultimoScrollY = y;
    mostrarCabecera();
  }
}
(function inicializarCabeceraScroll(){
  if (typeof window === 'undefined' || !window.addEventListener) return;
  const sc = document.querySelector('.list-scroll'); if (!sc) return;
  sc.addEventListener('scroll', () => {
    if (scrollCabeceraRaf) return;
    scrollCabeceraRaf = requestAnimationFrame(actualizarCabeceraPorScroll);
  }, { passive: true });
  sincronizarAltoCabecera();
  if (typeof ResizeObserver !== 'undefined'){
    try { new ResizeObserver(sincronizarAltoCabecera).observe(document.querySelector('.page-head')); } catch (e) {}
  }
  window.addEventListener('resize', () => {
    mostrarCabecera();
    sincronizarAltoCabecera();
    ultimoScrollY = sc.scrollTop;
  });
})();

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
function promedioDias(arr){
  if (!arr.length) return null;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}
function fmtPromedioDias(v){
  if (v == null) return '—';
  return (Math.round(v * 10) / 10).toLocaleString('es-VE', { maximumFractionDigits: 1 }) + ' d';
}
function resumenDatos(lista){
  const activos = (lista || enviosActivos()).slice();
  const total = activos.reduce((a,e) => a + valorEnvio(e), 0);
  const enCas = activos.filter(e => statusOf(e) === 'En casillero');
  const valCas = enCas.reduce((a,e) => a + valorEnvio(e), 0);
  const prods = activos.reduce((a,e) => a + (e.productos||[]).length, 0);
  const fleteUsd = activos.reduce((a,e) => a + (num(e.costoUsd) || 0), 0);
  const fleteUsdt = activos.reduce((a,e) => a + (costoUsdt(e) || 0), 0);
  const conCosto = activos.filter(e => num(e.costoUsd) > 0).length;
  const ventas = activos.reduce((a,e) => a + (e.productos||[]).reduce((x,p) => x + ventaTotalProducto(p), 0), 0);
  const ganancia = activos.reduce((a,e) => a + gananciaEnvio(e), 0);
  const etapas = { p_c: [], c_v: [], v_k: [], p_k: [] };
  const byMes = {}, byCas = {}, byMk = {}, byEstado = {};
  for (const e of activos){
    const p = dparse(e.fechaPedido), c = dparse(e.fechaCasillero), v = dparse(e.fechaEnvio), k = dparse(e.fechaEntrega);
    const esCon = esEnvioConsolidado(e);
    if (!esCon && p && c) etapas.p_c.push(daysBetween(p, c));
    if (!esCon && c && v) etapas.c_v.push(daysBetween(c, v));
    if (v && k) etapas.v_k.push(daysBetween(v, k));
    if (!esCon && p && k) etapas.p_k.push(daysBetween(p, k));
    const mes = (e.fechaPedido || '').slice(0, 7) || 'Sin fecha';
    const m = byMes[mes] || (byMes[mes] = { n:0, productos:0, valor:0, flete:0 });
    m.n++; m.productos += (e.productos||[]).length; m.valor += valorEnvio(e); m.flete += (costoUsdt(e) || 0);
    const kc = e.casillero || 'Sin registrar';
    const cm = byCas[kc] || (byCas[kc] = { n:0, valor:0, flete:0, dias:[] });
    cm.n++; cm.valor += valorEnvio(e); cm.flete += (costoUsdt(e) || 0);
    const dc = diasCasillero(e); if (dc != null) cm.dias.push(dc);
    const km = esEnvioConsolidado(e) ? (tiendasDeEnvio(e).join(' + ') || 'Sin registrar') : (e.tienda || 'Sin registrar');
    const mm = byMk[km] || (byMk[km] = { n:0, valor:0, flete:0 });
    mm.n++; mm.valor += valorEnvio(e); mm.flete += (costoUsdt(e) || 0);
    const st = statusOf(e); byEstado[st] = (byEstado[st] || 0) + 1;
  }
  const umbralAtasco = umbralesCfg.atasco;
  const atascados = activos
    .filter(e => statusOf(e) !== 'Recibido en VZLA')
    .map(e => {
      const ult = esEnvioConsolidado(e)
        ? e.fechaEnvio
        : [e.fechaPedido, e.fechaCasillero, e.fechaEnvio].filter(Boolean).sort().pop();
      const dias = ult ? daysBetween(dparse(ult), today()) : null;
      return { e, dias };
    })
    .filter(x => x.dias != null && x.dias >= umbralAtasco)
    .sort((a, b) => b.dias - a.dias);
  return {
    activos, total, enCas, valCas, prods, fleteUsd, fleteUsdt,
    totalReal: total + fleteUsdt, conCosto, ventas, ganancia,
    promedios: {
      pedidoCasillero: promedioDias(etapas.p_c),
      casilleroEnvio: promedioDias(etapas.c_v),
      envioEntrega: promedioDias(etapas.v_k),
      total: promedioDias(etapas.p_k)
    },
    byMes, byCas, byMk, byEstado, atascados, umbralAtasco
  };
}
function renderResumen(){
  const R = resumenDatos();
  $('#kpiGrid').innerHTML = `
    <div class="kpi"><small>Total comprado</small><b>${fmtUsd(R.total)}</b><i>${R.prods} productos</i></div>
    <div class="kpi"><small>En casillero</small><b>${fmtUsd(R.valCas)}</b><i>${R.enCas.length} envíos esperando</i></div>
    <div class="kpi"><small>Costo de envío ($ BCV)</small><b>${fmtUsd(R.fleteUsd)}</b><i>${R.conCosto} envíos con costo</i></div>
    <div class="kpi"><small>Costo de envío (USDT)</small><b>${fmtUsd(R.fleteUsdt)}</b><i>según la tasa de cada envío</i></div>
    <div class="kpi"><small>Costo total real</small><b>${fmtUsd(R.totalReal)}</b><i>productos + envío (USDT)</i></div>
    <div class="kpi"><small>Ganancia estimada</small><b>${fmtUsd(R.ganancia)}</b><i>${R.ventas > 0 ? 'ventas ' + fmtUsd(R.ventas) : 'sin precios de venta'}</i></div>`;

  const donutItems = Object.entries(R.byCas)
    .map(([k, v], i) => ({ label: k, value: v.n, color: colorCasillero(k, i) }))
    .sort((a, b) => b.value - a.value);
  const totalEnvios = donutItems.reduce((a, b) => a + b.value, 0);
  const dHost = $('#donutCasillero');
  if (dHost) dHost.innerHTML = donutHtml(donutItems, totalEnvios, 'Total');
  const lHost = $('#legendCasillero');
  if (lHost) lHost.innerHTML = donutItems.map(it =>
    `<div class="lg"><i style="background:${it.color}"></i><span>${esc(it.label)}</span><b>${it.value}</b></div>`).join('');

  const byCas = $('#byCasillero');
  if (byCas) byCas.innerHTML = bars(Object.entries(R.byCas).sort((a,b)=>b[1].valor-a[1].valor)
    .map(([k,v]) => ({ label: k + '  ·  ' + v.n + ' envíos', value: v.valor })));
  const byEstado = $('#byEstado');
  if (byEstado) byEstado.innerHTML = bars(Object.entries(R.byEstado).sort((a,b)=>b[1]-a[1])
    .map(([k,n]) => ({ label: k, value: n, display: String(n) })));
  const anios = {};
  for (const e of R.activos){
    const y = (e.fechaPedido||'').slice(0,4) || '—';
    anios[y] = (anios[y]||0) + valorEnvio(e);
  }
  const byAnio = $('#byAnio');
  if (byAnio) byAnio.innerHTML = bars(Object.entries(anios).sort().map(([k,v]) => ({ label: k, value: v })));

  const prom = $('#promedios');
  if (prom) prom.innerHTML = `
    <div class="stat"><b>${fmtPromedioDias(R.promedios.pedidoCasillero)}</b><small>Pedido → casillero</small></div>
    <div class="stat"><b>${fmtPromedioDias(R.promedios.casilleroEnvio)}</b><small>Casillero → envío</small></div>
    <div class="stat"><b>${fmtPromedioDias(R.promedios.envioEntrega)}</b><small>Envío → entrega</small></div>
    <div class="stat"><b>${fmtPromedioDias(R.promedios.total)}</b><small>Total pedido → recibido</small></div>`;

  const byMes = $('#byMes');
  if (byMes) byMes.innerHTML = bars(Object.entries(R.byMes).sort((a,b)=>a[0].localeCompare(b[0]))
    .map(([k,v]) => ({ label: k + '  ·  ' + v.n + ' envíos', value: v.valor + v.flete })));

  const byMk = $('#byMarketplace');
  if (byMk) byMk.innerHTML = bars(Object.entries(R.byMk).sort((a,b)=>b[1].valor-a[1].valor).slice(0, 8)
    .map(([k,v]) => ({ label: k + '  ·  ' + v.n + ' envíos', value: v.valor })));

  const comp = $('#compCasillero');
  if (comp){
    const filas = Object.entries(R.byCas).sort((a,b)=>b[1].valor-a[1].valor);
    comp.innerHTML = filas.length ? `<table class="tabla"><thead><tr><th>Casillero</th><th>Envíos</th><th>Valor</th><th>Flete USDT</th><th>Días prom.</th></tr></thead><tbody>${
      filas.map(([k,v]) => `<tr><td>${esc(k)}</td><td>${v.n}</td><td>${fmtUsd(v.valor)}</td><td>${fmtUsd(v.flete)}</td><td>${fmtPromedioDias(promedioDias(v.dias))}</td></tr>`).join('')
    }</tbody></table>` : '<div class="vacio-lista">Sin datos.</div>';
  }

  const at = $('#atascados');
  if (at){
    const atTitle = $('#atascadosTitulo');
    if (atTitle) atTitle.textContent = 'Envíos atascados (+' + R.umbralAtasco + ' días sin movimiento)';
    at.innerHTML = R.atascados.length ? R.atascados.slice(0, 12).map(x => `
      <div class="lista-item">
        <div class="li-txt"><b>${esc(x.e.code || x.e.id)} · ${esc(esEnvioConsolidado(x.e) ? (x.e.guiaCasillero ? 'Guía ' + x.e.guiaCasillero : 'Sin guía del casillero') : (x.e.tracking || 'sin tracking'))}</b>
          <span>${esc(statusOf(x.e))} · ${esc(x.e.casillero || 'Sin registrar')} · ${x.dias} d sin movimiento</span></div>
        <button class="btn sm" data-abrir-envio="${esc(x.e.id)}">Abrir</button>
      </div>`).join('') + (R.atascados.length > 12 ? `<div class="vacio-lista">+${R.atascados.length - 12} más</div>` : '')
      : `<div class="vacio-lista">Sin envíos con más de ${R.umbralAtasco} días sin movimiento.</div>`;
  }
}

function renderAjustes(){
  const activos = enviosActivos();
  const papelera = enviosPapelera();
  const prods = activos.reduce((a,e) => a + (e.productos||[]).length, 0);
  const conImg = activos.reduce((a,e) => a + (e.productos||[]).filter(p => p.imagen).length, 0);
  const preal = activos.filter(e => e.prealertado).length;
  const ajCount = $('#ajCount'); if (ajCount) ajCount.textContent = activos.length + ' envíos';
  const ajInfo = $('#ajInfo');
  if (ajInfo) ajInfo.textContent = `${activos.length} envíos · ${prods} productos · ${conImg} con imagen · ${preal} prealertados · ${papelera.length} en papelera.`;
  pintarAjustes();
  syncLoad();
}

/* ---------------- ajustes: recordatorios, reparto, copias, papelera ---------------- */

function pintarAjustes(){
  const val = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  const chk = (id, v) => { const el = document.getElementById(id); if (el) el.checked = !!v; };
  chk('avOn', avisosCfg.activo);
  val('avDias', avisosCfg.dias);
  chk('avSinTracking', avisosCfg.sinTracking !== false);
  chk('avSinPrealerta', avisosCfg.sinPrealerta !== false);
  chk('avEnCasillero', avisosCfg.enCasillero !== false);
  const avHora = document.getElementById('avHora');
  if (avHora && !avHora.options.length){
    avHora.innerHTML = Array.from({ length: 24 }, (_, h) => `<option value="${h}">${String(h).padStart(2, '0')}:00</option>`).join('');
  }
  val('avHora', avisosCfg.hora);
  val('reparto', repartoFleteCfg);
  chk('bkAuto', backupCfg.auto);
  val('bkKeep', backupCfg.keep);
  val('bkCada', backupCfg.cadaDias || 1);
  val('papDias', papeleraCfg.dias);
  chk('histOn', historialCfg.visible !== false);
  chk('dupOn', duplicarCfg);
  val('sy_poll', String(syncPollCfg));
  val('umbRetraso', umbralesCfg.retraso);
  val('umbAtasco', umbralesCfg.atasco);
  val('imgMax', String(imgMaxCfg));
  pintarPapelera();
  cargarBackups();
}

function pintarPapelera(){
  const host = document.getElementById('papList'); if (!host) return;
  const arr = enviosPapelera().sort((a, b) => String(b.eliminadoEn).localeCompare(String(a.eliminadoEn)));
  const cnt = document.getElementById('papCount');
  if (cnt) cnt.textContent = arr.length ? arr.length + ' envío(s)' : 'vacía';
  if (!arr.length){ host.innerHTML = '<div class="vacio-lista">La papelera está vacía.</div>'; return; }
  host.innerHTML = arr.map(e => `<div class="lista-item"><div class="li-txt">
      <b>${esc(e.code || e.id)} · ${esc(esEnvioConsolidado(e) ? (e.guiaCasillero ? 'Guía ' + e.guiaCasillero : 'Sin guía del casillero') : (e.tracking || 'sin tracking'))}</b>
      <span>${esc(e.casillero || 'Sin registrar')} · en papelera desde ${esc(fmtTimestamp(e.eliminadoEn))}</span></div>
      <div class="li-actions">
        <button class="btn sm" data-restaurar="${esc(e.id)}">Restaurar</button>
        <button class="btn sm danger" data-borrar-def="${esc(e.id)}">Borrar</button>
      </div></div>`).join('');
}
function purgarPapelera(silencioso){
  const dias = Math.max(1, Math.floor(num(papeleraCfg.dias) || 30));
  const limite = Date.now() - dias * 86400000;
  const antes = state.envios.length;
  const purgados = new Set();
  for (const e of state.envios){
    if (!e.eliminadoEn) continue;
    const t = Date.parse(e.eliminadoEn);
    if (isFinite(t) && t < limite) purgados.add(e.id);
  }
  state.envios = state.envios.filter(e => !purgados.has(e.id) && !(e.consolidadoEn && purgados.has(e.consolidadoEn)));
  if (state.envios.length !== antes){ save(); if (!silencioso) toast('Papelera depurada (' + dias + ' días)'); }
}
function restaurarDePapelera(id){
  const e = envioById(id); if (!e) return;
  e.eliminadoEn = '';
  registrarHist(id, 'Restaurado de la papelera');
  save(); render(); toast('Envío restaurado a Envíos');
}
async function borrarDefinitivo(id){
  if (!await confirmarAccion('¿Borrar definitivamente este envío y sus productos? No se podrá deshacer.', { titulo:'Borrar definitivamente', aceptar:'Borrar', peligro:true })) return;
  const borrar = new Set([id, ...fuentesConsolidadas(id).map(e => e.id)]);
  state.envios = state.envios.filter(e => !borrar.has(e.id));
  for (const x of borrar){ expanded.delete(x); checked.delete(x); }
  if (sheetId && borrar.has(sheetId)) closeSheet();
  save(); render(); toast('Envío borrado definitivamente');
}
async function vaciarPapelera(){
  const n = enviosPapelera().length; if (!n) return;
  if (!await confirmarAccion('¿Vaciar la papelera? Se borrarán ' + n + ' envío(s) definitivamente.', { titulo:'Vaciar papelera', aceptar:'Vaciar', peligro:true })) return;
  const enPapelera = new Set(state.envios.filter(e => e.eliminadoEn).map(e => e.id));
  state.envios = state.envios.filter(e => !e.eliminadoEn && !(e.consolidadoEn && enPapelera.has(e.consolidadoEn)));
  save(); render(); toast('Papelera vaciada');
}

let bkLista = [];
function pintarBackups(msg){
  const host = document.getElementById('bkList'); if (!host) return;
  const estado = document.getElementById('bkEstado');
  if (estado) estado.textContent = 'Automáticas: ' + (backupCfg.auto ? 'activadas' : 'desactivadas') +
    ' · cada ' + (Math.max(1, Math.floor(num(backupCfg.cadaDias)) || 1)) + ' día(s) · guardar ' +
    (backupCfg.keep || 7) + ' · última: ' + (backupCfg.last ? fmtTimestamp(backupCfg.last) : 'ninguna');
  if (msg){ host.innerHTML = `<div class="vacio-lista">${esc(msg)}</div>`; return; }
  if (!bkLista.length){ host.innerHTML = '<div class="vacio-lista">Todavía no hay copias.</div>'; return; }
  host.innerHTML = bkLista.map(b => {
    const kb = Math.max(1, Math.round((num(b.bytes) || 0) / 1024));
    const cuando = b.modifiedMs ? fmtTimestamp(new Date(b.modifiedMs).toISOString()) : '';
    return `<div class="lista-item"><div class="li-txt"><b>${esc(b.name)}</b>
      <span>${kb} KB${cuando ? ' · ' + esc(cuando) : ''}</span></div>
      <div class="li-actions">
        <button class="btn sm" data-bk-restore="${esc(b.name)}">Restaurar</button>
        <button class="btn sm danger" data-bk-del="${esc(b.name)}">Borrar</button>
      </div></div>`;
  }).join('');
}
async function cargarBackups(){
  if (!TAURI){ bkLista = []; pintarBackups('Las copias se guardan solo en la app instalada (PC/Android).'); return; }
  try { bkLista = await TAURI.invoke('backup_list') || []; pintarBackups(); }
  catch (e) { pintarBackups('No se pudieron leer las copias.'); }
}
function nombreBackup(){
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return 'prealertapp-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' +
    p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + String(d.getMilliseconds()).padStart(3, '0') + '.json';
}
async function hacerBackup(manual){
  if (!TAURI){ if (manual) toast('Las copias solo están disponibles en la app instalada'); return false; }
  try {
    const keep = Math.max(1, Math.min(100, Math.floor(num(backupCfg.keep)) || 7));
    const lista = await TAURI.invoke('backup_write', { name: nombreBackup(), contents: JSON.stringify(state), keep });
    bkLista = lista || [];
    backupCfg.last = new Date().toISOString();
    backupCfg.lastDia = hoyLocal();
    cfgSet('prealertapp.backup', backupCfg);
    pintarBackups();
    if (manual) toast('Copia creada');
    return true;
  } catch (e) { if (manual) toast('No se pudo crear la copia: ' + (e.message || e)); return false; }
}
async function restaurarBackup(name){
  if (!await confirmarAccion('¿Restaurar la copia ' + name + '? Reemplaza los datos actuales.', { titulo:'Restaurar copia', aceptar:'Restaurar', peligro:true })) return;
  try {
    const raw = await TAURI.invoke('backup_read', { name });
    const d = JSON.parse(raw);
    if (!d || !Array.isArray(d.envios)) throw new Error('Archivo inválido');
    state = normalize(d); expanded.clear(); checked.clear(); invalidarFilas();
    save(); render(); if (sheetId) refreshSheet();
    toast('Copia restaurada');
  } catch (e) { toast('No se pudo restaurar: ' + (e.message || e)); }
}
async function borrarBackup(name){
  if (!await confirmarAccion('¿Borrar la copia ' + name + '?', { titulo:'Borrar copia', aceptar:'Borrar', peligro:true })) return;
  try { bkLista = await TAURI.invoke('backup_delete', { name }); pintarBackups(); toast('Copia borrada'); }
  catch (e) { toast('No se pudo borrar: ' + (e.message || e)); }
}
function programarBackupAutomatico(){
  if (!TAURI || !backupCfg.auto) return;
  const cada = Math.max(1, Math.min(30, Math.floor(num(backupCfg.cadaDias)) || 1));
  if (backupCfg.lastDia){
    const dias = daysBetween(dparse(backupCfg.lastDia), dparse(hoyLocal()));
    if (dias !== null && dias >= 0 && dias < cada) return;
  }
  hacerBackup(false);
}

/* ---------------- recordatorios Android ---------------- */

function textoAvisos(){
  const activos = enviosActivos().filter(e => !e.archivado);
  const sinTrk = avisosCfg.sinTracking !== false ? activos.filter(e => !esEnvioConsolidado(e) && !String(e.tracking || '').trim()).length : 0;
  const sinPre = avisosCfg.sinPrealerta !== false ? activos.filter(e => String(e.tracking || '').trim() && !e.prealertado && !recibido(e)).length : 0;
  const dias = Math.max(1, num(avisosCfg.dias) || 15);
  const enCas = avisosCfg.enCasillero !== false ? activos.filter(e => e.fechaCasillero && !e.fechaEntrega &&
    (daysBetween(dparse(e.fechaCasillero), today()) ?? 0) >= dias).length : 0;
  const partes = [];
  if (sinTrk) partes.push(sinTrk + ' sin tracking');
  if (sinPre) partes.push(sinPre + ' sin prealerta');
  if (enCas) partes.push(enCas + ' en casillero (+' + dias + ' días)');
  return partes.join(' · ');
}
let avisosTimer = null;
function programarAvisos(){
  clearTimeout(avisosTimer);
  avisosTimer = setTimeout(() => {
    try {
      const pb = window.prealertBack;
      if (!pb || typeof pb.avisos !== 'function') return;
      const activo = !!avisosCfg.activo;
      const hora = Math.max(0, Math.min(23, Math.floor(num(avisosCfg.hora) || 9)));
      const texto = activo ? textoAvisos() : '';
      pb.avisos(JSON.stringify({ activo, hora, titulo: 'Prealertapp', texto }));
    } catch (e) {}
  }, 600);
}

/* ---------------- reportes CSV / PDF / compartir ---------------- */

function filtrarRango(list, desde, hasta){
  return list.filter(e => {
    const f = e.fechaPedido || '';
    if (desde && (!f || f < desde)) return false;
    if (hasta && (!f || f > hasta)) return false;
    return true;
  });
}
function rangoReporte(){
  const d = document.getElementById('rangoDesde');
  const h = document.getElementById('rangoHasta');
  return { desde: d ? d.value : '', hasta: h ? h.value : '' };
}
async function guardarArchivoTexto(nombre, contenido, mime, ext){
  const esAndroid = /Android/i.test(navigator.userAgent);
  if (TAURI && esAndroid){
    try {
      const api = window.__TAURI__.dialog;
      const destino = api && api.save
        ? await api.save({ defaultPath: nombre, filters: [{ name: (ext || 'TXT').toUpperCase(), extensions: [ext || 'txt'] }] })
        : null;
      if (!destino) return false;
      await window.__TAURI__.fs.writeTextFile(destino, contenido);
      return true;
    } catch (e) { toast('No se pudo guardar: ' + (e.message || e)); return false; }
  }
  if (TAURI && !esAndroid){
    try {
      const carpeta = exportDirGuardada();
      if (carpeta){
        const sep = carpeta.indexOf('/') >= 0 && carpeta.indexOf('\\') < 0 ? '/' : '\\';
        const ruta = carpeta.replace(/[\\/]+$/, '') + sep + nombre;
        await TAURI.invoke('export_json', { path: ruta, contents: contenido });
        return ruta;
      }
      const api = window.__TAURI__.dialog;
      const destino = api && api.save
        ? await api.save({ defaultPath: nombre, filters: [{ name: (ext || 'TXT').toUpperCase(), extensions: [ext || 'txt'] }] })
        : null;
      if (!destino) return false;
      await TAURI.invoke('export_json', { path: destino, contents: contenido });
      return destino;
    } catch (e) { toast('No se pudo guardar: ' + (e.message || e)); return false; }
  }
  try {
    const blob = new Blob([contenido], { type: mime || 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    return true;
  } catch (e) { toast('No se pudo descargar'); return false; }
}
function csvCampo(v){
  const s = String(v == null ? '' : v);
  return /[";\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function generarCsvReporte(desde, hasta){
  const envios = filtrarRango(enviosActivos(), desde, hasta);
  const cab = ['Codigo','Tracking','Guia casillero','Estado','Casillero','Marketplace','Tipo','Pedido','Llegada casillero','Enviado a VZLA','Recibido en VZLA','Peso kg','Volumen m3','Valor productos USDT','Costo envio USD','Costo envio USDT','Venta USDT','Ganancia USDT','Costo total real USDT','Archivado','Productos','Notas'];
  const lineas = [cab.map(csvCampo).join(';')];
  for (const e of envios){
    const rep = repartoFletePorEnvio(e);
    const ventas = (e.productos || []).reduce((a, p) => a + ventaTotalProducto(p), 0);
    const hayVenta = (e.productos || []).some(p => num(p.venta) > 0);
    const prods = (e.productos || []).map((p, i) => `${p.nombre || 'Producto'} x${num(p.cant) || 1} valor ${num(p.valor).toFixed(2)} flete ${num(rep[i]).toFixed(2)}` + (num(p.venta) > 0 ? ` venta ${num(p.venta).toFixed(2)}` : '')).join(' | ');
    const fila = [
      e.code || e.id, e.tracking || '', e.guiaCasillero || '', statusOf(e), e.casillero || '', tiendasDeEnvio(e).join(' + '), e.tipo || '',
      e.fechaPedido || '', e.fechaCasillero || '', e.fechaEnvio || '', e.fechaEntrega || '',
      e.peso ?? '', e.volumen ?? '', valorEnvio(e).toFixed(2),
      num(e.costoUsd).toFixed(2), costoUsdt(e) == null ? '' : costoUsdt(e).toFixed(2),
      ventas.toFixed(2), hayVenta ? gananciaEnvio(e).toFixed(2) : '',
      (valorEnvio(e) + (costoUsdt(e) || 0)).toFixed(2), e.archivado ? 'SI' : 'NO',
      prods, e.notas || ''
    ];
    lineas.push(fila.map(csvCampo).join(';'));
  }
  const R = resumenDatos(envios);
  lineas.push('');
  lineas.push(['RESUMEN','Envíos',String(R.activos.length),'Productos',String(R.prods)].map(csvCampo).join(';'));
  lineas.push(['Total productos USDT', R.total.toFixed(2)].map(csvCampo).join(';'));
  lineas.push(['Costo envíos BCV USD', R.fleteUsd.toFixed(2)].map(csvCampo).join(';'));
  lineas.push(['Costo envíos USDT', R.fleteUsdt.toFixed(2)].map(csvCampo).join(';'));
  lineas.push(['Costo total real USDT', R.totalReal.toFixed(2)].map(csvCampo).join(';'));
  lineas.push(['Ventas USDT', R.ventas.toFixed(2)].map(csvCampo).join(';'));
  lineas.push(['Ganancia USDT', R.ganancia.toFixed(2)].map(csvCampo).join(';'));
  return '\uFEFF' + lineas.join('\r\n') + '\r\n';
}
function pdfAscii(s){
  return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7e\n]/g, ' ').replace(/\t/g, ' ');
}
function pdfEsc(s){ return String(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)'); }
function generarPdfReporte(desde, hasta){
  const envios = filtrarRango(enviosActivos(), desde, hasta);
  const R = resumenDatos(envios);
  const paginas = [];
  let ops = [];
  let y = 800;
  const W = 595, M = 42, TOP = 800, BOTTOM = 48;
  const nuevaPagina = () => { if (ops.length) paginas.push(ops.join('\n')); ops = []; y = TOP; };
  const cortar = (s, maxW, size) => {
    const m = Math.max(4, Math.floor(maxW / (size * 0.5)));
    return s.length > m ? s.slice(0, Math.max(1, m - 2)) + '..' : s;
  };
  const envolver = (s, size, maxW) => {
    const m = Math.max(4, Math.floor(maxW / (size * 0.5)));
    const out = []; let cur = '';
    for (const pal of s.split(/\s+/)){
      if (!pal) continue;
      if (!cur) cur = pal;
      else if ((cur + ' ' + pal).length <= m) cur += ' ' + pal;
      else { out.push(cur); cur = pal; }
    }
    if (cur || !out.length) out.push(cur);
    return out;
  };
  const texto = (txt, size, opts) => {
    opts = opts || {};
    const x = opts.x != null ? opts.x : M;
    const maxW = opts.maxW || (W - M - x);
    const lineas = opts.nowrap ? [cortar(pdfAscii(txt), maxW, size)] : envolver(pdfAscii(txt), size, maxW);
    const gap = opts.gap || (size + 2.5);
    for (const ln of lineas){
      if (y < BOTTOM + 14) nuevaPagina();
      ops.push('BT /' + (opts.bold ? 'F2' : 'F1') + ' ' + size + ' Tf 1 0 0 1 ' + x + ' ' + y + ' Tm (' + pdfEsc(ln) + ') Tj ET');
      y -= gap;
    }
  };
  const sep = () => { if (y < BOTTOM + 20) nuevaPagina(); ops.push('0.78 0.81 0.86 RG 0.5 w ' + M + ' ' + (y + 5) + ' m ' + (W - M) + ' ' + (y + 5) + ' l S'); y -= 12; };
  const salto = n => { y -= n; };
  const fila = (celdas, anchos, size, bold) => {
    if (y < BOTTOM + 16) nuevaPagina();
    let x = M;
    celdas.forEach((c, i) => {
      const txt = cortar(pdfAscii(c), anchos[i] - 4, size);
      ops.push('BT /' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf 1 0 0 1 ' + x + ' ' + y + ' Tm (' + pdfEsc(txt) + ') Tj ET');
      x += anchos[i];
    });
    y -= size + 4;
  };
  const tabla = (headers, anchos, rows, size) => {
    fila(headers, anchos, size || 7.5, true);
    for (const r of rows) fila(r, anchos, size || 7.5, false);
    salto(4);
  };
  const fmt = n => '$' + num(n).toFixed(2);
  const fmtD = v => v == null ? '--' : (Math.round(v * 10) / 10).toFixed(1) + ' d';
  const rango = (desde || hasta) ? ('Desde: ' + (desde || '-') + '  Hasta: ' + (hasta || '-')) : 'Todo el historial';

  texto('Prealertapp - Reporte', 17, { bold: true, gap: 22 });
  texto(rango + '  |  Generado: ' + pdfAscii(new Date().toLocaleString('es-VE')), 8.5, { gap: 14 });
  sep();
  texto('Resumen', 11.5, { bold: true, gap: 16 });
  texto('Envios: ' + R.activos.length + '   Productos: ' + R.prods, 9, { gap: 13 });
  texto('Total productos: ' + fmt(R.total) + '   Costo envios (BCV): ' + fmt(R.fleteUsd), 9, { gap: 13 });
  texto('Costo envios (USDT): ' + fmt(R.fleteUsdt) + '   Costo total real: ' + fmt(R.totalReal), 9, { gap: 13 });
  texto('Ventas: ' + fmt(R.ventas) + '   Ganancia estimada: ' + fmt(R.ganancia), 9, { gap: 16 });
  texto('Tiempos promedio', 10.5, { bold: true, gap: 14 });
  texto('Pedido -> casillero: ' + fmtD(R.promedios.pedidoCasillero) + '   Casillero -> envio: ' + fmtD(R.promedios.casilleroEnvio), 8.5, { gap: 12 });
  texto('Envio -> entrega: ' + fmtD(R.promedios.envioEntrega) + '   Total pedido -> recibido: ' + fmtD(R.promedios.total), 8.5, { gap: 16 });

  texto('Por estado', 10.5, { bold: true, gap: 14 });
  tabla(['Estado', 'Envios'], [330, 80], Object.entries(R.byEstado).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, String(v)]));

  texto('Gasto por mes', 10.5, { bold: true, gap: 14 });
  tabla(['Mes', 'Envios', 'Productos', 'Valor', 'Flete USDT', 'Total'],
    [85, 50, 60, 105, 90, 95],
    Object.entries(R.byMes).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => [k, String(v.n), String(v.productos), fmt(v.valor), fmt(v.flete), fmt(v.valor + v.flete)]));

  texto('Por casillero', 10.5, { bold: true, gap: 14 });
  tabla(['Casillero', 'Envios', 'Valor', 'Flete USDT', 'Dias prom.'],
    [170, 55, 110, 100, 80],
    Object.entries(R.byCas).sort((a, b) => b[1].valor - a[1].valor).map(([k, v]) => [k, String(v.n), fmt(v.valor), fmt(v.flete), fmtD(promedioDias(v.dias))]));

  texto('Top marketplaces', 10.5, { bold: true, gap: 14 });
  tabla(['Marketplace', 'Envios', 'Valor', 'Flete USDT'],
    [215, 65, 125, 100],
    Object.entries(R.byMk).sort((a, b) => b[1].valor - a[1].valor).slice(0, 10).map(([k, v]) => [k, String(v.n), fmt(v.valor), fmt(v.flete)]));

  texto('Envios atascados (+' + R.umbralAtasco + ' dias sin movimiento)', 10.5, { bold: true, gap: 14 });
  tabla(['Codigo', 'Estado', 'Casillero', 'Dias'],
    [90, 185, 150, 60],
    R.atascados.slice(0, 20).map(x => [x.e.code || x.e.id, statusOf(x.e), x.e.casillero || 'Sin registrar', String(x.dias)]));

  texto('Envios', 10.5, { bold: true, gap: 14 });
  tabla(['Codigo', 'Pedido', 'Estado', 'Casillero', 'Valor', 'Flete USDT', 'Venta', 'Ganancia'],
    [50, 52, 100, 110, 44, 52, 46, 57],
    envios.map(e => [
      e.code || e.id,
      e.fechaPedido || '',
      statusOf(e),
      e.casillero || '',
      fmt(valorEnvio(e)),
      fmt(costoUsdt(e)),
      fmt((e.productos || []).reduce((a, p) => a + ventaTotalProducto(p), 0)),
      (e.productos || []).some(p => num(p.venta) > 0) ? fmt(gananciaEnvio(e)) : '--'
    ]), 7);

  if (ops.length) paginas.push(ops.join('\n'));
  if (!paginas.length) paginas.push('BT /F1 10 Tf 1 0 0 1 42 800 Tm (Sin datos) Tj ET');

  const objetos = [];
  const addObj = body => { objetos.push(body); return objetos.length; };
  const f1 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const f2 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const pagesId = addObj('__PAGES__');
  const pageIds = [];
  for (const contenido of paginas){
    const streamId = addObj('<< /Length ' + contenido.length + ' >>\nstream\n' + contenido + '\nendstream');
    const pageId = addObj('<< /Type /Page /Parent ' + pagesId + ' 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ' + f1 + ' 0 R /F2 ' + f2 + ' 0 R >> >> /Contents ' + streamId + ' 0 R >>');
    pageIds.push(pageId);
  }
  objetos[pagesId - 1] = '<< /Type /Pages /Kids [' + pageIds.map(i => i + ' 0 R').join(' ') + '] /Count ' + pageIds.length + ' >>';
  const catalogId = addObj('<< /Type /Catalog /Pages ' + pagesId + ' 0 R >>');
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objetos.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += (i + 1) + ' 0 obj\n' + body + '\nendobj\n';
  });
  const xref = pdf.length;
  pdf += 'xref\n0 ' + (objetos.length + 1) + '\n0000000000 65535 f \n';
  for (let i = 1; i <= objetos.length; i++) pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  pdf += 'trailer\n<< /Size ' + (objetos.length + 1) + ' /Root ' + catalogId + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  return pdf;
}
function textoResumenCompartir(desde, hasta){
  const R = resumenDatos(filtrarRango(enviosActivos(), desde, hasta));
  const rango = (desde || hasta) ? ('Del ' + (desde || 'inicio') + ' al ' + (hasta || 'hoy')) : 'Todo el historial';
  const lineas = [
    'Prealertapp — ' + rango,
    'Envíos: ' + R.activos.length + ' · Productos: ' + R.prods,
    'Total productos: ' + fmtUsd(R.total),
    'Costo envíos: ' + fmtUsd(R.fleteUsd) + ' BCV · ' + fmtUsd(R.fleteUsdt) + ' USDT',
    'Costo total real: ' + fmtUsd(R.totalReal),
    'Ventas: ' + fmtUsd(R.ventas) + ' · Ganancia: ' + fmtUsd(R.ganancia),
    'En casillero: ' + R.enCas.length + ' · Atascados (+' + R.umbralAtasco + ' d): ' + R.atascados.length
  ];
  const cas = Object.entries(R.byCas).sort((a, b) => b[1].valor - a[1].valor).slice(0, 5);
  if (cas.length) lineas.push('Casilleros: ' + cas.map(([k, v]) => k + ' (' + v.n + ', ' + fmtUsd(v.valor) + ')').join(' · '));
  return lineas.join('\n');
}
async function exportarReporte(tipo){
  const { desde, hasta } = rangoReporte();
  const fecha = hoyLocal().replace(/-/g, '');
  if (tipo === 'csv'){
    const csv = generarCsvReporte(desde, hasta);
    const ok = await guardarArchivoTexto('prealertapp-reporte-' + fecha + '.csv', csv, 'text/csv;charset=utf-8', 'csv');
    if (ok) toast('CSV exportado');
  } else if (tipo === 'pdf'){
    const pdf = generarPdfReporte(desde, hasta);
    const ok = await guardarArchivoTexto('prealertapp-reporte-' + fecha + '.pdf', pdf, 'application/pdf', 'pdf');
    if (ok) toast('PDF exportado');
  } else if (tipo === 'compartir'){
    const txt = textoResumenCompartir(desde, hasta);
    try {
      if (window.prealertBack && typeof window.prealertBack.compartir === 'function'){
        window.prealertBack.compartir(txt);
        return;
      }
    } catch (e) {}
    try {
      if (navigator.share){ await navigator.share({ title: 'Prealertapp', text: txt }); return; }
    } catch (e) {}
    copyText(txt, 'Resumen copiado al portapapeles');
  }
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
  const usados = enviosActivos().flatMap(e => tiendasDeEnvio(e));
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
  const fechaConsulta = fechaConsultaTasa(fecha);
  const snap = JSON.stringify(state);
  try {
    const t = await TAURI.invoke('tasas_del_dia', { fecha: fechaConsulta });
    let puestos = 0;
    let bcvPuesto = false, usdtPuesto = false;
    if (t.bcv != null && (forzar || !e.tasaBcv)){ e.tasaBcv = t.bcv; puestos++; bcvPuesto = true; }
    if (t.usdt != null && (forzar || !e.tasaUsdt)){ e.tasaUsdt = t.usdt; puestos++; usdtPuesto = true; }
    let fechaTasaPuesta = false;
    if (!e.fechaTasa){ e.fechaTasa = fecha; fechaTasaPuesta = true; }
    save();
    // Actualización dirigida: no reconstruir la hoja evita quitar el foco o
    // interrumpir una fecha que se está escribiendo.
    const panel = document.querySelector(`[data-panel="${CSS.escape(id)}"]`);
    if (panel){
      const pintarInput = (nombre, valor) => {
        const campo = panel.querySelector(`[data-f="${nombre}"]`);
        if (campo && document.activeElement !== campo) campo.value = valor;
      };
      if (bcvPuesto) pintarInput('tasaBcv', num(e.tasaBcv).toFixed(2));
      if (usdtPuesto) pintarInput('tasaUsdt', num(e.tasaUsdt).toFixed(2));
      if (fechaTasaPuesta) pintarInput('fechaTasa', e.fechaTasa);
    }
    refreshRow(id);
    if (puestos) ofrecerDeshacer('Tasas del ' + fmtDate(fechaConsulta) + ' guardadas', snap);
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
  reconciliarConsolidados();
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
  programarAvisos();
}

/* actualización fina: no re-renderiza para no perder el foco */
function refreshRow(id){
  const e = envioById(id); if (!e) return;
  updateSheetPill(e);
  const card = document.querySelector(`.row-card[data-id="${CSS.escape(id)}"]`);
  const panel = document.querySelector(`[data-panel="${CSS.escape(id)}"]`);
  const st = statusOf(e), tone = STATUS[st] || 'gray';

  if (card){
    card.classList.remove('tone-blue','tone-amber','tone-green','tone-red','tone-gray','tone-violet');
    card.classList.add('tone-' + tone);
    const pill = card.querySelector('[data-cell="estado"]');
    if (pill){
      const cambio = pill.textContent !== st;
      pill.innerHTML = estadoPillHtml(st, tone);
      pill.className = 'pill st-pill ' + tone + (cambio ? ' bump' : '');
      if (cambio) setTimeout(() => pill.classList.remove('bump'), 260);
    }
    // La celda Tracking / Guía se rehace completa: en un consolidado debe
    // seguir mostrando la guía y nunca reemplazarse por el tracking viejo.
    const trkCell = card.querySelector('.c-trk');
    if (trkCell) trkCell.innerHTML = cTrkHtml(e);
    // el código, la fecha y las insignias (sin tracking / prealerta) se rehacen
    const ordCell = card.querySelector('.ord');
    if (ordCell) ordCell.innerHTML = ordHtml(e);

    const pr = (e.productos||[]).length;
    const pEl = card.querySelector('[data-cell="prods"]'); if (pEl) pEl.textContent = pr + ' producto' + (pr===1?'':'s');
    const vEl = card.querySelector('[data-cell="valor"]'); if (vEl) vEl.textContent = fmtUsd(valorEnvio(e));
    const pctEl = card.querySelector('[data-cell="pctEnvio"]');
    if (pctEl) pctEl.textContent = textoEnvioCorto(e);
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
    set('dDesdePedido', fd.desdePedido ?? '—'); set('dDesdePedidoLbl', fd.desdePedidoLbl);
    const cBs = costoBs(e), cU = costoUsdt(e);
    set('cBs', cBs !== null ? fmtBs(cBs) : '—');
    set('cUsdt', cU !== null ? fmtUsd(cU) : '—');
    set('total', fmtUsd(valorEnvio(e)));
    set('totalEnvio', cU !== null ? fmtUsd(cU) : '—');
    set('totalReal', fmtUsd(valorEnvio(e) + (cU || 0)));
    set('porcEnvio', fmtPct(porcentajeEnvio(e)));
    const hayVenta = (e.productos || []).some(p => num(p.venta) > 0);
    set('ganancia', hayVenta ? fmtUsd(gananciaEnvio(e)) : '—');
    const reparto = repartoFletePorEnvio(e);
    panel.querySelectorAll('.prod').forEach(row => {
      const idx = Number(row.dataset.pi);
      const p = (e.productos || [])[idx]; if (!p) return;
      const setPc = (k, v) => { const el = row.querySelector(`[data-pc="${k}"]`); if (el) el.textContent = v; };
      setPc('flete', fmtUsd(reparto[idx] || 0));
      const costoReal = costoRealProducto(p, reparto[idx] || 0);
      setPc('costo', fmtUsd(costoReal));
      setPc('gan', num(p.venta) > 0 ? fmtUsd(ventaTotalProducto(p) - costoReal) : '—');
    });
    const warn = panel.querySelector('[data-warn]');
    if (warn){
      const errs = erroresFechas(e);
      warn.textContent = errs.join(' ');
      warn.classList.toggle('on', errs.length > 0);
    }
    const trkWarn = panel.querySelector('[data-trk-warn]');
    if (trkWarn){
      const dup = duplicadoTracking(e);
      trkWarn.textContent = dup ? ('Ya existe el envío ' + (dup.code || dup.id) + ' con ese tracking.') : '';
      trkWarn.classList.toggle('on', !!dup);
    }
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
  if (pill){ pill.innerHTML = estadoPillHtml(st, tone); pill.className = 'pill st-pill ' + tone; }
  document.querySelectorAll('[data-pill-paquete]').forEach(p => {
    p.innerHTML = estadoPillHtml(st, tone);
    p.className = 'pill st-pill ' + tone + ' p-pill';
  });
}

function openSheet(id, volverA){
  const e = envioById(id);
  if (!e) return;
  sheetId = id;
  sheetBackId = volverA || null;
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
  refreshRow(id);
}

function closeSheet(){
  if (!sheetId) return;
  sheetId = null;
  sheetBackId = null;
  expanded.clear();
  pasteTarget = null;
  document.body.classList.remove('sheet-open');
  const sh = document.getElementById('sheet');
  if (sh) sh.setAttribute('aria-hidden', 'true');
  const body = document.getElementById('sheetBody');
  if (body) body.innerHTML = '';
  renderRows();
}

function volverAtrasHoja(){
  if (sheetId && sheetBackId && envioById(sheetBackId)){
    const anterior = sheetBackId;
    sheetBackId = null;
    openSheet(anterior);
    return true;
  }
  closeSheet();
  return false;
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
  // Los valores derivados (flete, costo real, porcentaje) son texto calculado:
  // hay que repintarlos después de reconstruir el HTML de la hoja.
  refreshRow(sheetId);
}

/* Pinta el recorrido mirando solo si cada fecha está puesta. */
function paintRecorrido(){
  const host = document.getElementById('sheetBody');
  if (!host || !sheetId) return;
  const e = envioById(sheetId);
  if (!e) return;
  const hitos = [...host.querySelectorAll('[data-hito]')];
  hitos.forEach(h => {
    const hecho = !!e[h.dataset.hito];
    h.classList.toggle('hecho', hecho);
  });
  const pasoActual = pasoActualRecorrido(e);
  hitos.forEach((h, i) => {
    const actual = i === pasoActual;
    h.classList.toggle('actual', actual);
    if (actual) h.setAttribute('aria-current', 'step'); else h.removeAttribute('aria-current');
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
  registrarHist(e.id, e.prealertado ? 'Prealerta marcada' : 'Prealerta quitada');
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
  if (t.id === 'fEstado'){ fEstado = t.value; renderRows(); return; }
  if (t.id === 'fPaquete'){ fPaquete = t.value; renderRows(); return; }
  if (t.id === 'fDias'){ fDias = t.value; renderRows(); return; }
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
  if (ev.target.closest('#sheetBg') || ev.target.closest('#sheetClose')){
    closeSheet();
    void flushSave();
    return;
  }
  if (ev.target.closest('#sheetSave')){
    // Guardar confirma el guardado sin cerrar; la X (o Escape) es la que cierra.
    flushSave().then(() => toast('Guardado'));
    return;
  }
  const abrirBtn = ev.target.closest('[data-abrir-envio]');
  if (abrirBtn){
    const ea = envioById(abrirBtn.dataset.abrirEnvio);
    if (ea) openSheet(ea.id);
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
    if (!esEnvioConsolidado(e) && !e.fechaPedido) e.fechaPedido = hoyLocal();
    registrarHist(e.id, (FD_LBL[f] || f) + ': ' + fmtDate(e[f]) + ' (Hoy)');
    save();
    refreshSheet();
    refreshRow(e.id);
    renderTabs();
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
  const vf = ev.target.closest('[data-verif-prod]');
  if (vf){
    const panel = vf.closest('[data-panel]'); if (!panel) return;
    const e = envioById(panel.dataset.panel); if (!e) return;
    const hit = productoEditable(e, Number(vf.dataset.verifProd)); if (!hit) return;
    const valor = vf.dataset.verifVal || '';
    if (valor !== '' && valor !== 'llego' && valor !== 'no-llego') return;
    if ((hit.p.estadoLlegada || '') === valor) return;
    hit.p.estadoLlegada = valor;
    const lbl = valor === 'llego' ? 'Llegó' : valor === 'no-llego' ? 'No llegó' : 'Sin verificar';
    registrarHist(hit.e.id, 'Producto ' + (hit.p.nombre || 'sin nombre') + ': ' + lbl);
    save();
    refreshSheet();
    return;
  }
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
  if (!picker || (picker.id !== 'imgPicker' && picker.id !== 'pagoPicker')) return;
  const file = picker.files && picker.files[0];
  const esPago = picker.id === 'pagoPicker';
  const pagoId = picker.dataset.id || '';
  picker.value = '';
  if (esPago){
    if (file) await setPagoCaptura(pagoId, file);
    return;
  }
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
/* La vista previa ahora vive dentro de la fila (5 columnas × 2 filas); ya no
   se abre una ventana flotante al pasar el mouse. */

/* acciones del panel (dentro de la hoja) */
document.addEventListener('click', async ev => {
  const act = ev.target.closest('[data-act]');
  if (!act) return;
  const kind = act.dataset.act;
  const id = act.dataset.id;
  const e = envioById(id);
  if (kind === 'editar-consolidado' && e){
    const desde = sheetId && esEnvioConsolidado(envioById(sheetId)) ? sheetId : null;
    openSheet(e.id, desde);
  } else if (kind === 'volver-consolidado' && e){
    openSheet(e.id);
  } else if (kind === 'rastrear' && e){
    abrirEnParcels(e);
  } else if (kind === 'pago-toggle' && e){
    if (!pagoHabilitado(e)) return;
    e.pagado = !e.pagado;
    registrarHist(e.id, e.pagado ? 'Pago marcado como pagado' : 'Pago marcado como por pagar');
    save(); refreshSheet();
    toast(e.pagado ? 'Pago marcado como pagado' : 'Pago marcado como por pagar');
  } else if (kind === 'pago-captura' && e){
    if (!pagoHabilitado(e)) return;
    const picker = document.getElementById('pagoPicker');
    if (picker){ picker.dataset.id = e.id; picker.click(); }
  } else if (kind === 'pago-captura-quitar' && e){
    if (!e.pagoCaptura) return;
    e.pagoCaptura = '';
    registrarHist(e.id, 'Captura de pago quitada');
    save(); refreshSheet();
    toast('Captura de pago quitada');
  } else if (kind === 'consolidar' && e){
    abrirConsolidar(e.id);
  } else if (kind === 'igualar-casillero' && e){
    if (!fuentesCasilleroDistinto(e).length) return;
    cambiarCasilleroConsolidado(e, e.casillero || 'Sin registrar');
    registrarHist(e.id, 'Casillero aplicado a todos los paquetes incluidos: ' + (e.casillero || 'Sin registrar'));
    save(); renderRows(); refreshSheet();
    toast('Casillero aplicado a todos los paquetes incluidos');
  } else if (kind === 'desconsolidar' && e){
    const src = envioById(act.dataset.src);
    if (!src || src.consolidadoEn !== e.id) return;
    const marca = src.id + '::';
    const tieneCopias = (e.productos || []).some(p => String(p.id || '').startsWith(marca));
    const grupoNuevo = (e.productos || []).some(p => String(p.id || '').includes('::'));
    if (!tieneCopias && !grupoNuevo && !(src.productos || []).length){
      if (!await confirmarAccion('Este envío se consolidó con la versión 1.3.29, que no guardó qué productos le correspondían. Se quitará del consolidado y volverá a Envíos, pero sus productos quedarán en el consolidado. Después puedes pasarlos con «Mover productos».', { titulo:'Quitar de consolidado anterior', aceptar:'Quitar', peligro:true })) return;
    }
    const snap = JSON.stringify(state);
    const contenedorNuevo = !String(e.tracking || '').trim() && esEnvioConsolidado(e);
    const r = quitarEnvioConsolidado(src, e);
    if (!r.ok) return;
    registrarHist(src.id, 'Desconsolidado de ' + e.code);
    registrarHist(e.id, 'Paquete quitado del consolidado: ' + src.code);
    const mensaje = src.code + ' quitado del consolidado' + (r.productos ? ' · ' + r.productos + ' producto' + (r.productos === 1 ? '' : 's') + ' devuelto' + (r.productos === 1 ? '' : 's') : '');
    if (contenedorNuevo && !fuentesConsolidadas(e.id).length){
      state.envios = state.envios.filter(x => x.id !== e.id);
      expanded.delete(e.id); checked.delete(e.id);
      if (sheetId === e.id) closeSheet();
      save(); render();
      ofrecerDeshacer(mensaje + ' · consolidado vacío eliminado', snap);
    } else {
      save(); render(); refreshSheet();
      ofrecerDeshacer(mensaje, snap);
    }
  } else if (kind === 'add' && e){
    const nuevoProducto = { id: nextProdId(), nombre:'', valor:null, cant:1, venta:null, estadoLlegada:'' };
    if (esEnvioConsolidado(e) && esConsolidadoVinculado(e)){
      const fuente = await elegirPaqueteParaAgregar(e);
      if (!fuente) return;
      fuente.productos.push(nuevoProducto);
      registrarHist(fuente.id, 'Producto añadido desde ' + e.code);
      save(); renderRows(); refreshSheet(); refreshRow(id);
      const idx = (e.productos || []).findIndex(p => p.id === fuente.id + '::' + nuevoProducto.id);
      const inp = idx >= 0 ? document.querySelector(`[data-prods="${CSS.escape(id)}"] [data-pi="${idx}"] input[data-pf="nombre"]`) : null;
      if (inp) inp.focus();
      return;
    }
    e.productos.push(nuevoProducto);
    registrarHist(id, 'Producto añadido');
    save(); renderRows(); refreshSheet(); refreshRow(id);
    const inputs = document.querySelectorAll(`[data-prods="${CSS.escape(id)}"] input[data-pf="nombre"]`);
    if (inputs.length) inputs[inputs.length-1].focus();
  } else if (kind === 'delprod' && e){
    const snap = JSON.stringify(state);
    const objetivo = productoEditable(e, Number(act.dataset.del));
    if (!objetivo){ toast('No pude ubicar el producto original'); return; }
    const quitado = objetivo.e.productos[objetivo.i];
    objetivo.e.productos.splice(objetivo.i, 1);
    registrarHist(objetivo.e.id, 'Producto quitado' + (quitado && quitado.nombre ? ': ' + quitado.nombre : ''));
    if (objetivo.e.id !== id) registrarHist(id, 'Producto quitado del consolidado' + (quitado && quitado.nombre ? ': ' + quitado.nombre : ''));
    save(); renderRows(); refreshSheet(); refreshRow(id);
    ofrecerDeshacer('Producto quitado', snap);
  } else if (kind === 'dup' && e){
    const snap = JSON.stringify(state);
    const copy = JSON.parse(JSON.stringify(e));
    copy.id = newId(); copy.code = nextEnvioCode(); copy.tracking = '';
    copy.fechaCasillero = ''; copy.fechaEnvio = ''; copy.fechaEntrega = '';
    copy.trackingsConsolidados = []; copy.consolidadoEn = '';
    copy.pagado = false; copy.pagoReferencia = ''; copy.pagoCaptura = '';
    copy.productos = (copy.productos||[]).map(p => ({ ...p, id: nextProdId(), estadoLlegada: '' }));
    state.envios.push(copy);
    registrarHist(copy.id, 'Envío duplicado de ' + (e.code || e.id));
    pasteTarget = null;
    save(); render();
    openSheet(copy.id);
    ofrecerDeshacer('Envío duplicado', snap);
  } else if (kind === 'delenv' && e){
    if (!await confirmarAccion('¿Mover el envío ' + (e.code || id) + ' a la papelera? Podrás restaurarlo en Ajustes.', { titulo:'Mover a la papelera', aceptar:'Mover a la papelera', peligro:true })) return;
    const snap = JSON.stringify(state);
    e.eliminadoEn = new Date().toISOString();
    registrarHist(id, 'Enviado a la papelera');
    expanded.delete(id); checked.delete(id);
    if (sheetId === id) closeSheet();
    save(); render(); ofrecerDeshacer('Envío movido a la papelera', snap);
  }
});

armarPulsacionLarga();
$('#bulkClear').addEventListener('click', () => { checked.clear(); modoSel = false; document.body.classList.remove('sel-mode'); renderRows(); });
$('#bulkCons').addEventListener('click', async () => {
  if (checked.size < 2){ toast('Marca al menos dos envíos para consolidar'); return; }
  const seleccion = [...checked].map(x => envioById(x)).filter(Boolean);
  if (seleccion.some(e => e.eliminadoEn || e.archivado || e.consolidadoEn || esEnvioConsolidado(e))){
    toast('Solo se pueden consolidar paquetes individuales activos');
    return;
  }
  const confirmado = await confirmarCrearConsolidado(seleccion);
  if (!confirmado) return;
  const snap = JSON.stringify(state);
  const r = crearEnvioConsolidado(seleccion);
  if (!r.ok){ toast(r.error || 'No se pudo consolidar'); return; }
  checked.clear(); modoSel = false; document.body.classList.remove('sel-mode');
  save(); render(); openSheet(r.envio.id);
  ofrecerDeshacer('Consolidados ' + seleccion.length + ' paquetes en ' + r.envio.code, snap);
});
$('#bulkArch').addEventListener('click', async () => {
  if (!checked.size) return;
  const snap = JSON.stringify(state);
  const seleccion = state.envios.filter(e => checked.has(e.id));
  const archivar = seleccion.some(e => !e.archivado);
  if (archivar && !await confirmarAccion('¿Archivar ' + seleccion.length + ' envío(s)? Podrás verlos en Archivados.', { titulo:'Archivar envíos', aceptar:'Archivar' })) return;
  seleccion.forEach(e => { e.archivado = archivar; registrarHist(e.id, archivar ? 'Archivado' : 'Devuelto a Envíos'); });
  const n = seleccion.length;
  checked.clear();
  save(); render();
  ofrecerDeshacer(archivar ? n + ' archivado(s)' : n + ' devuelto(s) a Envíos', snap);
});
$('#bulkDel').addEventListener('click', async () => {
  if (!checked.size) return;
  if (!await confirmarAccion('¿Mover ' + checked.size + ' envío(s) a la papelera? Podrás restaurarlos en Ajustes.', { titulo:'Mover a la papelera', aceptar:'Mover a la papelera', peligro:true })) return;
  const snap = JSON.stringify(state);
  const ahora = new Date().toISOString();
  state.envios.forEach(e => {
    if (checked.has(e.id)) { e.eliminadoEn = ahora; registrarHist(e.id, 'Enviado a la papelera'); }
  });
  checked.forEach(id => expanded.delete(id));
  checked.clear();
  save(); render(); ofrecerDeshacer('Envíos movidos a la papelera', snap);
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
    const objetivo = productoEditable(e, i);
    if (!objetivo){ toast('No pude ubicar el producto original'); return; }
    objetivo.e.productos[objetivo.i][pf] = inp.type === 'number' ? (inp.value === '' ? null : num(inp.value)) : inp.value;
    save(); refreshRow(id); return;
  }
  const f = inp.dataset.f;
  if (f){
    // Las fechas se confirman en `change`: a medio escribir el navegador aún
    // está completando día/mes/año y no hay que refrescar ni pedir tasas.
    if (inp.type === 'date') return;
    const old = e[f];
    e[f] = inp.type === 'number' ? (inp.value === '' ? null : num(inp.value)) : inp.value;
    if (f === 'fechaCasillero' && !e.fechaTasa) e.fechaTasa = e.fechaCasillero;
    if (FD_LBL[f] && String(old || '') !== String(e[f] || '')){
      registrarHist(id, e[f] ? (FD_LBL[f] + ': ' + fmtDate(e[f])) : (FD_LBL[f] + ' borrado'));
    }
    save(); refreshRow(id);
    // Solo las fechas cambian el estado y con él los contadores de pestañas.
    if (f === 'fechaPedido' || f === 'fechaCasillero' || f === 'fechaEnvio' || f === 'fechaEntrega') renderTabs();
    paintRecorrido();
  }
});
document.addEventListener('change', ev => {
  const inp = ev.target;
  if (inp.matches && inp.matches('input[data-f="tracking"]')){
    const panel = inp.closest('[data-panel]'); if (!panel) return;
    const e = envioById(panel.dataset.panel); if (!e) return;
    const prev = inp.dataset.prev != null ? inp.dataset.prev : '';
    const dup = duplicadoTracking(e);
    if (dup){
      e.tracking = prev;
      inp.value = prev;
      save(); refreshRow(e.id);
      toast('Ya existe ' + (dup.code || dup.id) + ' con ese tracking');
      return;
    }
    if (String(prev).trim() !== String(e.tracking || '').trim()){
      registrarHist(e.id, 'Tracking actualizado: ' + (String(e.tracking || '').trim() || 'sin tracking'));
    }
    inp.dataset.prev = e.tracking || '';
    save();
    refreshSheet();
    return;
  }
  if (inp.matches && inp.matches('input[type="date"][data-f]')){
    const panel = inp.closest('[data-panel]'); if (!panel) return;
    const e = envioById(panel.dataset.panel); if (!e) return;
    const f = inp.dataset.f;
    if (e.consolidadoEn && (f === 'fechaEnvio' || f === 'fechaEntrega')){
      inp.value = e[f] || '';
      return;
    }
    const old = e[f];
    e[f] = inp.value;
    if (f === 'fechaCasillero' && !e.fechaTasa){
      e.fechaTasa = e.fechaCasillero;
      const tf = panel.querySelector('[data-f="fechaTasa"]');
      if (tf && tf !== inp) tf.value = e.fechaTasa;
    }
    if (FD_LBL[f] && String(old || '') !== String(e[f] || '')){
      registrarHist(e.id, e[f] ? (FD_LBL[f] + ': ' + fmtDate(e[f])) : (FD_LBL[f] + ' borrado'));
    }
    save();
    refreshSheet();
    if (f === 'fechaPedido' || f === 'fechaCasillero' || f === 'fechaEnvio' || f === 'fechaEntrega') renderTabs();
    paintRecorrido();
    return;
  }
  if (inp.dataset && inp.dataset.pf === 'venta'){
    const panel = inp.closest('[data-panel]');
    if (panel){
      const e = envioById(panel.dataset.panel);
      const row = inp.closest('[data-pi]');
      if (e && row){
        const p = (e.productos || [])[Number(row.dataset.pi)];
        if (p) registrarHist(e.id, 'Venta de ' + (p.nombre || 'producto') + ': ' + (num(p.venta) > 0 ? fmtUsd(num(p.venta)) + ' c/u' : 'sin precio'));
      }
    }
    return;
  }
  if (inp.tagName === 'SELECT' && inp.dataset.f){
    const panel = inp.closest('[data-panel]'); if (!panel) return;
    const e = envioById(panel.dataset.panel); if (!e) return;
    if (e.consolidadoEn && inp.dataset.f === 'tipo'){
      inp.value = e.tipo || 'Sin definir';
      return;
    }
    if (inp.dataset.f === 'casillero' && (esEnvioConsolidado(e) || e.consolidadoEn)){
      const old = e.casillero;
      if (String(old || '') === String(inp.value || '')) return;
      const dst = esEnvioConsolidado(e) ? e : envioById(e.consolidadoEn);
      cambiarCasilleroConsolidado(e, inp.value);
      registrarHist(dst ? dst.id : e.id, 'Casillero: ' + (inp.value || '—'));
      save(); renderRows(); refreshSheet(); renderTabs();
      toast('Casillero actualizado en todo el consolidado');
      return;
    }
    const old = e[inp.dataset.f];
    e[inp.dataset.f] = inp.value;
    if (String(old || '') !== String(inp.value || '')){
      const lbl = { casillero:'Casillero', tienda:'Marketplace', tipo:'Tipo de envío' }[inp.dataset.f] || inp.dataset.f;
      registrarHist(e.id, lbl + ': ' + (inp.value || '—'));
    }
    save();
    // casillero y tienda se ven en la fila: refresco completo
    if (inp.dataset.f === 'casillero' || inp.dataset.f === 'tienda') renderRows();
    refreshRow(e.id);
    if (inp.dataset.f === 'casillero') renderTabs();
  }
});
document.addEventListener('focusin', ev => {
  const t = ev.target;
  if (t && t.matches && t.matches('input[data-f="tracking"]')){
    const panel = t.closest('[data-panel]');
    const e = panel && envioById(panel.dataset.panel);
    if (e) t.dataset.prev = e.tracking || '';
  }
});

function crearNuevo(){
  if (view === 'casilleros'){ newCasillero(); return; }
  if (view === 'marketplaces'){ nuevoMarketplace(); return; }
  const activos = enviosActivos();
  const last = activos[activos.length - 1];
  const e = {
    id: newId(), code: nextEnvioCode(), tracking:'', casillero:'Sin registrar', tienda:'Sin registrar',
    guiaCasillero:'',
    trackingsConsolidados: [], consolidadoEn: '',
    fechaPedido: hoyLocal(),
    fechaCasillero:'', fechaEnvio:'', fechaEntrega:'',
    peso:null, volumen:null, costoUsd:null,
    tasaBcv: null,
    tasaUsdt: null,
    tipo: last && last.tipo ? last.tipo : 'Sin definir',
    imagen:'', notas:'', productos:[],
    pagado:false, pagoReferencia:'', pagoCaptura:''
  };
  state.envios.push(e);
  registrarHist(e.id, 'Envío creado');
  pasteTarget = null;
  tab = 'all'; fCasillero = ''; fTienda = ''; fEstado = ''; fPaquete = ''; fDias = ''; orden = 'reciente'; query = '';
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
  mostrarCabecera();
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
  reiniciarCabeceraScroll();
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
  reiniciarCabeceraScroll();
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
function hayOverlayAbierto(){
  return !!document.querySelector('.overlay:not(.filtros-overlay), .filtros-overlay.on');
}
let gestoVista = null;
document.addEventListener('touchstart', ev => {
  gestoVista = null;
  if (!document.documentElement.classList.contains('android')) return;
  if (!ev.touches || ev.touches.length !== 1) return;
  if (sheetId || modoSel || checked.size) return;
  if (hayOverlayAbierto()) return;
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
$('#dirGrid').addEventListener('click', async ev => {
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
    if (!await confirmarAccion('¿Eliminar el casillero "' + (d.nombre || 'sin nombre') + '"? Se perderán sus datos.', { titulo:'Eliminar casillero', aceptar:'Eliminar', peligro:true })) return;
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
  grid.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-mkdel]'); if (!b) return;
    if (!await confirmarAccion('¿Quitar este marketplace?', { titulo:'Quitar marketplace', aceptar:'Quitar', peligro:true })) return;
    state.marketplaces = (state.marketplaces || []).filter(x => x.id !== b.dataset.mkdel);
    save(); render();
  });
})();

function abrirConsolidar(id){
  const actual = envioById(id);
  if (!actual) return;
  if (esEnvioConsolidado(actual)){ toast('Este envío ya es un consolidado'); return; }
  const fuentes = enviosActivos().filter(e => e.id !== actual.id && !esEnvioConsolidado(e));
  if (!fuentes.length){ toast('No hay otros paquetes individuales activos para consolidar'); return; }
  const elegidos = new Set();
  const div = document.createElement('div');
  div.className = 'overlay';
  div.innerHTML = `<div class="modal consol-modal" role="dialog" aria-modal="true" aria-label="Consolidar envíos">
    <h3>Consolidar envíos</h3>
    <p>Se creará un <b>nuevo envío consolidado</b> con <b>${esc(actual.code)}</b> y los paquetes que elijas. Los originales quedarán incluidos en él. Puedes consolidar aunque todavía no hayan llegado al casillero: el consolidado te mostrará el aviso.</p>
    <div class="consol-base"><span><b>${esc(actual.code)}</b> · este envío</span><small>${esc(actual.tracking || 'Sin tracking')} · llegada ${fmtDate(actual.fechaCasillero)}</small></div>
    <div class="field"><label for="conBuscar">Buscar envío</label><input id="conBuscar" type="search" autocomplete="off" placeholder="Código, tracking, casillero, tienda o producto"></div>
    <div class="move-list consol-list" id="conList">${fuentes.map(e => {
      const cant = (e.productos || []).length;
      return `<label class="pick consol-pick" data-con-id="${esc(e.id)}">
        <input type="checkbox" data-con-pick="${esc(e.id)}">
        <span><b class="ci-code">${esc(e.code)}</b><span class="ci-meta">${fmtDate(e.fechaPedido)} · ${cant} producto${cant === 1 ? '' : 's'} · ${esc(e.casillero || 'Sin registrar')}${e.fechaCasillero ? '' : ' · esperando llegada'}</span><small>${esc(e.tracking || 'Sin tracking')}</small></span>
      </label>`;
    }).join('')}</div>
    <div class="consol-empty" id="conEmpty" hidden>No hay envíos que coincidan con la búsqueda.</div>
    <div class="modal-actions"><button class="btn" data-con-cancel>Cancelar</button><button class="btn primary" data-con-go disabled>Crear consolidado</button></div>
  </div>`;
  document.body.appendChild(div);
  const inp = div.querySelector('#conBuscar');
  const go = div.querySelector('[data-con-go]');
  const filtro = () => {
    const q = normalizarBusqueda(inp ? inp.value : '');
    let n = 0;
    for (const el of div.querySelectorAll('.consol-pick')){
      const src = envioById(el.dataset.conId);
      const ok = !q || (src && textoBusquedaEnvio(src).includes(q));
      el.style.display = ok ? '' : 'none';
      if (ok) n++;
    }
    const vacio = div.querySelector('#conEmpty'); if (vacio) vacio.hidden = n > 0;
    if (go) go.disabled = !elegidos.size;
  };
  div.addEventListener('input', ev => { if (ev.target === inp) filtro(); });
  div.addEventListener('change', ev => {
    const c = ev.target.closest('[data-con-pick]'); if (!c) return;
    if (c.checked) elegidos.add(c.dataset.conPick); else elegidos.delete(c.dataset.conPick);
    if (go) go.disabled = !elegidos.size;
  });
  div.addEventListener('click', ev => {
    if (ev.target === div || ev.target.closest('[data-con-cancel]')){ div.remove(); return; }
    if (!ev.target.closest('[data-con-go]')) return;
    const lista = [actual, ...[...elegidos].map(x => envioById(x)).filter(Boolean)];
    if (lista.length < 2){ toast('Marca al menos un envío'); return; }
    const snap = JSON.stringify(state);
    const r = crearEnvioConsolidado(lista);
    if (!r.ok){ toast(r.error || 'No se pudo consolidar'); return; }
    div.remove(); save(); render(); openSheet(r.envio.id);
    ofrecerDeshacer('Consolidados ' + lista.length + ' paquetes en ' + r.envio.code, snap);
  });
  filtro();
  setTimeout(() => { if (inp) inp.focus(); }, 30);
}

function moverProducto(key){
  const partesOrigen = String(key).split(':');
  const contenedor = envioById(partesOrigen[0]);
  if (contenedor && esEnvioConsolidado(contenedor)){
    const ref = productoEditable(contenedor, Number(partesOrigen[1]));
    if (!ref) return;
    key = ref.e.id + ':' + ref.i;
  }
  const src = envioById(String(key).split(':')[0]);
  if (!src || !src.productos || !src.productos.length) return;
  const destinos = enviosActivos().filter(e => e.id !== src.id && !esEnvioConsolidado(e));
  if (!destinos.length){ toast('No hay otro envío al que moverlo'); return; }
  const puedeConsolidar = !src.consolidadoEn;
  let marcados = new Set([Number(String(key).split(':')[1])]);
  let antesConsolidar = new Set(marcados);
  const div = document.createElement('div');
  div.className = 'overlay';
  div.innerHTML = '<div class="modal move-modal"><h3>Mover productos</h3>' +
    '<p>' + (puedeConsolidar ? 'Marca los que quieras pasar, busca el envío de destino y elige si es un movimiento normal o si quieres consolidar ambos paquetes en un envío nuevo.' : 'Marca los que quieras pasar y busca el envío de destino. El paquete pertenece a un consolidado, así que solo se mueven los productos marcados.') + '</p>' +
    '<div class="move-list">' +
      src.productos.map((p, i) =>
        '<label class="pick"><input type="checkbox" data-pick="' + i + '"' + (marcados.has(i) ? ' checked' : '') + '>' +
        '<span>' + esc(p.nombre || 'Producto') + '</span><b>' + fmtUsd(num(p.valor) * (num(p.cant) || 1)) + '</b></label>').join('') +
    '</div>' +
    '<div class="field"><label for="mvBuscar">Buscar envío de destino</label><input id="mvBuscar" type="search" autocomplete="off" placeholder="Código, tracking, casillero, tienda o producto"></div>' +
    '<div class="field" style="margin-top:10px"><label for="mvDest">Mover a</label><select id="mvDest">' +
      destinos.map(e => '<option value="' + esc(e.id) + '">' + esc(e.code) + ' · ' + fmtDate(e.fechaPedido) + (e.tracking ? ' · ' + esc(e.tracking) : '') + (e.casillero ? ' · ' + esc(e.casillero) : '') + '</option>').join('') +
    '</select></div>' +
    '<div class="move-opts">' +
      '<label class="mv-opt"><input type="radio" name="mvModo" value="mover" checked><span><b>Mover sin consolidar</b><small>Solo cambia de envío los productos marcados. No toca los trackings.</small></span></label>' +
      (puedeConsolidar ? '<label class="mv-opt"><input type="radio" name="mvModo" value="consolidar"><span><b>Consolidar (crear envío nuevo)</b><small>Agrupa este envío y el destino en un consolidado nuevo. Mueve todos los productos y conserva los trackings.</small></span></label>' : '') +
    '</div>' +
    '<div class="modal-actions"><button class="btn" data-move-cancel>Cancelar</button>' +
    '<button class="btn primary" data-move-go>Mover</button></div></div>';
  document.body.appendChild(div);
  const sel = div.querySelector('#mvDest');
  const buscar = div.querySelector('#mvBuscar');
  const checks = [...div.querySelectorAll('[data-pick]')];
  const pintarDestinos = () => {
    const q = normalizarBusqueda(buscar ? buscar.value : '');
    const previo = sel.value;
    const filtrados = destinos.filter(e => !q || textoBusquedaEnvio(e).includes(q));
    sel.innerHTML = filtrados.length
      ? filtrados.map(e => '<option value="' + esc(e.id) + '">' + esc(e.code) + ' · ' + fmtDate(e.fechaPedido) + (e.tracking ? ' · ' + esc(e.tracking) : '') + (e.casillero ? ' · ' + esc(e.casillero) : '') + '</option>').join('')
      : '<option value="">Sin resultados</option>';
    if (filtrados.some(e => e.id === previo)) sel.value = previo;
  };
  pintarDestinos();
  div.addEventListener('input', ev => { if (ev.target === buscar) pintarDestinos(); });
  div.addEventListener('change', ev => {
    const c = ev.target.closest('[data-pick]');
    if (c){
      if (c.checked) marcados.add(Number(c.dataset.pick)); else marcados.delete(Number(c.dataset.pick));
      return;
    }
    const modo = ev.target.closest('input[name="mvModo"]');
    if (!modo) return;
    const consolidar = modo.value === 'consolidar';
    if (consolidar){
      antesConsolidar = new Set(marcados);
      marcados = new Set(src.productos.map((_, i) => i));
      checks.forEach(c => { c.checked = true; c.disabled = true; });
    } else {
      marcados = new Set(antesConsolidar);
      checks.forEach(c => { c.disabled = false; c.checked = marcados.has(Number(c.dataset.pick)); });
    }
  });
  div.addEventListener('click', ev => {
    if (ev.target === div || ev.target.closest('[data-move-cancel]')){ div.remove(); return; }
    if (!ev.target.closest('[data-move-go]')) return;
    const dst = sel ? envioById(sel.value) : null;
    if (!dst){ toast('Elige un envío de destino'); return; }
    const modo = (div.querySelector('input[name="mvModo"]:checked') || {}).value || 'mover';
    if (modo === 'consolidar'){
      if (esEnvioConsolidado(src)){ toast('Este envío ya es un consolidado; quitale paquetes en vez de volver a consolidarlo'); return; }
      const snap = JSON.stringify(state);
      const r = crearEnvioConsolidado([src, dst]);
      if (!r.ok){ toast(r.error || 'No se pudo consolidar'); return; }
      div.remove(); save(); render(); openSheet(r.envio.id);
      ofrecerDeshacer('Envíos ' + src.code + ' y ' + dst.code + ' consolidados en ' + r.envio.code, snap);
      return;
    }
    const snap = JSON.stringify(state);
    const mover = src.productos.filter((p, i) => marcados.has(i));
    if (!mover.length){ toast('No hay productos marcados'); return; }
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

function crearPreviaConsolidado(padre){
  const previa = document.createElement('aside');
  previa.className = 'sheet atras-previa';
  previa.setAttribute('aria-hidden', 'true');
  previa.setAttribute('inert', '');
  const st = statusOf(padre), tone = STATUS[st] || 'gray';
  previa.innerHTML = `<div class="sheet-head">
    <div class="sheet-id"><b>${esc(padre.code || padre.id)}</b><span class="pill st-pill ${tone}">${estadoPillHtml(st, tone)}</span></div>
    <div class="sheet-tools"><button type="button" class="btn sm" tabindex="-1">Guardar</button><button type="button" class="btn sm plain" tabindex="-1" aria-hidden="true">✕</button></div>
  </div>
  <div class="sheet-scroll">${panelHtml(padre)}</div>`;
  return previa;
}

function atrasInicioGesto(){
  clearTimeout(atrasLimpiezaTimer);
  if (atrasRaf){ cancelAnimationFrame(atrasRaf); atrasRaf = 0; }
  if (atrasGesto && atrasGesto.previa) atrasGesto.previa.remove();
  document.querySelectorAll('.sheet.atras-previa').forEach(x => x.remove());
  if (atrasGesto) atrasRestaurar(atrasGesto);
  document.documentElement.classList.remove('atras-saliendo');
  atrasGesto = null;
  const hoja = document.getElementById('sheet');
  const vol = document.querySelector('.vol-overlay');
  const filtros = document.querySelector('.filtros-overlay.on');
  const buscar = document.querySelector('.search-mini');
  if (vol){
    const modal = vol.querySelector('.modal');
    atrasGesto = { tipo:'vol', el: vol, modal,
      baseModal: modal ? getComputedStyle(modal).transform : 'none' };
  } else if (filtros){
    const modal = filtros.querySelector('.modal');
    atrasGesto = { tipo:'vol', el: filtros, modal,
      baseModal: modal ? getComputedStyle(modal).transform : 'none' };
  } else if (sheetId && hoja){
    // Al volver de un paquete incluido, detrás debe verse la ficha de su
    // consolidado (la pantalla anterior real), no la lista principal.
    let previa = null;
    const padre = sheetBackId ? envioById(sheetBackId) : null;
    if (padre){
      previa = crearPreviaConsolidado(padre);
      hoja.parentNode.insertBefore(previa, hoja);
    }
    atrasGesto = { tipo:'hoja', el: hoja, bg: document.querySelector('.sheet-bg'),
      base: getComputedStyle(hoja).transform, previa };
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
    if (g.bg && !g.previa) g.bg.style.opacity = String(Math.max(0, 1 - p));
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
  if (g && g.previa) g.previa.remove();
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
    const filtros = !!document.querySelector('.filtros-overlay.on');
    const buscando = document.body && document.body.classList && document.body.classList.contains('buscar-abierto');
    const consumir = !!vol || filtros || !!sheetId || !!buscando || checked.size > 0 || !!modoSel;
    pb.consumir(consumir);
  } catch (e) {}
}
window.__marcarAtrasNativo = marcarAtrasNativo;
window.__atrasAndroid = function(){
  if (document.querySelector('.filtros-overlay.on')){ cerrarFiltrosMovil(); return 'seleccion'; }
  if (document.querySelector('.vol-overlay')){ cerrarVolModal(); return 'seleccion'; }
  if (sheetId){ volverAtrasHoja(); return 'seleccion'; }
  if (document.body.classList.contains('buscar-abierto')){ cerrarBusqueda(); return 'seleccion'; }
  if (checked.size || modoSel){
    checked.clear(); modoSel = false; renderRows();
    return 'seleccion';
  }
  return 'salir';
};

function estaEscribiendo(el){
  if (!el) return false;
  const tag = String(el.tagName || '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!el.isContentEditable;
}
document.addEventListener('keydown', ev => {
  const k = String(ev.key || '').toLowerCase();
  const ctrl = ev.ctrlKey || ev.metaKey;
  if (ev.key === 'Escape' && document.querySelector('.filtros-overlay.on')){ cerrarFiltrosMovil(); return; }
  if (ev.key === 'Escape' && document.querySelector('.vol-overlay')){ cerrarVolModal(); return; }
  if (ev.key === 'Escape' && sheetId){ volverAtrasHoja(); return; }
  if (ev.key === 'Escape' && document.body.classList.contains('buscar-abierto')){
    cerrarBusqueda();
    return;
  }
  if (ctrl && k === 'k'){ ev.preventDefault(); $('#q').focus(); $('#q').select(); return; }
  if (ctrl && k === 'n'){ ev.preventDefault(); crearNuevo(); return; }
  if (ctrl && k === 's'){ ev.preventDefault(); flushSave().then(() => toast('Guardado')); return; }
  if (ctrl && k === 'z' && !estaEscribiendo(ev.target) && undoSnapshot){ ev.preventDefault(); deshacerUltimo(); return; }
  if (ev.key === '/' && !ctrl && !estaEscribiendo(ev.target) && !hayOverlayAbierto() && !sheetId){
    if (document.body.classList.contains('vista-envios')){
      const q = $('#q');
      if (q){ ev.preventDefault(); q.focus(); q.select(); }
    }
  }
});

/* ------------------------------ sincronización ------------------------------ */
const SYNC_FIELDS = ['transporte','carpeta','endpoint','bucket','region','accessKey','secretKey','frase'];

/* Aviso en tiempo real por Cloudflare Durable Object + WebSocket. Es opcional:
   si falla, la sincronización periódica existente sigue funcionando igual. */
const SYNC_WS_URL = 'wss://prealert-sync.ale-aguilera-ve.workers.dev/ws';
let syncWs = null;
let syncWsFrase = '';
let syncWsTimer = null;
let syncWsEspera = 1000;
let syncWsSeq = 0;
let syncWsSyncTimer = null;

async function syncWsHash(frase){
  if (!(globalThis.crypto && crypto.subtle)) return '';
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(frase));
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
}
function cerrarSyncWs(){
  syncWsSeq++;
  if (syncWsTimer){ clearTimeout(syncWsTimer); syncWsTimer = null; }
  if (syncWs){
    const viejo = syncWs; syncWs = null;
    try { viejo.onclose = viejo.onerror = viejo.onmessage = viejo.onopen = null; viejo.close(); } catch (e) {}
  }
  syncWsFrase = '';
  syncWsEspera = 1000;
}
function programarReintentoSyncWs(){
  if (syncWsTimer) return;
  const espera = syncWsEspera;
  syncWsEspera = Math.min(30000, syncWsEspera * 2);
  syncWsTimer = setTimeout(() => { syncWsTimer = null; iniciarSyncWs(); }, espera);
}
function agendarSyncPorWs(){
  if (syncWsSyncTimer) return;
  syncWsSyncTimer = setTimeout(() => {
    syncWsSyncTimer = null;
    if (!autoSync || !TAURI) return;
    if (syncing || syncBlocking || dirty) { agendarSyncPorWs(); return; }
    syncRun({ silent: true });
  }, 150);
}
async function iniciarSyncWs(){
  if (!TAURI || typeof WebSocket === 'undefined') return;
  const frase = ((document.getElementById('sy_frase') || {}).value || '').trim();
  if (frase.length < 8){ cerrarSyncWs(); return; }
  if (syncWs && syncWsFrase === frase && (syncWs.readyState === 0 || syncWs.readyState === 1)) return;

  const seq = ++syncWsSeq;
  let token = '';
  try { token = await syncWsHash(frase); } catch (e) {}
  if (seq !== syncWsSeq) return;
  if (!token) return;
  if (syncWs){ try { syncWs.onclose = syncWs.onerror = syncWs.onmessage = syncWs.onopen = null; syncWs.close(); } catch (e) {} syncWs = null; }
  if (syncWsTimer){ clearTimeout(syncWsTimer); syncWsTimer = null; }

  let ws;
  try { ws = new WebSocket(SYNC_WS_URL + '?token=' + token); }
  catch (e) { syncWsFrase = frase; programarReintentoSyncWs(); return; }
  syncWs = ws; syncWsFrase = frase;
  ws.onopen = () => {
    if (syncWs !== ws) return;
    syncWsEspera = 1000;
    if (autoSync) agendarSyncPorWs();
  };
  ws.onmessage = ev => {
    if (syncWs !== ws) return;
    try {
      const d = JSON.parse(ev.data);
      if (d && d.type === 'change' && autoSync) agendarSyncPorWs();
    } catch (e) {}
  };
  ws.onclose = () => {
    if (syncWs !== ws) return;
    syncWs = null;
    programarReintentoSyncWs();
  };
  ws.onerror = () => { try { ws.close(); } catch (e) {} };
}
function avisarCambioSyncWs(){
  try { if (syncWs && syncWs.readyState === 1) syncWs.send(JSON.stringify({ type: 'change' })); } catch (e) {}
}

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
    iniciarSyncWs();
  } catch (e) { console.warn('sync_get_config', e); }
}

function syncToggle(){
  const sel = document.getElementById('sy_transporte');
  const esS3 = sel && sel.value === 's3';
  // R2/S3 ya no se usa: el Durable Object guarda también las imágenes.
  document.querySelectorAll('[data-s3]').forEach(el => { el.style.display = 'none'; });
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

/* Si el usuario edita mientras una sincronización está en vuelo, sus cambios
   viven solo en memoria hasta que termina la red. Cuando llegan cambios de
   otro equipo hay que unir ambas versiones: se parte de la base guardada al
   iniciar la sync y se aplican encima los cambios locales y los remotos. */
function mismoJson(a, b){
  if (a === b) return true;
  try { return JSON.stringify(a) === JSON.stringify(b); } catch (e) { return false; }
}
function esObjetoPlano(v){ return !!v && typeof v === 'object' && !Array.isArray(v); }
function mezclarListaId(base, local, fresh){
  const arr = v => Array.isArray(v) ? v : [];
  const bm = new Map(arr(base).filter(x => x && x.id != null).map(x => [x.id, x]));
  const fm = new Map(arr(fresh).filter(x => x && x.id != null).map(x => [x.id, x]));
  const out = [];
  const vistos = new Set();
  for (const l of arr(local)){
    if (!l || l.id == null) continue;
    vistos.add(l.id);
    const b = bm.get(l.id), f = fm.get(l.id);
    if (b === undefined) out.push(f !== undefined ? mezclarValor(undefined, l, f) : l);
    else if (f !== undefined) out.push(mezclarValor(b, l, f));
    else if (!mismoJson(l, b)) out.push(l); // lo editado localmente gana al borrado remoto
  }
  for (const f of arr(fresh)){
    if (!f || f.id == null || vistos.has(f.id)) continue;
    const b = bm.get(f.id);
    if (b === undefined || !mismoJson(f, b)) out.push(f);
  }
  return out;
}
function mezclarValor(base, local, fresh){
  if (mismoJson(local, base)) return fresh;   // solo cambió el remoto
  if (mismoJson(fresh, base)) return local;   // solo cambió el local
  if (Array.isArray(local) && Array.isArray(fresh)){
    const conId = a => a.every(x => x && typeof x === 'object' && x.id != null);
    if (conId(local) && conId(fresh) && (base == null || (Array.isArray(base) && conId(base))))
      return mezclarListaId(base, local, fresh);
    return local; // filas sin id u otra lista: gana el cambio local
  }
  if (esObjetoPlano(local) && esObjetoPlano(fresh)){
    const out = Object.assign({}, fresh);
    const claves = new Set([...Object.keys(local), ...Object.keys(esObjetoPlano(base) ? base : {})]);
    for (const k of claves){
      const b = esObjetoPlano(base) ? base[k] : undefined;
      if (mismoJson(local[k], b)) continue; // esa clave no la tocó el usuario
      out[k] = mezclarValor(b, local[k], fresh[k]);
    }
    return out;
  }
  return local; // mismo campo tocado en ambos: se conserva lo local
}
function mezclarEstadoLocal(base, local, fresh){
  if (!esObjetoPlano(base) || !esObjetoPlano(local) || !esObjetoPlano(fresh)) return local;
  const out = Object.assign({}, fresh);
  for (const k of Object.keys(local)){
    if (mismoJson(local[k], base[k])) continue; // sin cambio local: manda lo remoto
    out[k] = mismoJson(fresh[k], base[k]) ? local[k] : mezclarValor(base[k], local[k], fresh[k]);
  }
  return out;
}

async function syncRunInner(silent){
  const btn = document.getElementById('sy_run');
  const out = document.getElementById('sy_status');
  if (!TAURI){ if (!silent) toast('La sincronización solo funciona en la app instalada'); return; }
  const frase = (document.getElementById('sy_frase') || {}).value || '';
  if (frase.trim().length < 8){ if (!silent) toast('La frase debe tener al menos 8 caracteres'); return; }
  // Un sondeo silencioso sin cambios no debe guardar ni reescribir la base.
  if (dirty) await flushSave();
  if (!silent) await syncSave();
  if (!silent){
    if (btn) btn.disabled = true;
    if (out) out.textContent = 'Sincronizando…';
  }
  // Foto de partida para poder combinar lo que se edite durante la red.
  const baseSync = JSON.stringify(state);
  const versionSync = stateVersion;
  try {
    // La red puede tardar: la interfaz sigue viva y los guardados esperan aquí.
    syncBlocking = true;
    const r = await TAURI.invoke('sync_run');
    // Recargar desde la base solo si llegaron cambios de otro equipo (o si la
    // sincronización la pidió el usuario). En la automática silenciosa, lo
    // normal es que solo se suban los cambios propios: recargar y redibujar
    // ahí haría perder el foco mientras se escribe.
    const aplicadas = Number(r && r.aplicadas) || 0;
    const huboCambios = (Number(r && r.enviadas) || 0) > 0 || aplicadas > 0 ||
      (Number(r && r.imagenesSubidas) || 0) > 0 || (Number(r && r.imagenesBajadas) || 0) > 0 ||
      (Number(r && r.conflictos) || 0) > 0;
    if ((Number(r && r.enviadas) || 0) > 0 || (Number(r && r.imagenesSubidas) || 0) > 0){
      avisarCambioSyncWs();
    }
    if (!silent || aplicadas > 0 || (Number(r && r.imagenesBajadas) || 0) > 0){
      const fresh = await STORE.load();
      if (fresh){
        const recien = normalize(fresh);
        // Si se editó durante la sync, se aplican esos cambios sobre lo que
        // acaba de llegar del otro equipo en vez de descartarlos.
        state = (stateVersion !== versionSync)
          ? mezclarEstadoLocal(JSON.parse(baseSync), state, recien)
          : recien;
        invalidarFilas();
      }
      render();
      if (sheetId){
        const bodySheet = document.getElementById('sheetBody');
        const editando = bodySheet && bodySheet.contains(document.activeElement);
        if (!envioById(sheetId)) closeSheet();
        else if (!editando) refreshSheet();
      }
    }
    const hayCambiosLocales = stateVersion !== versionSync;
    if (hayCambiosLocales){
      // Se conservan los cambios locales hechos durante la red; se guardan y
      // se suben en el ciclo siguiente (no se marca todo como sincronizado).
      dirty = true;
      pendingSync = true;
      programarSync();
    } else {
      pendingSync = false;
      try { localStorage.removeItem('prealertapp.pending'); } catch (e) {}
    }
    lastSync = new Date().toISOString();
    updateSyncBadge();
    if (out && (!silent || huboCambios)) {
      const img = (r.imagenesSubidas || r.imagenesBajadas)
        ? ` · imágenes +${r.imagenesSubidas}/-${r.imagenesBajadas}` : '';
      out.textContent = `Enviadas ${r.enviadas} · aplicadas ${r.aplicadas} · omitidas ${r.omitidas}${img}`;
    }
    if (out && silent && !huboCambios && out.textContent !== 'Al día · sin cambios') out.textContent = 'Al día · sin cambios';
    if (!silent) toast('Sincronizado');
  } catch (e) {
    console.warn('sincronización', e);
    if (!silent){
      if (out) out.textContent = 'Error: ' + e;
      toast('Falló la sincronización');
    }
  } finally {
    if (btn) btn.disabled = false;
    liberarGuardadoSync();
  }
}

['sy_transporte'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('change', syncToggle);
});
(() => { const b = document.getElementById('sy_run'); if (b) b.addEventListener('click', syncRun); })();
  (() => { const c = document.getElementById('sy_auto'); if (c) c.addEventListener('change', () => setAutoSync(c.checked)); })();

// La configuración se guarda al editarla (con un pequeño retraso), no en cada
// sondeo automático: así no se escribe el archivo de configuración sin motivo.
let syncCfgTimer = null;
function programarGuardarSyncCfg(){
  clearTimeout(syncCfgTimer);
  syncCfgTimer = setTimeout(() => {
    syncSave().then(() => iniciarSyncWs()).catch(e => console.warn('sync_set_config', e));
  }, 500);
}
SYNC_FIELDS.forEach(f => {
  const el = document.getElementById('sy_' + f);
  if (!el) return;
  el.addEventListener('change', programarGuardarSyncCfg);
  if (el.tagName === 'INPUT') el.addEventListener('input', programarGuardarSyncCfg);
});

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
let syncingManual = false;
let autoSync = true;
let autoTimer = null;
// El equipo que modifica sube sus cambios ~0,7 s después de guardar. El otro
// consulta con la frecuencia elegida en Ajustes (3 s por defecto).

async function syncRun(opts){
  const silent = !!(opts && opts.silent);
  if (syncing) return;            // no encadenar sincronizaciones
  syncing = true;
  syncingManual = !silent;
  updateSyncBadge();
  try { await syncRunInner(silent); }
  finally {
    syncing = false; syncingManual = false; updateSyncBadge();
    // Lo que se haya editado mientras la red trabajaba se guarda ahora.
    if (dirty) void flushSave();
  }
}

function scheduleAutoSync(){
  clearInterval(autoTimer);
  if (!autoSync || !TAURI) return;
  autoTimer = setInterval(() => {
    if (document.hidden || dirty || syncing) return;
    syncRun({ silent: true });
  }, Math.max(1, Number(syncPollCfg) || 3) * 1000);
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
if (typeof window !== 'undefined' && window.addEventListener){
  // En PC, volver a la ventana (aunque no cambie visibilityState) sincroniza ya.
  window.addEventListener('focus', () => {
    if (autoSync && TAURI && !document.hidden) syncRun({ silent: true });
  });
}

window.__toast = toast;

/* ---------------- atajos: arrastrar y soltar archivos ---------------- */
if (typeof document !== 'undefined'){
  document.addEventListener('dragover', ev => {
    if (ev.dataTransfer && Array.from(ev.dataTransfer.types || []).includes('Files')){
      ev.preventDefault();
      ev.dataTransfer.dropEffect = 'copy';
    }
  });
  document.addEventListener('drop', async ev => {
    const dt = ev.dataTransfer; if (!dt) return;
    const files = Array.from(dt.files || []); if (!files.length) return;
    ev.preventDefault();
    const json = files.find(f => /\.json$/i.test(f.name) || f.type === 'application/json');
    if (json){
      try {
        const d = JSON.parse(await json.text());
        if (!d || !Array.isArray(d.envios)) throw new Error('El archivo no tiene envíos');
        if (!await confirmarAccion('¿Importar ' + json.name + '? Reemplaza los datos actuales.', { titulo:'Importar datos', aceptar:'Importar', peligro:true })) return;
        state = normalize(d); expanded.clear(); checked.clear(); invalidarFilas();
        save(); render(); toast('Datos importados');
      } catch (err) { toast('No se pudo importar: ' + (err.message || err)); }
      return;
    }
    const esImagen = f => !!f && ((f.type && f.type.indexOf('image/') === 0) ||
      /\.(png|jpe?g|webp|gif|bmp|heic|heif|avif)$/i.test(f.name || ''));
    const imgs = files.filter(esImagen);
    if (!imgs.length){ toast('Suelta imágenes o un archivo JSON'); return; }
    let keys = [];
    const e = sheetId ? envioById(sheetId) : null;
    // Soltar sobre un producto (su miniatura o cualquier parte de la fila) va a
    // ESE producto; si se sueltan varias imágenes, siguen con los siguientes.
    const prodRow = ev.target && ev.target.closest ? ev.target.closest('.prod') : null;
    if (prodRow && e){
      const desde = Number(prodRow.dataset.pi) || 0;
      keys = (e.productos || []).slice(desde).map((_, j) => e.id + ':' + (desde + j));
    }
    if (!keys.length){
      const thumb = ev.target && ev.target.closest ? ev.target.closest('.pthumb') : null;
      if (thumb && thumb.dataset.img) keys = [thumb.dataset.img];
    }
    if (!keys.length && pasteTarget) keys = [pasteTarget];
    if (!keys.length && e) keys = (e.productos || []).map((_, i) => e.id + ':' + i);
    if (!keys.length){ toast('Abre un envío y suelta la imagen sobre un producto'); return; }
    for (let i = 0; i < imgs.length && i < keys.length; i++) await setImage(keys[i], imgs[i]);
  });
}

/* ---------------- ajustes nuevos ---------------- */
(() => {
  const $id = id => document.getElementById(id);
  const avOn = $id('avOn'), avDias = $id('avDias'), avHora = $id('avHora'), reparto = $id('reparto');
  const avSinTracking = $id('avSinTracking'), avSinPrealerta = $id('avSinPrealerta'), avEnCasillero = $id('avEnCasillero');
  const guardarAvisos = () => {
    avisosCfg.activo = !!(avOn && avOn.checked);
    avisosCfg.dias = Math.max(1, Math.floor(num(avDias && avDias.value)) || 15);
    avisosCfg.hora = Math.max(0, Math.min(23, Math.floor(num(avHora && avHora.value)) || 9));
    avisosCfg.sinTracking = !!(avSinTracking && avSinTracking.checked);
    avisosCfg.sinPrealerta = !!(avSinPrealerta && avSinPrealerta.checked);
    avisosCfg.enCasillero = !!(avEnCasillero && avEnCasillero.checked);
    cfgSet('prealertapp.avisos', avisosCfg);
    programarAvisos();
    toast(avisosCfg.activo ? 'Recordatorios guardados' : 'Recordatorios desactivados');
  };
  if (avOn) avOn.addEventListener('change', guardarAvisos);
  if (avDias) avDias.addEventListener('change', guardarAvisos);
  if (avHora) avHora.addEventListener('change', guardarAvisos);
  if (avSinTracking) avSinTracking.addEventListener('change', guardarAvisos);
  if (avSinPrealerta) avSinPrealerta.addEventListener('change', guardarAvisos);
  if (avEnCasillero) avEnCasillero.addEventListener('change', guardarAvisos);
  const avProbar = $id('avProbar');
  if (avProbar) avProbar.addEventListener('click', () => {
    if (window.prealertBack && typeof window.prealertBack.probarAviso === 'function'){
      window.prealertBack.probarAviso();
      toast('Aviso de prueba enviado');
    } else toast('Los avisos solo funcionan en Android');
  });
  if (reparto) reparto.addEventListener('change', ev => {
    repartoFleteCfg = ev.target.value;
    cfgSet('prealertapp.reparto', repartoFleteCfg);
    if (sheetId){ refreshSheet(); refreshRow(sheetId); }
    const txt = ev.target.selectedOptions && ev.target.selectedOptions[0] ? ev.target.selectedOptions[0].textContent : repartoFleteCfg;
    toast('Reparto del flete: ' + txt);
  });
  const bkAuto = $id('bkAuto'), bkKeep = $id('bkKeep'), bkNow = $id('bkNow');
  if (bkAuto) bkAuto.addEventListener('change', () => {
    backupCfg.auto = !!bkAuto.checked; cfgSet('prealertapp.backup', backupCfg);
    pintarBackups(); if (backupCfg.auto) programarBackupAutomatico();
  });
  if (bkKeep) bkKeep.addEventListener('change', () => {
    backupCfg.keep = Math.max(1, Math.min(100, Math.floor(num(bkKeep.value)) || 7));
    cfgSet('prealertapp.backup', backupCfg); pintarBackups();
  });
  const bkCada = $id('bkCada');
  if (bkCada) bkCada.addEventListener('change', () => {
    backupCfg.cadaDias = Math.max(1, Math.min(30, Math.floor(num(bkCada.value)) || 1));
    bkCada.value = backupCfg.cadaDias;
    cfgSet('prealertapp.backup', backupCfg); pintarBackups();
  });
  if (bkNow) bkNow.addEventListener('click', () => hacerBackup(true));
  const bkList = $id('bkList');
  if (bkList) bkList.addEventListener('click', ev => {
    const r = ev.target.closest('[data-bk-restore]');
    if (r){ restaurarBackup(r.dataset.bkRestore); return; }
    const d = ev.target.closest('[data-bk-del]');
    if (d) borrarBackup(d.dataset.bkDel);
  });
  const papList = $id('papList');
  if (papList) papList.addEventListener('click', ev => {
    const r = ev.target.closest('[data-restaurar]');
    if (r){ restaurarDePapelera(r.dataset.restaurar); return; }
    const d = ev.target.closest('[data-borrar-def]');
    if (d) borrarDefinitivo(d.dataset.borrarDef);
  });
  const papVaciar = $id('papVaciar');
  if (papVaciar) papVaciar.addEventListener('click', vaciarPapelera);
  const papDias = $id('papDias');
  if (papDias) papDias.addEventListener('change', () => {
    papeleraCfg.dias = Math.max(1, Math.min(365, Math.floor(num(papDias.value)) || 30));
    cfgSet('prealertapp.papelera', papeleraCfg);
    purgarPapelera();
    if (view === 'ajustes') renderAjustes();
  });
  const histOn = $id('histOn');
  if (histOn) histOn.addEventListener('change', () => {
    historialCfg.visible = !!histOn.checked;
    cfgSet('prealertapp.historial', { visible: historialCfg.visible });
    if (sheetId){ refreshSheet(); refreshRow(sheetId); }
    toast(historialCfg.visible ? 'Historial visible' : 'Historial oculto; se sigue registrando');
  });
  const dupOn = $id('dupOn');
  if (dupOn) dupOn.addEventListener('change', () => {
    duplicarCfg = !!dupOn.checked;
    cfgSet('prealertapp.duplicar', duplicarCfg);
    if (sheetId){ refreshSheet(); refreshRow(sheetId); }
    toast(duplicarCfg ? 'Opción Duplicar activada' : 'Opción Duplicar desactivada');
  });
  const syPoll = $id('sy_poll');
  if (syPoll) syPoll.addEventListener('change', ev => {
    const n = Number(ev.target.value);
    syncPollCfg = SYNC_POLL_OPCIONES.includes(n) ? n : 3;
    cfgSet('prealertapp.syncPoll', syncPollCfg);
    scheduleAutoSync();
    const txt = ev.target.selectedOptions && ev.target.selectedOptions[0] ? ev.target.selectedOptions[0].textContent : (syncPollCfg + ' s');
    toast('Sincronización automática: ' + txt);
  });
  const umbRetraso = $id('umbRetraso'), umbAtasco = $id('umbAtasco');
  const guardarUmbrales = () => {
    const lim = (v, def) => { const n = Math.floor(Number(v)); return (isFinite(n) && n >= 1 && n <= 365) ? n : def; };
    umbralesCfg.retraso = lim(umbRetraso && umbRetraso.value, 45);
    umbralesCfg.atasco = lim(umbAtasco && umbAtasco.value, 15);
    if (umbRetraso) umbRetraso.value = umbralesCfg.retraso;
    if (umbAtasco) umbAtasco.value = umbralesCfg.atasco;
    cfgSet('prealertapp.umbrales', umbralesCfg);
    if (view === 'envios' || view === 'archivados'){ renderTabs(); renderRows(); }
    if (view === 'resumen') renderResumen();
    toast('Umbrales guardados');
  };
  if (umbRetraso) umbRetraso.addEventListener('change', guardarUmbrales);
  if (umbAtasco) umbAtasco.addEventListener('change', guardarUmbrales);
  const imgMax = $id('imgMax');
  if (imgMax) imgMax.addEventListener('change', ev => {
    const n = Number(ev.target.value);
    imgMaxCfg = [200, 260, 400, 600].includes(n) ? n : 260;
    cfgSet('prealertapp.imgMax', imgMaxCfg);
    toast('Imágenes nuevas: hasta ' + imgMaxCfg + ' px');
  });
  const repCsv = $id('repCsv'), repPdf = $id('repPdf'), repShare = $id('repShare');
  if (repCsv) repCsv.addEventListener('click', () => exportarReporte('csv'));
  if (repPdf) repPdf.addEventListener('click', () => exportarReporte('pdf'));
  if (repShare) repShare.addEventListener('click', () => exportarReporte('compartir'));
})();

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
    const revertidos = revertirConsolidadosViejos();
    const reconciliados = reconciliarConsolidados();
    if (migrarVolumenLocal() || revertidos || reconciliados) save();
    invalidarFilas();
    purgarPapelera(true);
    try { pendingSync = localStorage.getItem('prealertapp.pending') === '1'; } catch (e) {}
    applyTheme(currentTheme());
    updateSyncBadge();
    render();
    if (revertidos) setTimeout(() => toast('Se deshizo la consolidación anterior: sus paquetes volvieron a Envíos para usar el formato nuevo'), 700);
    programarAvisos();
    programarBackupAutomatico();
    setInterval(programarBackupAutomatico, 6 * 60 * 60 * 1000);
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
