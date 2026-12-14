// El cofre, hecho de la misma madera y los mismos herrajes que la puerta.
// Su estado va en data-estado: cerrado, esperando, listo, temblando o abierto.
import { el, svg } from './ui.js';

// Más rareza, más luz.
const RAYOS = { comun: 5, raro: 9, epico: 13, legendario: 19 };
const ORIGEN = { x: 100, y: 112 };
const GIRO_MAXIMO = 78; // Grados a cada lado de la vertical.

function rayos(cuantos) {
  return Array.from({ length: cuantos }, (_, i) => {
    const angulo = ((i / (cuantos - 1)) * 2 - 1) * GIRO_MAXIMO;
    const largo = i % 2 ? 84 : 108;
    return svg('path', { d: `M-1.2 -34L-3.2 -${largo}H3.2L1.2 -34Z`, transform: `rotate(${angulo.toFixed(1)})` });
  });
}

export function dibujarCofre(estado) {
  const luz = svg('g', { class: 'cofre-rayos', transform: `translate(${ORIGEN.x} ${ORIGEN.y})` });
  const dibujo = svg('svg', { viewBox: '0 0 200 180', 'aria-hidden': 'true' },
    luz,
    // El hueco por donde sale la luz al levantar la tapa.
    svg('path', { class: 'cofre-dentro', d: 'M30 112L42 78H158L170 112Z' }),
    svg('g', { class: 'cofre-tapa' },
      svg('path', { class: 'cofre-madera', d: 'M26 106V84C26 60 50 50 100 50S174 60 174 84V106Z' }),
      svg('path', { class: 'cofre-veta', d: 'M27 80C38 68 62 64 100 64S162 68 173 80M26 93H174' }),
      svg('path', { class: 'cofre-herraje', d: 'M46 59L58 55V106H46ZM142 55L154 59V106H142Z' })),
    svg('path', { class: 'cofre-rendija', d: 'M27 109H173' }),
    svg('path', { class: 'cofre-madera', d: 'M28 112H172V164H28Z' }),
    svg('path', { class: 'cofre-veta', d: 'M28 129H172M28 147H172' }),
    svg('path', { class: 'cofre-herraje', d: 'M46 112H58V164H46ZM142 112H154V164H142ZM24 160H176V168H24Z' }),
    svg('path', { class: 'cofre-herraje', d: 'M87 138V112C87 104 93 99 100 95C107 99 113 104 113 112V138Z' }),
    svg('path', { class: 'cofre-ojo', d: 'M97 130V117C97 113 98 111 100 109C102 111 103 113 103 117V130Z' }));
  const nodo = el('div', { class: 'cofre' }, dibujo);
  const poner = (nuevo, rareza) => {
    nodo.dataset.estado = nuevo;
    if (rareza) luz.replaceChildren(...rayos(RAYOS[rareza]));
  };
  poner(estado);
  return { nodo, poner };
}
