// El modo Hardcore: cada interruptor dice qué cuesta y qué se gana.
import { cambiarHardcore } from '../datos/hardcore.js';
import { CONFIG } from '../reglas/config.js';
import { hardcoreActivo } from '../reglas/xp.js';
import { avisar, el } from './ui.js';

const { multiplicadores: m, jefes } = CONFIG;
const enPorcentaje = (n) => `${Math.round(n * 100)} %`;

const INTERRUPTORES = [
  ['racha_cero', 'Racha a cero',
    `Perder un día sin escudo deja la racha en 0, no en la mitad. A cambio, su bono llega hasta ${enPorcentaje(m.racha_tope_hardcore)} en lugar de ${enPorcentaje(m.racha_tope)}.`],
  ['abandono_pierde', 'Abandono con pérdida',
    'El botín del minuto 5 queda en juego hasta que termines. Si sales antes, lo pierdes y el combo vuelve a empezar.'],
  ['apuestas', 'Apuestas',
    `Apuestas tickets a que derrotas un jefe antes de su fecha. Si lo logras, recibes ${jefes.pago_apuesta} por cada uno. Si no, los pierdes.`],
  ['sin_cambio', 'Sin cambio de misión', 'La misión que elige la mazmorra no se puede cambiar.'],
];

const textoDeEstado = (activo) => {
  const bono = enPorcentaje(m.hardcore - 1);
  return activo ? `Activo: tus acciones pagan ${bono} más.` : `Con uno solo encendido, tus acciones pagan ${bono} más.`;
};

export function seccionHardcore(valores) {
  const estado = el('p', {}, textoDeEstado(hardcoreActivo(valores)));

  const interruptor = ([clave, nombre, detalle]) => el('label', { class: 'interruptor' },
    el('span', { class: 'fila-texto' },
      el('span', {}, nombre),
      el('span', { class: 'ayuda', id: `hardcore-${clave}` }, detalle)),
    el('input', {
      type: 'checkbox',
      role: 'switch',
      checked: valores[clave],
      'aria-label': nombre,
      'aria-describedby': `hardcore-${clave}`,
      onchange: async ({ target }) => {
        try {
          const { hardcore } = await cambiarHardcore(clave, target.checked);
          estado.textContent = textoDeEstado(hardcoreActivo(hardcore));
        } catch {
          target.checked = !target.checked;
          avisar('No se pudo guardar. Inténtalo de nuevo.');
        }
      },
    }));

  return el('section', { class: 'grupo', 'aria-labelledby': 'hardcore-titulo' },
    el('h2', { id: 'hardcore-titulo' }, 'Modo Hardcore'),
    estado,
    el('div', {}, ...INTERRUPTORES.map(interruptor)),
    el('p', { class: 'ayuda' }, 'Encender o apagar esto nunca toca la XP que ya ganaste.'));
}
