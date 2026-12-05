// Spaja src/ i content/ u jednu datoteku dist/index.html (bez vanjskih ovisnosti).
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { cargarContenido, root } from './contenido.mjs';

const read = (p) => readFileSync(join(root, p), 'utf8');

const data = cargarContenido();

const pkg = JSON.parse(read('package.json'));
const build = `${pkg.version} · ${new Date().toISOString().slice(0, 10)}`;

// "<" se kodira da sadržaj ne može zatvoriti <script> oznaku.
const json = JSON.stringify(data).replace(/</g, '\\u003c');
const js = read('src/app.js').replace('__BUILD__', () => build);
const css = read('src/styles.css');

const html = read('src/index.html')
  .replace('/*__CSS__*/', () => css)
  .replace('__DATA__', () => json)
  .replace('/*__JS__*/', () => js);

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/index.html'), html);
// Jedina datoteka uz index.html: ikona za početni zaslon iPhonea.
copyFileSync(join(root, 'src/apple-touch-icon.png'), join(root, 'dist/apple-touch-icon.png'));
console.log(`dist/index.html  ${(Buffer.byteLength(html) / 1024).toFixed(1)} kB  (${build})`);
