// El temporizador: un vano que se llena de luz. La línea marca los minutos libres;
// cuando la luz la pasa, el día queda ganado.
import { CAJA_VANO, contorno } from './puerta.js';
import { el, svg } from './ui.js';

const ROTULO = {
  libre: 'para ganar el día',
  dentro: 'de partida por delante',
  cumplida: 'de más: tiempo cumplido, sigue si quieres',
};

const dosCifras = (n) => String(n).padStart(2, '0');
function enMinutos(ms) {
  const segundos = Math.ceil(ms / 1000);
  return `${Math.floor(segundos / 60)}:${dosCifras(segundos % 60)}`;
}

export function dibujarReloj({ libre, total }) {
  const { x, y, ancho, alto, suelo, techo } = CAJA_VANO;
  const alturaEn = (parte) => suelo - (suelo - techo) * parte;
  const marca = alturaEn(libre / total);

  const luz = svg('rect', { x, width: ancho, height: alto, class: 'reloj-luz' });
  const linea = svg('path', { d: `M${x} ${marca}h${ancho}`, class: 'reloj-marca' });
  const dibujo = svg('svg', { viewBox: `${x} ${y} ${ancho} ${alto}`, class: 'reloj-vano', 'aria-hidden': 'true' },
    svg('defs', {}, svg('clipPath', { id: 'r-vano' }, svg('path', { d: contorno() }))),
    svg('path', { d: contorno(9), class: 'reloj-arco' }),
    svg('path', { d: contorno(), class: 'reloj-fondo' }),
    svg('g', { 'clip-path': 'url(#r-vano)' }, luz, linea));

  const cifras = el('strong', { class: 'reloj-cifras' });
  const rotulo = el('span', {});

  return {
    // `timer` no se lee en voz alta a cada segundo; los cambios importantes van como aviso.
    nodo: el('div', { class: 'reloj' }, dibujo, el('p', { role: 'timer', class: 'reloj-texto' }, cifras, ' ', rotulo)),
    poner({ fase, pasado, falta, extra }) {
      luz.setAttribute('y', alturaEn(pasado / total).toFixed(2));
      linea.classList.toggle('pasada', fase !== 'libre');
      cifras.textContent = fase === 'cumplida' ? `+${enMinutos(extra)}` : enMinutos(falta);
      rotulo.textContent = ROTULO[fase];
      rotulo.classList.toggle('reloj-fin', fase === 'cumplida');
    },
  };
}
