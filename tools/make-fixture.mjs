// Genera un seed de ejemplo con la misma forma que usaba la app, sin datos reales.
import fs from 'node:fs';
import crypto from 'node:crypto';

const uuid = () => crypto.randomUUID();
const iso = (d) => d.toISOString().slice(0, 10);
const hoy = new Date('2026-12-10T00:00:00Z');
const menos = (n) => { const d = new Date(hoy); d.setUTCDate(d.getUTCDate() - n); return iso(d); };

const casilleros = ['Casillero Uno (USA · Miami)', 'Casillero Dos (Colombia · Cúcuta)', 'Casillero Tres (España · Lugo)'];
const tiendas = ['Tienda A', 'Tienda B', 'Tienda C', 'Tienda D', 'Tienda E'];
const tipos = ['Aéreo', 'Marítimo', 'Sin definir'];

const envios = [];
let productos = 0;
for (let i = 0; i < 60; i++) {
  const dias = 5 + i * 2;
  const fechaPedido = menos(dias);
  const tieneCasillero = i % 3 !== 0;
  const entregado = i % 6 === 0;
  const enTransito = !entregado && tieneCasillero && i % 2 === 0;
  const e = {
    id: uuid(),
    code: 'ENV-' + String(i + 1).padStart(3, '0'),
    tracking: i % 9 === 0 ? '' : 'TRK' + String(100000 + i * 13),
    casillero: tieneCasillero ? casilleros[i % casilleros.length] : '',
    tienda: tiendas[i % tiendas.length],
    tipo: tipos[i % tipos.length],
    fechaPedido,
    fechaCasillero: tieneCasillero ? menos(dias - 2) : '',
    fechaEnvio: enTransito || entregado ? menos(dias - 4) : '',
    fechaEntrega: entregado ? menos(dias - 6) : '',
    peso: Number((0.5 + (i % 7) * 0.4).toFixed(2)),
    costoUsd: Number((5 + (i % 11) * 3.5).toFixed(2)),
    tasaBcv: 36.5,
    tasaUsdt: 38.2,
    notas: '',
    prealertado: i % 4 !== 0 && (i % 9 !== 0),
    prealertaFecha: i % 4 !== 0 ? fechaPedido : '',
    productos: [],
  };
  const cuantos = i < 24 ? 4 : 3;
  for (let j = 0; j < cuantos; j++) {
    e.productos.push({
      id: uuid(),
      nombre: 'Producto ' + (j + 1),
      valor: Number((9.99 + j * 15).toFixed(2)),
      cant: 1,
      imagen: '',
    });
    productos++;
  }
  envios.push(e);
}

const filasBase = [
  ['Casillero', 'Ejemplo-000'],
  ['Nombre', 'Nombre Apellido'],
  ['Teléfono', '000-000-0000'],
  ['Dirección', 'Calle Ejemplo, edificio 1, piso 2'],
  ['Ciudad', 'Ciudad de ejemplo'],
  ['País', 'Estados Unidos'],
];

const direcciones = casilleros.concat(casilleros).slice(0, 6).map((nombre, i) => ({
  id: uuid(),
  nombre,
  subtitulo: ['Miami, USA', 'Delaware, USA', 'Madrid, ES'][i % 3],
  filas: filasBase.map(([k, v]) => ({ k, v })),
}));

const out = { version: 1, envios, direcciones };
fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
console.log('envíos:', envios.length, 'productos:', productos, 'direcciones:', direcciones.length);
