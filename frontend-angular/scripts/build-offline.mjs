import fs from 'node:fs/promises';
import path from 'node:path';
// Completa public/caridad-sw.js con los archivos de esta compilación para que
// toda la aplicación (no solo lo visitado) quede disponible sin conexión.
const root = path.resolve('dist/prevencion-web/browser');
async function walk(dir) {
  let out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    out.push(...(e.isDirectory() ? await walk(p) : [p]));
  }
  return out;
}
const skip = (p) => p.endsWith('.map') || p.endsWith('caridad-sw.js') || p.endsWith('index.html') || p.endsWith('3rdpartylicenses.txt');
const assets = (await walk(root)).filter((p) => !skip(p)).map((p) => '/' + path.relative(root, p).replaceAll('\\', '/'));
const file = path.join(root, 'caridad-sw.js');
const sw = (await fs.readFile(file, 'utf8'))
  .replace('__BUILD__', String(Date.now()))
  .replace('/*__PRECACHE__*/[]', JSON.stringify(assets));
await fs.writeFile(file, sw);
console.log(`Copia sin conexión generada: ${assets.length} archivos en /caridad-sw.js (alcance: todo el sitio).`);
