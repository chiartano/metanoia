// El vigilante: una tarea diaria de GitHub Actions. Si ya no queda ningún aviso por
// llegar, la app lleva días sin abrirse (cada vez que se abre deja 3 días programados):
// entonces el zorro manda una búsqueda. Como corre una vez al día, nunca manda más de una.
//
// Necesita el secreto NTFY_TEMA del repositorio (el tema que aparece en Ajustes). Sin él,
// no hace nada. APP_URL y ZONA tienen valores por defecto.
import { accionesDe, idDeAviso, necesitaBusqueda } from '../reglas/avisos.js';

const SERVIDOR = 'https://ntfy.sh';
const tema = process.env.NTFY_TEMA?.trim();
const app = process.env.APP_URL || 'https://chiartano.github.io/metanoia/';
const zona = process.env.ZONA || 'America/Bogota';

if (!tema) {
  console.log('Sin NTFY_TEMA: no hay a quién avisar.');
  process.exit(0);
}

const respuesta = await fetch(`${SERVIDOR}/${tema}/json?poll=1&sched=1&since=all`);
if (!respuesta.ok) throw new Error(`ntfy respondió ${respuesta.status}`);
const mensajes = (await respuesta.text()).split('\n').filter(Boolean).map((linea) => JSON.parse(linea));

if (!necesitaBusqueda(mensajes, Date.now() / 1000)) {
  console.log('La app tiene avisos programados: el usuario anda cerca.');
  process.exit(0);
}

const fecha = new Date().toLocaleDateString('en-CA', { timeZone: zona });
const id = idDeAviso('busqueda', fecha);
const parametros = new URLSearchParams({
  title: 'Te espero',
  click: new URL(`#respuesta/${id}.abrir`, app).href,
  tags: 'fox_face',
  icon: new URL('iconos/icono-192.png', app).href,
  actions: JSON.stringify(accionesDe(id, { app, servidor: SERVIDOR, tema })),
});
const envio = await fetch(`${SERVIDOR}/${tema}/${id}?${parametros}`, {
  method: 'POST', body: 'Te esperaba. Algo pequeño y ganamos el día.',
});
if (!envio.ok) throw new Error(`ntfy respondió ${envio.status}`);
console.log('Búsqueda enviada.');
