// La conversación sobre qué frena, dentro del recibidor y sin pantalla aparte.
// Se abre con «Me cuesta», tras 2 días sin aparecer o cuando una tarea se queda en el
// mínimo. Se responde con un toque y el zorro propone un paso más pequeño. Las respuestas
// se guardan para la revisión de los domingos.
import { guardar } from '../datos/db.js';
import { cambiarMision } from '../datos/misiones.js';
import { iniciarPartida } from '../datos/partida.js';
import { responder } from '../datos/personaje.js';
import { PASO_ALGO, primerPaso, RAZONES } from '../ia/sin-ia.js';
import { RESPUESTAS_TAREA } from '../reglas/encogimiento.js';
import { campoTexto } from './campos.js';
import { avisar, el } from './ui.js';

const noSeGuardo = () => avisar('No se pudo guardar. Inténtalo de nuevo.');

export const PREGUNTAS = {
  cuesta: 'Te cuesta, está bien. ¿Qué te frena?',
  regreso: 'Te esperaba. ¿Qué te frenó estos días?',
  encogida: (titulo) => `«${titulo}» se queda siempre en el mínimo. ¿Está muy grande o poco clara?`,
};

// `opcion`: la tarea de la que se habla. `modo`: 'cuesta', 'regreso' o 'encogida'.
// `dias`: días sin aparecer, para el registro. Devuelve el nodo que va en lugar del pedido.
export function charla({ opcion, modo, hoy, dias = 0, alCerrar }) {
  const raiz = el('div', { class: 'charla', role: 'group', 'aria-label': 'Conversación con el zorro' });
  const poner = (...hijos) => {
    raiz.replaceChildren(...hijos.filter(Boolean));
    raiz.querySelector('button, input')?.focus({ preventScroll: true });
  };
  const habla = (texto) => el('p', { class: 'habla charla-habla' }, texto);
  const ahoraNo = () => el('button', { type: 'button', class: 'enlace', onclick: alCerrar }, 'Ahora no');

  const entrar = (evitacion = null, emocion = null) => el('button', {
    type: 'button',
    class: 'boton boton-luz',
    onclick: async (e) => {
      e.currentTarget.disabled = true;
      try {
        await iniciarPartida({ opcion, emocion, evitacion });
        location.hash = '#mazmorra';
      } catch {
        e.currentTarget.disabled = false;
        noSeGuardo();
      }
    },
  }, 'Entrar con ese paso');

  // ---- Qué frena ----
  function preguntar() {
    poner(
      habla(PREGUNTAS[modo]),
      el('div', { class: 'chips' }, ...RAZONES.map(({ id, texto }) =>
        el('button', { type: 'button', class: 'chip', onclick: () => elegir(id) }, texto))),
      ahoraNo());
  }

  async function elegir(razon) {
    let evitacion;
    try {
      evitacion = await responder({ atributo: opcion?.atributo ?? null, dias }, razon, hoy);
    } catch {
      noSeGuardo();
      return;
    }
    if (razon === PASO_ALGO || !opcion) {
      poner(
        habla('Entonces algo pequeño. 2 minutos y ganamos el día.'),
        el('a', { class: 'boton boton-luz', href: '#rescate' }, 'Elegir algo de 2 minutos'),
        ahoraNo());
      return;
    }
    poner(
      habla(`${primerPaso(razon)}`),
      el('p', { class: 'suave' }, opcion.titulo),
      entrar(evitacion, razon),
      el('button', { type: 'button', class: 'enlace', onclick: preguntar }, 'Cambiar mi respuesta'));
  }

  // ---- Tarea encogida ----
  function preguntarTarea() {
    poner(
      habla(PREGUNTAS.encogida(opcion.titulo)),
      el('div', { class: 'chips' }, ...RESPUESTAS_TAREA.map((r) =>
        el('button', { type: 'button', class: 'chip', onclick: () => responderTarea(r) }, r.texto))),
      ahoraNo());
  }

  async function responderTarea(respuesta) {
    const registro = { id: `encogida:${hoy}`, fecha: hoy, atributo: opcion.atributo, razon: respuesta.id, mision_id: opcion.id, sesion_reintento_id: null };
    try {
      await guardar({ evitaciones: [registro] });
    } catch {
      noSeGuardo();
      return;
    }
    if (!respuesta.pide) {
      alCerrar();
      return;
    }
    const campo = campoTexto(respuesta.pide, { obligatorio: true, enterkeyhint: 'done', valor: opcion.primer_paso ?? '' });
    poner(
      habla(respuesta.id === 'grande' ? 'Hagámosla más pequeña.' : 'Aclarémosla.'),
      el('form', {
        class: 'charla-form',
        onsubmit: async (e) => {
          e.preventDefault();
          const texto = campo.leer();
          if (!texto) return;
          try {
            await cambiarMision(opcion.id, { primer_paso: texto });
            opcion = { ...opcion, primer_paso: texto };
            poner(habla(`Listo. Primer paso: ${texto}`), entrar(), ahoraNo());
          } catch {
            noSeGuardo();
          }
        },
      }, campo.nodo, el('button', { type: 'submit', class: 'boton' }, 'Guardar')),
      ahoraNo());
  }

  if (modo === 'encogida') preguntarTarea();
  else preguntar();
  return raiz;
}
