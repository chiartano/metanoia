// El vano oscuro donde aparece lo que decide el azar: la misión que toca y el botín.
import { CAJA_VANO, contorno } from './puerta.js';
import { el, svg } from './ui.js';

export function arcoDelAzar(contenido) {
  const { x, y, ancho, alto } = CAJA_VANO;
  return el('div', { class: 'arco-azar' },
    svg('svg', { viewBox: `${x} ${y} ${ancho} ${alto}`, 'aria-hidden': 'true' },
      svg('path', { d: contorno(9), class: 'reloj-arco' }),
      svg('path', { d: contorno(), class: 'arco-fondo' })),
    contenido);
}
