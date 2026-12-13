// Server local pentru pagină: node tools/server.mjs  ->  http://127.0.0.1:8080
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const radacina = resolve(fileURLToPath(new URL('../docs', import.meta.url)));
const port = Number(process.env.PORT || 8080);
const tipuri = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

createServer(async (cerere, raspuns) => {
  try {
    let cale = decodeURIComponent(new URL(cerere.url, 'http://x').pathname);
    if (cale.endsWith('/')) cale += 'index.html';
    const fisier = resolve(join(radacina, cale));
    if (!fisier.startsWith(radacina + sep)) throw new Error('în afara folderului');
    const continut = await readFile(fisier);
    raspuns.writeHead(200, { 'Content-Type': tipuri[extname(fisier)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    raspuns.end(continut);
  } catch {
    raspuns.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    raspuns.end('Nu există.');
  }
}).listen(port, '127.0.0.1', () => console.log(`xcience: http://127.0.0.1:${port}`));
