// Servidor local para desarrollo: http://localhost:5173
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../', import.meta.url));
const PUERTO = 5173;
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

createServer(async (peticion, respuesta) => {
  try {
    const { pathname } = new URL(peticion.url, 'http://localhost');
    const ruta = normalize(join(RAIZ, decodeURIComponent(pathname), pathname.endsWith('/') ? 'index.html' : ''));
    if (!ruta.startsWith(RAIZ) || ruta.split(sep).some((parte) => parte.startsWith('.'))) throw new Error('fuera');
    const contenido = await readFile(ruta);
    respuesta.writeHead(200, {
      'Content-Type': TIPOS[extname(ruta)] ?? 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    respuesta.end(contenido);
  } catch {
    respuesta.writeHead(404).end('No existe');
  }
}).listen(PUERTO, '127.0.0.1', () => console.log(`METANOIA en http://localhost:${PUERTO}`));
