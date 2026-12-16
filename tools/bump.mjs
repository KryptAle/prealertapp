import fs from 'node:fs';

const nueva = process.argv[2];
if (!nueva) { console.log('uso: bump.mjs 1.3.1'); process.exit(1); }

const cambios = [];
let s = fs.readFileSync('package.json', 'utf8');
s = s.replace(/("version"\s*:\s*")[^"]+(")/, '$1' + nueva + '$2');
fs.writeFileSync('package.json', s);
cambios.push('package.json');

s = fs.readFileSync('src-tauri/tauri.conf.json', 'utf8');
s = s.replace(/("version"\s*:\s*")[^"]+(")/, '$1' + nueva + '$2');
fs.writeFileSync('src-tauri/tauri.conf.json', s);
cambios.push('tauri.conf.json');

s = fs.readFileSync('src-tauri/Cargo.toml', 'utf8');
s = s.replace(/^version\s*=\s*"[^"]+"/m, 'version = "' + nueva + '"');
fs.writeFileSync('src-tauri/Cargo.toml', s);
cambios.push('Cargo.toml');

console.log('version ' + nueva + ' en: ' + cambios.join(', '));
