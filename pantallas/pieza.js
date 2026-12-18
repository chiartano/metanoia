// Lo que se construye en el taller: una planta que crece mientras trabajas, como un
// árbol de Forest pero dentro de la casa. Crece con los minutos y nunca se marchita.
import { svg } from './ui.js';

const MINUTOS_PARA_FLOR = 30;
// Hojas: [minuto en que aparece, x, y, ángulo].
const HOJAS = [[1, 50, 112, -35], [4, 50, 98, 35], [8, 50, 84, -40], [13, 50, 70, 40], [19, 50, 57, -35], [25, 50, 46, 35]];

export function dibujarPieza() {
  const tallo = svg('path', { class: 'pieza-tallo', d: '' });
  const hojas = HOJAS.map(([, x, y, giro]) => svg('ellipse', {
    class: 'pieza-hoja', cx: x + (giro < 0 ? -9 : 9), cy: y, rx: 10, ry: 4.5,
    transform: `rotate(${giro} ${x} ${y})`, opacity: 0,
  }));
  const flor = svg('g', { class: 'pieza-flor', opacity: 0 },
    ...[0, 72, 144, 216, 288].map((g) => svg('ellipse', { cx: 50, cy: 28, rx: 5, ry: 9, transform: `rotate(${g} 50 37)` })),
    svg('circle', { cx: 50, cy: 37, r: 4.5, class: 'pieza-centro' }));
  const nodo = svg('svg', { viewBox: '0 0 100 160', class: 'pieza', 'aria-hidden': 'true' },
    tallo, ...hojas, flor,
    svg('path', { class: 'pieza-maceta', d: 'M28 128h44l-6 28H34z' }),
    svg('rect', { class: 'pieza-borde', x: 25, y: 124, width: 50, height: 7, rx: 2 }));

  return {
    nodo,
    // `minutos` con decimales: crece un poco cada segundo.
    poner(minutos) {
      const avance = Math.min(1, minutos / MINUTOS_PARA_FLOR);
      const alto = 8 + avance * 82;
      tallo.setAttribute('d', `M50 124 Q${50 + Math.sin(avance * 6) * 3} ${124 - alto / 2} 50 ${124 - alto}`);
      HOJAS.forEach(([desde], i) => hojas[i].setAttribute('opacity', minutos >= desde ? '1' : '0'));
      flor.setAttribute('opacity', minutos >= MINUTOS_PARA_FLOR ? '1' : '0');
    },
  };
}
