// Server local pentru pagină: node unelte/server.mjs  ->  http://127.0.0.1:8080
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const radacina = resolve(fileURLToPath(new URL('../pagina', import.meta.url)));
const port = Number(process.env.PORT || 8080);
const tipuri = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
};

const adresa = `http://127.0.0.1:${port}`;

// Cu --deschide, pagina se deschide singură în browser (o folosește PORNESTE.bat).
function deschide() {
  if (!process.argv.includes('--deschide') || process.argv.includes('--fara-browser')) return;
  spawn('cmd', ['/c', 'start', '', adresa], { detached: true, stdio: 'ignore' }).unref();
}

const server = createServer(async (cerere, raspuns) => {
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
});

server.on('error', (e) => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.log(`Portul ${port} e ocupat: probabil aplicatia e deja pornita la ${adresa}`);
  deschide();
});

server.listen(port, '127.0.0.1', () => {
  console.log(`xcience: ${adresa}`);
  console.log('Lasa fereastra deschisa cat folosesti aplicatia. Inchide-o ca sa opresti.');
  deschide();
});
