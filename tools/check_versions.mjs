// Comprueba que la versión sea la misma en package.json, tauri.conf.json y
// Cargo.toml. La app muestra la de Cargo (app_version) y el empaquetado usa la
// de tauri.conf; si no coinciden, el instalador dice una versión y la app otra.
import fs from 'node:fs';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8')).version;
const conf = JSON.parse(fs.readFileSync('src-tauri/tauri.conf.json', 'utf8')).version;
const cargo = (fs.readFileSync('src-tauri/Cargo.toml', 'utf8').match(/^version\s*=\s*"([^"]+)"/m) || [])[1];

console.log('package.json:', pkg);
console.log('tauri.conf.json:', conf);
console.log('Cargo.toml:', cargo);

if (pkg !== conf || pkg !== cargo) {
  console.error('ERROR: las versiones no coinciden');
  process.exit(1);
}
