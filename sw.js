// Guarda la app completa para abrirla sin conexión.
// VERSION y ARCHIVOS los escribe `npm run sellar`: no los edites a mano.
const VERSION = '081138dd4f';
const ARCHIVOS = [
  './',
  'index.html',
  'estilos.css',
  'app.js',
  'manifest.json',
  'datos/cofre.js',
  'datos/db.js',
  'datos/esquema.js',
  'datos/fila.js',
  'datos/hardcore.js',
  'datos/inventario.js',
  'datos/jefes.js',
  'datos/misiones.js',
  'datos/partida.js',
  'datos/perfil.js',
  'datos/respaldo.js',
  'fuentes/inter.woff2',
  'fuentes/texturina.woff2',
  'ia/sin-ia.js',
  'iconos/icono-192.png',
  'iconos/icono-512.png',
  'iconos/icono-maskable-512.png',
  'pantallas/ajustes.js',
  'pantallas/arco.js',
  'pantallas/botin.js',
  'pantallas/campos.js',
  'pantallas/captura.js',
  'pantallas/cofre.js',
  'pantallas/cuenta.js',
  'pantallas/dibujo-cofre.js',
  'pantallas/editor.js',
  'pantallas/escena.js',
  'pantallas/forma-jefe.js',
  'pantallas/formato.js',
  'pantallas/hardcore.js',
  'pantallas/hoy.js',
  'pantallas/jefe.js',
  'pantallas/jefes.js',
  'pantallas/mazmorra.js',
  'pantallas/misiones.js',
  'pantallas/personaje.js',
  'pantallas/primer-uso.js',
  'pantallas/probabilidades.js',
  'pantallas/puerta.js',
  'pantallas/regreso.js',
  'pantallas/reloj.js',
  'pantallas/rescate.js',
  'pantallas/sello.js',
  'pantallas/tarjeta-jefe.js',
  'pantallas/tentaciones.js',
  'pantallas/testigo.js',
  'pantallas/ui.js',
  'reglas/azar.js',
  'reglas/botin.js',
  'reglas/cofre.js',
  'reglas/config.js',
  'reglas/fecha.js',
  'reglas/inventario.js',
  'reglas/jefes.js',
  'reglas/misiones.js',
  'reglas/niveles.js',
  'reglas/partida.js',
  'reglas/racha.js',
  'reglas/rescate.js',
  'reglas/seleccion.js',
  'reglas/titulos.js',
  'reglas/xp.js',
];

// GitHub Pages comparte el dominio entre todos los proyectos: solo se tocan
// las cachés con este prefijo, para no borrar las de las otras apps.
const PREFIJO = 'metanoia-';
const CACHE = PREFIJO + VERSION;

self.addEventListener('install', (evento) => {
  evento.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // 'reload' evita guardar copias viejas de la caché HTTP.
    await cache.addAll(ARCHIVOS.map((ruta) => new Request(ruta, { cache: 'reload' })));
  })());
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil((async () => {
    for (const nombre of await caches.keys()) {
      if (nombre.startsWith(PREFIJO) && nombre !== CACHE) await caches.delete(nombre);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (evento) => {
  if (evento.data === 'activar') self.skipWaiting();
});

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  evento.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const guardado = await cache.match(request.mode === 'navigate' ? './' : request);
    return guardado ?? fetch(request);
  })());
});
