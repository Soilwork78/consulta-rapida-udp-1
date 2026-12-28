// Versión sin conexión: un solo archivo HTML con todo el código incluido (sin red, sin servidor).
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const r = await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', loader: { '.glb': 'binary' }, write: false });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
let html = readFileSync('index.html', 'utf8');
html = html.replace('<script type="module" src="./dist/app.js"></script>', () => `<script>${js}</script>`);
html = html.replace('<title>', '<title>(sin conexión) ');
mkdirSync('offline', { recursive: true });
writeFileSync('offline/atlas-dispositivos-sin-conexion.html', html);
console.log('offline/atlas-dispositivos-sin-conexion.html', (html.length / 1024).toFixed(0), 'KB');
