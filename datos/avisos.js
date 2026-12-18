// Avisos en el teléfono aunque la app esté cerrada o la pantalla bloqueada.
//
// Una PWA no puede programar avisos por su cuenta: se programan en ntfy.sh y los muestra
// la app ntfy de Android, suscrita a un tema secreto que solo conoce este teléfono.
// Cada aviso tiene un id: programarlo otra vez lo reemplaza, y se puede cancelar antes
// de que llegue. Sin tema, o sin conexión, no pasa nada: la app sigue igual.
import { accionesDe, debeBajar, planDeAvisos, respuestaDe, temaDeRespuestas } from '../reglas/avisos.js';
import { guardar, todos } from './db.js';
import { cambiarPerfil, leerPerfil } from './perfil.js';

const SERVIDOR = 'https://ntfy.sh';
const MAXIMO_MS = 3 * 24 * 60 * 60 * 1000 - 60_000; // ntfy.sh guarda hasta 3 días.
const MINIMO_MS = 15_000;
const ENVIADOS = 'metanoia-avisos'; // Lo último programado, para no repetir envíos.

const LETRAS = 'abcdefghijkmnpqrstuvwxyz23456789';
export const crearTema = () =>
  `metanoia-${Array.from(crypto.getRandomValues(new Uint8Array(18)), (n) => LETRAS[n % LETRAS.length]).join('')}`;

export const enlaceParaSuscribirse = (tema) => `ntfy://ntfy.sh/${tema}?display=METANOIA`;

const urlDeLaApp = (ruta = '#hoy') => new URL(ruta, location.href).href;

function leerEnviados() {
  try { return JSON.parse(localStorage.getItem(ENVIADOS)) ?? {}; } catch { return {}; }
}
function anotar(id, huella) {
  const enviados = leerEnviados();
  if (huella === null) delete enviados[id];
  else enviados[id] = huella;
  // Lo de hace más de una semana ya no sirve para saber si hubo respuesta.
  const semana = Date.now() - 7 * 86_400_000;
  for (const [clave, valor] of Object.entries(enviados)) if (Number(valor.split('|')[0]) < semana) delete enviados[clave];
  localStorage.setItem(ENVIADOS, JSON.stringify(enviados));
}
// Lo programado, con la hora en que llega o llegó.
const enviadosConHora = () => Object.entries(leerEnviados()).map(([id, huella]) => ({ id, en: Number(huella.split('|')[0]) }));

// `en`: Date en que debe llegar; sin ella, llega ya. `urgente` suena y vibra aunque el
// teléfono esté en silencio de notificaciones normales.
// La cara del zorro: ntfy solo acepta PNG o JPEG en una dirección pública.
const icono = () => new URL('iconos/icono-192.png', location.href).href;

async function enviar(tema, id, { titulo = 'METANOIA', texto, en = null, urgente = false, ruta, acciones = [] }) {
  const parametros = new URLSearchParams({ title: titulo, click: urlDeLaApp(ruta), tags: 'fox_face', icon: icono() });
  if (en) parametros.set('delay', String(Math.floor(en.getTime() / 1000)));
  if (urgente) parametros.set('priority', '5');
  if (acciones.length > 0) parametros.set('actions', JSON.stringify(acciones));
  // Texto plano y parámetros en la dirección: el navegador no necesita pedir permiso antes.
  const respuesta = await fetch(`${SERVIDOR}/${tema}/${id}?${parametros}`, { method: 'POST', body: texto });
  if (!respuesta.ok) throw new Error(`ntfy respondió ${respuesta.status}`);
}

// Programa un aviso solo si cambió algo desde la última vez.
async function programar(tema, id, aviso) {
  const falta = aviso.en - Date.now();
  if (falta < MINIMO_MS || falta > MAXIMO_MS) return;
  // La versión obliga a reenviar lo programado antes de que los avisos tuvieran botones.
  const huella = `${aviso.en.getTime()}|v5|${aviso.texto}`;
  if (leerEnviados()[id] === huella) return;
  await enviar(tema, id, aviso);
  anotar(id, huella);
}

async function cancelar(tema, id) {
  if (!(id in leerEnviados())) return;
  await fetch(`${SERVIDOR}/${tema}/${id}/delete`);
  anotar(id, null);
}

// Ningún aviso debe romper la app: si falla, se intenta la próxima vez que se abra.
const conTema = (trabajo) => async (...args) => {
  try {
    const { avisos } = await leerPerfil();
    if (avisos.tema) await trabajo(avisos, ...args);
  } catch (error) {
    console.warn('Aviso sin enviar:', error);
  }
};

// ---- Lo que usa la app ----

export async function activarAvisos() {
  const { avisos } = await leerPerfil();
  const tema = avisos.tema ?? crearTema();
  await cambiarPerfil({ avisos: { ...avisos, tema } });
  return tema;
}

export async function desactivarAvisos() {
  const { avisos } = await leerPerfil();
  for (const id of Object.keys(leerEnviados())) await cancelar(avisos.tema, id).catch(() => {});
  localStorage.removeItem(ENVIADOS);
  await cambiarPerfil({ avisos: { ...avisos, tema: null } });
}

