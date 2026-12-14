// Las tablas de botín y cofre, tal como las usa el juego.
import { CONFIG } from '../reglas/config.js';
import { cuantos, tickets } from './formato.js';
import { el } from './ui.js';

export const titulo = 'Probabilidades';

// Cada premio del botín: la cifra grande y su unidad.
const PREMIO = {
  xp: (n) => [`+${n}`, 'XP'],
  ticket: (n) => [`+${n}`, n === 1 ? 'ticket' : 'tickets'],
  critico: () => [`×${CONFIG.multiplicadores.critico}`, 'Golpe crítico'],
  fragmento: (n) => [`+${n}`, 'fragmento de título'],
};
export const textoDePremio = ({ tipo, cantidad }) => PREMIO[tipo](cantidad);

export const NOMBRE_COFRE = { comun: 'Común', raro: 'Raro', epico: 'Épico', legendario: 'Legendario' };

const contenidoEnTexto = ({ xp, tickets: t, fragmentos, titulos }) => [
  `${xp} XP`,
  t > 0 && tickets(t),
  fragmentos > 0 && cuantos(fragmentos, 'fragmento', 'fragmentos'),
  titulos > 0 && cuantos(titulos, 'título legendario', 'títulos legendarios'),
].filter(Boolean).join(', ');

const fila = (nombre, probabilidad, detalle) => el('div', {},
  el('dt', {}, nombre, detalle && el('span', { class: 'ayuda' }, detalle)),
  el('dd', {}, `${probabilidad} %`));

export const tablaDelBotin = () => el('dl', { class: 'cuenta' },
  ...CONFIG.botin.map((premio) => fila(textoDePremio(premio).join(' '), premio.probabilidad)));

export const tablaDelCofre = () => el('div', { class: 'tabla-cofre' },
  el('dl', { class: 'cuenta' }, ...CONFIG.cofre.rarezas.toReversed()
    .map((r) => fila(NOMBRE_COFRE[r.rareza], r.probabilidad, contenidoEnTexto(r)))),
  el('p', { class: 'ayuda' }, `Si pasan ${CONFIG.cofre.piedad - 1} cofres nocturnos sin un legendario, el siguiente lo es.`));

export const mostrar = () => el('div', {},
  el('h1', { tabindex: '-1' }, 'Probabilidades'),
  el('div', { class: 'pila' },
    el('section', { class: 'grupo', 'aria-labelledby': 'prob-botin' },
      el('h2', { id: 'prob-botin' }, 'Botín'),
      el('p', { class: 'suave' }, 'Una tirada en el minuto 5 y otra al terminar.'),
      tablaDelBotin()),
    el('section', { class: 'grupo', 'aria-labelledby': 'prob-cofre' },
      el('h2', { id: 'prob-cofre' }, 'Cofre nocturno'),
      el('p', { class: 'suave' }, 'Uno por cada día ganado. El cofre de un jefe derrotado siempre es épico.'),
      tablaDelCofre(),
      el('p', { class: 'ayuda' }, `${CONFIG.cofre.fragmentos_por_titulo} fragmentos se convierten solos en un título raro.`))));
