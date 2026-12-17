// Avisos en el teléfono aunque la app esté cerrada o la pantalla bloqueada.
//
// Una PWA no puede programar avisos por su cuenta: se programan en ntfy.sh y los muestra
// la app ntfy de Android, suscrita a un tema secreto que solo conoce este teléfono.
// Cada aviso tiene un id: programarlo otra vez lo reemplaza, y se puede cancelar antes
// de que llegue. Sin tema, o sin conexión, no pasa nada: la app sigue igual.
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
  localStorage.setItem(ENVIADOS, JSON.stringify(enviados));
}

// `en`: Date en que debe llegar; sin ella, llega ya. `urgente` suena y vibra aunque el
// teléfono esté en silencio de notificaciones normales.
async function enviar(tema, id, { titulo = 'METANOIA', texto, en = null, urgente = false, ruta }) {
  const parametros = new URLSearchParams({ title: titulo, click: urlDeLaApp(ruta), tags: 'fox_face' });
  if (en) parametros.set('delay', String(Math.floor(en.getTime() / 1000)));
  if (urgente) parametros.set('priority', '5');
  // Texto plano y parámetros en la dirección: el navegador no necesita pedir permiso antes.
  const respuesta = await fetch(`${SERVIDOR}/${tema}/${id}?${parametros}`, { method: 'POST', body: texto });
  if (!respuesta.ok) throw new Error(`ntfy respondió ${respuesta.status}`);
}

// Programa un aviso solo si cambió algo desde la última vez.
async function programar(tema, id, aviso) {
  const falta = aviso.en - Date.now();
  if (falta < MINIMO_MS || falta > MAXIMO_MS) return;
  const huella = `${aviso.en.getTime()}|${aviso.texto}`;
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

const fechaLocal = (fecha) =>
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
      ? `Buenos días. Lo primero: ${primera}. 5 minutos.`
      : 'Buenos días. Antes de cualquier cosa, saquemos de tu cabeza lo pendiente del negocio. 2 minutos.',
    seguimiento: primera
      ? `Sigo aquí. ¿Le damos 5 minutos? Lo primero: ${primera}.`
      : 'Sigo aquí. ¿Le damos 5 minutos? Abre la app y anota lo que te pesa: con eso ya arrancamos.',
    noche: 'Cerremos. ¿Qué va primero mañana?',
    regreso: 'Te esperaba. Algo pequeño y ganamos el día.',
  };
}

// Se llama cada vez que se abre el recibidor y al cerrar la noche. Programa hoy y mañana:
// mañana, seguimiento y noche, como máximo 3 avisos al día. Deja un aviso de regreso para
// pasado mañana, que se corre cada vez que se abre la app.
// `primeraHoy` / `primeraManana`: lo que trae cada mañana (de lo decidido la noche antes).
// `ganado`: hoy ya es un día ganado; el seguimiento de hoy se cancela.
// `cerrado`: hoy ya se cerró la noche; su aviso se cancela.
export const programarDias = conTema(async ({ tema, manana, seguimiento, noche = '20:00' }, { primeraHoy, primeraManana, ganado, cerrado }) => {
  for (const dias of [0, 1]) {
    const textos = textosDelDia(dias === 0 ? primeraHoy : primeraManana);
    const fecha = fechaLocal(aLaHora(dias, '12:00'));
    const hoyYa = (condicion) => dias === 0 && condicion;
    if (!hoyYa(ganado)) await programar(tema, `manana-${fecha}`, { texto: textos.manana, en: aLaHora(dias, manana) });
    if (hoyYa(ganado)) await cancelar(tema, `seguimiento-${fecha}`);
    else await programar(tema, `seguimiento-${fecha}`, { texto: textos.seguimiento, en: aLaHora(dias, seguimiento) });
    if (hoyYa(cerrado)) await cancelar(tema, `noche-${fecha}`);
    else await programar(tema, `noche-${fecha}`, { texto: textos.noche, en: aLaHora(dias, noche), ruta: '#noche' });
  }
  const textos = textosDelDia(null);
  await programar(tema, 'regreso', { titulo: 'Te espero', texto: textos.regreso, en: aLaHora(2, seguimiento) });
});