export async function avisoDePrueba() {
  const { avisos } = await leerPerfil();
  await enviar(avisos.tema, 'prueba', { texto: 'Así te voy a avisar. Estoy pendiente de ti.', urgente: true });
}

const idDeFin = (partida) => `fin-${partida.id.slice(0, 13)}`;

export const avisarFinDePartida = conTema(({ tema }, partida, fin) => programar(tema, idDeFin(partida), {
  titulo: 'Tiempo cumplido',
  texto: `Se cumplió tu tiempo en «${partida.tarea.titulo}». Toca para terminar, o sigue si vas bien.`,
  en: fin,
  urgente: true,
}));

export const cancelarFinDePartida = conTema(({ tema }, partida) => cancelar(tema, idDeFin(partida)));

// ---- El personaje está pendiente ----

export const fechaLocal = (fecha) =>
  `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;

function aLaHora(diasDespues, hora) {
  const [h, m] = hora.split(':').map(Number);
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + diasDespues);
  fecha.setHours(h, m, 0, 0);
  return fecha;
}

// Textos del personaje, en primera persona. `primera`: el paso o la tarea que va primero
// ese día (ya en minúscula y sin punto final), o null.
export function textosDelDia(primera) {
  return {
    manana: primera
      ? `Buenos días. Lo primero: ${primera}. Solo el primer gesto.`
      : 'Buenos días. Antes de cualquier cosa, saquemos de tu cabeza lo pendiente del negocio. 2 minutos.',
    seguimiento: primera
      ? `Sigo aquí. Lo primero: ${primera}. Un primer movimiento, sin reloj.`
      : 'Sigo aquí. Abre la app y anota lo que te pesa: con eso ya arrancamos.',
    noche: 'Cerremos. ¿Qué va primero mañana?',
    busqueda: 'Te esperaba. Algo pequeño y ganamos el día.',
  };
}

// ---- Respuestas ----

// Las respuestas que se dieron con un botón sin abrir la app quedan en ntfy casi 3 días.
// Se copian aquí cada vez que se abre el recibidor.
export const traerRespuestas = conTema(async ({ tema }) => {
  const respuesta = await fetch(`${SERVIDOR}/${temaDeRespuestas(tema)}/json?poll=1&sched=1&since=all`);
  if (!respuesta.ok) return;
  const nuevas = (await respuesta.text()).split('\n').filter(Boolean)
    .map((linea) => { try { return JSON.parse(linea); } catch { return null; } })
    .filter((m) => m?.event === 'message').map(respuestaDe).filter(Boolean);
  if (nuevas.length > 0) await guardar({ respuestas: nuevas });
});

// Tocar un botón que abre la app, o el aviso mismo.
export const anotarRespuesta = (aviso, respuesta, ahora = new Date()) => guardar({
  respuestas: [{ id: `app:${aviso}:${respuesta}`, aviso, respuesta, en: ahora.toISOString(), via: 'app' }],
});

export const respuestasDe = async (aviso) => (await todos('respuestas')).filter((r) => r.aviso === aviso);

// ---- El plan de los próximos días ----

const HORA = { manana: 'manana', seguimiento: 'seguimiento', busqueda: 'seguimiento', noche: 'noche' };
const TITULO = { busqueda: 'Te espero' };

// Se llama cada vez que se abre el recibidor y al cerrar la noche. Deja programados los
// próximos 3 días (lo que ntfy guarda): mañana, recordatorio y noche, nunca más de 3 al
// día. Pasado mañana el recordatorio es la búsqueda, que se corre cada vez que se abre.
// `primeras`: lo que trae cada mañana (de lo decidido la noche antes), hoy, mañana y pasado.
// `ganado`: hoy ya es un día ganado. `cerrado`: hoy ya se cerró la noche.
export const programarDias = conTema(async (avisos, { primeras, ganado, cerrado }) => {
  const { tema } = avisos;
  const horas = { manana: avisos.manana, seguimiento: avisos.seguimiento, noche: avisos.noche ?? '20:00' };
  const respuestas = await todos('respuestas').catch(() => []);
  const reducido = debeBajar(enviadosConHora(), respuestas, Date.now());
  const fechas = [0, 1, 2].map((dias) => fechaLocal(aLaHora(dias, '12:00')));
  const plan = planDeAvisos({ fechas, ganado, cerrado, reducido });
  for (const id of plan.cancelar) await cancelar(tema, id);
  for (const { id, tipo, dia } of plan.programar) {
    const app = urlDeLaApp();
    await programar(tema, id, {
      titulo: TITULO[tipo] ?? 'METANOIA',
      texto: textosDelDia(primeras[dia] ?? null)[tipo],
      en: aLaHora(dia, horas[HORA[tipo]]),
      ruta: `#respuesta/${id}.abrir`,
      acciones: accionesDe(id, { app, servidor: SERVIDOR, tema }),
    });
  }
});
