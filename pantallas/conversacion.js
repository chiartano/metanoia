// El personaje pregunta qué está frenando al usuario y lo ayuda a reintentar.
// De una respuesta a trabajar hay dos toques: la respuesta y Entrar.
import { leer } from '../datos/db.js';
import { iniciarPartida } from '../datos/partida.js';
import { anotarPregunta, leerPersonaje, leerSituacion, responder } from '../datos/personaje.js';
import { PASO_ALGO, primerPaso, RAZONES } from '../ia/sin-ia.js';
import { temporizadores } from '../reglas/partida.js';
import { conversacionDe, nuevaEvitacion, pedidoDe, preguntaDe } from '../reglas/personaje.js';
import { dice, figura } from './figura.js';
import { describir } from './misiones.js';
import { avisar, el } from './ui.js';

export const titulo = 'Conversación';

const noSeGuardo = () => avisar('No se pudo guardar. Inténtalo de nuevo.');

// `cabecera` es el recibimiento del Regreso; con ella no se cuentan los días.
// `pregunta` reemplaza la pregunta de siempre, por ejemplo al llegar desde «Me cuesta».
export async function conversar({ vista, conversacion, hoy, cabecera = [], pregunta = null }) {
  const { catalogo } = vista;
  const raiz = el('div', { class: 'conversacion' });
  const regreso = cabecera.length > 0;
  const retrato = (expresion) => figura(vista, expresion, { busto: true });
  const [alPreguntar, alProponer, alEntender] = await Promise.all([
    retrato(regreso ? 'contento' : 'pidiendo'), retrato('concentrado'), retrato('neutral'),
  ]);
  const poner = (...contenido) => {
    raiz.replaceChildren(...contenido.filter(Boolean));
    scrollTo(0, 0);
    raiz.querySelector('h1')?.focus();
  };

  function preguntar() {
    poner(
      ...cabecera,
      dice(alPreguntar, pregunta ?? preguntaDe(catalogo, conversacion, { regreso }), regreso ? 'h2' : 'h1'),
      el('div', { class: 'momentos' }, ...RAZONES.map(({ id, texto }) =>
        el('button', { type: 'button', class: 'momento', onclick: () => elegir(id) }, texto))),
      el('a', { class: 'enlace', href: '#hoy' }, 'Ahora no'));
  }

  async function elegir(razon) {
    try {
      proponer(razon, await responder(conversacion, razon, hoy));
    } catch {
      noSeGuardo();
    }
  }

  const atras = () => el('button', { type: 'button', class: 'enlace', onclick: preguntar }, 'Cambiar mi respuesta');

  function proponer(razon, evitacion) {
    if (razon === PASO_ALGO) {
      poner(
        dice(alEntender, catalogo.frases.paso_algo),
        el('a', { class: 'boton boton-luz boton-grande', href: '#rescate' }, 'Elegir algo de 2 minutos'),
        el('a', { class: 'enlace', href: '#hoy' }, 'Volver a Hoy'));
      return;
    }
    const { opcion } = conversacion;
    const { opciones, libres } = temporizadores();
    const minutos = Math.min(...opciones);
    const entrar = el('button', {
      type: 'button',
      class: 'boton boton-luz boton-grande',
      onclick: async () => {
        entrar.disabled = true;
        try {
          await iniciarPartida({ opcion, emocion: razon, minutos, evitacion });
          location.replace('#mazmorra');
        } catch {
          entrar.disabled = false;
          noSeGuardo();
        }
      },
    }, 'Entrar');
    poner(
      dice(alProponer, primerPaso(razon)),
      el('div', { class: 'elegida' },
        el('h2', {}, opcion.titulo),
        el('p', { class: 'suave' }, describir(opcion))),
      // Su primer paso promete ganar el día en 2 minutos: eso lo cumple el rescate.
      razon === 'cansado' && el('a', { class: 'boton', href: '#rescate' }, 'Elegir algo de 2 minutos'),
      entrar,
      el('p', { class: 'ayuda' }, `Son ${minutos} minutos. Los primeros ${libres} puedes salir sin costo.`),
      atras());
  }

  preguntar();
  await anotarPregunta(hoy).catch(() => {}); // Si falla, solo se vuelve a preguntar.
  return raiz;
}

export async function mostrar({ id, hoy }) {
  const [vista, situacion] = await Promise.all([leerPersonaje(), leerSituacion(hoy)]);
  // Desde el botón «Me cuesta» del aviso: se pregunta por lo que pide el zorro hoy.
  if (id === 'cuesta') {
    const opcion = pedidoDe(vista.catalogo, situacion)?.opcion ?? situacion.opciones[0];
    if (!opcion) {
      location.replace('#captura');
      return el('div');
    }
    return conversar({
      vista, hoy, pregunta: 'Te cuesta, está bien. ¿Qué te frena?',
      conversacion: { atributo: opcion.atributo, dias: 0, total: false, opcion },
    });
  }
  // Si la app se recarga antes de responder, la pregunta sigue aquí.
  const conversacion = conversacionDe(situacion, {});
  const yaRespondio = conversacion && await leer('evitaciones', nuevaEvitacion(conversacion, null, hoy).id);
  if (!conversacion || yaRespondio) {
    location.replace('#hoy');
    return el('div');
  }
  return conversar({ vista, conversacion, hoy });
}
