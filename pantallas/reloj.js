// El temporizador: un vano que se llena de luz hasta el límite elegido. El minuto 5
// no se marca ni se cuenta: el día se gana en silencio.
import { CAJA_VANO, contorno } from './puerta.js';
import { el, svg } from './ui.js';

const ROTULO = {
  libre: 'por delante',
  dentro: 'por delante',
  cumplida: 'de más: tiempo cumplido, sigue si quieres',
};

const dosCifras = (n) => String(n).padStart(2, '0');
function enMinutos(ms) {
  const segundos = Math.ceil(ms / 1000);
  return `${Math.floor(segundos / 60)}:${dosCifras(segundos % 60)}`;
}

export function dibujarReloj({ total }) {
  const { x, y, ancho, alto, suelo, techo } = CAJA_VANO;
  const alturaEn = (parte) => suelo - (suelo - techo) * parte;

  const luz = svg('rect', { x, width: ancho, height: alto, class: 'reloj-luz' });
  const dibujo = svg('svg', { viewBox: `${x} ${y} ${ancho} ${alto}`, class: 'reloj-vano', 'aria-hidden': 'true' },
    svg('defs', {}, svg('clipPath', { id: 'r-vano' }, svg('path', { d: contorno() }))),
    svg('path', { d: contorno(9), class: 'reloj-arco' }),
    svg('path', { d: contorno(), class: 'reloj-fondo' }),
    svg('g', { 'clip-path': 'url(#r-vano)' }, luz));

  const cifras = el('strong', { class: 'reloj-cifras' });
  const rotulo = el('span', {});

  return {
    // `timer` no se lee en voz alta a cada segundo; los cambios importantes van como aviso.
    nodo: el('div', { class: 'reloj' }, dibujo, el('p', { role: 'timer', class: 'reloj-texto' }, cifras, ' ', rotulo)),
    poner({ fase, pasado, extra }) {
      luz.setAttribute('y', alturaEn(pasado / total).toFixed(2));
      cifras.textContent = fase === 'cumplida' ? `+${enMinutos(extra)}` : enMinutos(total - pasado);
      rotulo.textContent = ROTULO[fase];
      rotulo.classList.toggle('reloj-fin', fase === 'cumplida');
    },
  };
}
