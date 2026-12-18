// Guarda la app completa para abrirla sin conexión.
// VERSION y ARCHIVOS los escribe `npm run sellar`: no los edites a mano.
const VERSION = 'dc0e9d297b';
const ARCHIVOS = [
  './',
  'index.html',
  'estilos.css',
  'app.js',
  'manifest.json',
  'datos/avisos.js',
  'datos/cierre.js',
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
  'datos/personaje.js',
  'datos/personaje.json',
  'datos/respaldo.js',
  'fuentes/inter.woff2',
  'fuentes/texturina.woff2',
  'ia/sin-ia.js',
  'iconos/icono-192.png',
  'iconos/icono-512.png',
  'iconos/icono-maskable-512.png',
  'imagenes/personaje/audifonos_puestos.webp',
  'imagenes/personaje/balon.webp',
  'imagenes/personaje/banca.webp',
  'imagenes/personaje/banda_puesta.webp',
  'imagenes/personaje/banderines.webp',
  'imagenes/personaje/baston_mano.webp',
  'imagenes/personaje/birrete_puesto.webp',
  'imagenes/personaje/boina_puesta.webp',
  'imagenes/personaje/bolso_puesto.webp',
  'imagenes/personaje/bonsai.webp',
  'imagenes/personaje/botella-agua.webp',
  'imagenes/personaje/brazo_d.webp',
  'imagenes/personaje/brazo_i.webp',
  'imagenes/personaje/bufanda_puesta.webp',
  'imagenes/personaje/caballete.webp',
  'imagenes/personaje/cabeza.webp',
  'imagenes/personaje/caja_herramientas.webp',
  'imagenes/personaje/caja_registradora.webp',
  'imagenes/personaje/calculadora.webp',
  'imagenes/personaje/camara_puesta.webp',
  'imagenes/personaje/campana.webp',
  'imagenes/personaje/capa_corta_puesta.webp',
  'imagenes/personaje/capa_larga_atras.webp',
  'imagenes/personaje/capa_larga_cuello.webp',
  'imagenes/personaje/carta.webp',
  'imagenes/personaje/ceja_d.webp',
  'imagenes/personaje/ceja_i.webp',
  'imagenes/personaje/cojin.webp',
  'imagenes/personaje/corbatin_puesto.webp',
  'imagenes/personaje/corona_puesta.webp',
  'imagenes/personaje/cuerda.webp',
  'imagenes/personaje/cuerpo.webp',
  'imagenes/personaje/delantal_puesto.webp',
  'imagenes/personaje/estanteria.webp',
  'imagenes/personaje/farol_mano.webp',
  'imagenes/personaje/farol_papel.webp',
  'imagenes/personaje/florero.webp',
  'imagenes/personaje/gafas_puestas.webp',
  'imagenes/personaje/globo.webp',
  'imagenes/personaje/gorro_puesto.webp',
  'imagenes/personaje/guitarra.webp',
  'imagenes/personaje/lampara.webp',
  'imagenes/personaje/lapiz_puesto.webp',
  'imagenes/personaje/libreta.webp',
  'imagenes/personaje/libro.webp',
  'imagenes/personaje/llaves.webp',
  'imagenes/personaje/lupa.webp',
  'imagenes/personaje/maceta.webp',
  'imagenes/personaje/maletin.webp',
  'imagenes/personaje/mancuernas.webp',
  'imagenes/personaje/manta.webp',
  'imagenes/personaje/mechon.webp',
  'imagenes/personaje/medalla_puesta.webp',
  'imagenes/personaje/mochila_atras.webp',
  'imagenes/personaje/mochila_correas.webp',
  'imagenes/personaje/morral_puesto.webp',
  'imagenes/personaje/munequera_d.webp',
  'imagenes/personaje/munequera_i.webp',
  'imagenes/personaje/ojo_d.webp',
  'imagenes/personaje/ojo_i.webp',
  'imagenes/personaje/oreja_d.webp',
  'imagenes/personaje/oreja_i.webp',
  'imagenes/personaje/pajarito.webp',
  'imagenes/personaje/paleta.webp',
  'imagenes/personaje/panoleta_puesta.webp',
  'imagenes/personaje/panuelo_puesto.webp',
  'imagenes/personaje/piedras.webp',
  'imagenes/personaje/pies.webp',
  'imagenes/personaje/pila_libros.webp',
  'imagenes/personaje/pin_puesto.webp',
  'imagenes/personaje/pinceles.webp',
  'imagenes/personaje/portarretratos.webp',
  'imagenes/personaje/pulsera_puesta.webp',
  'imagenes/personaje/reloj_arena.webp',
  'imagenes/personaje/reloj_puesto.webp',
  'imagenes/personaje/tapete.webp',
  'imagenes/personaje/taza.webp',
  'imagenes/personaje/telefono.webp',
  'imagenes/personaje/telescopio.webp',
  'imagenes/personaje/tenis_puestos.webp',
  'imagenes/personaje/termo.webp',
  'imagenes/personaje/tetera.webp',
  'imagenes/personaje/toalla_puesta.webp',
  'imagenes/personaje/ukelele.webp',
  'imagenes/personaje/vela.webp',
  'pantallas/ajustes.js',
  'pantallas/arco.js',
  'pantallas/avisos.js',
  'pantallas/botin.js',
  'pantallas/campos.js',
  'pantallas/captura.js',
  'pantallas/cofre.js',
  'pantallas/conversacion.js',
  'pantallas/cuarto.js',
  'pantallas/cuenta.js',
  'pantallas/dibujo-cofre.js',
  'pantallas/dibujo-personaje.js',
  'pantallas/editor.js',
  'pantallas/escena.js',
  'pantallas/figura.js',
  'pantallas/forma-jefe.js',
  'pantallas/formato.js',
  'pantallas/hardcore.js',
  'pantallas/hoy.js',
  'pantallas/jefe.js',
  'pantallas/jefes.js',
  'pantallas/mazmorra.js',
  'pantallas/misiones.js',
  'pantallas/noche.js',
  'pantallas/personaje.js',
  'pantallas/primer-uso.js',
  'pantallas/probabilidades.js',
  'pantallas/puerta.js',
  'pantallas/regreso.js',
  'pantallas/reloj.js',
  'pantallas/rescate.js',
  'pantallas/respuesta.js',
  'pantallas/sello.js',
  'pantallas/tarjeta-jefe.js',
  'pantallas/tenir.js',
  'pantallas/tentaciones.js',
  'pantallas/testigo.js',
  'pantallas/ui.js',
  'reglas/avisos.js',
  'reglas/azar.js',
  'reglas/botin.js',
  'reglas/cierre.js',
  'reglas/cofre.js',
  'reglas/config.js',
  'reglas/fecha.js',
  'reglas/inventario.js',
  'reglas/jefes.js',
  'reglas/misiones.js',
  'reglas/niveles.js',
  'reglas/partida.js',
  'reglas/personaje.js',
  'reglas/plantillas.js',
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
