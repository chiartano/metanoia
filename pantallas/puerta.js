// La puerta de Hoy. Cuantas más tareas evitadas empiezas en la semana, más se abre.
// Todo el dibujo es geometría: las hojas giran hacia adentro en perspectiva.
import { semilla } from '../reglas/azar.js';
import { svg } from './ui.js';

const ANCHO = 375;
const ALTO = 700;
const CENTRO = ANCHO / 2;
const MITAD = 82; // Media anchura del vano.
const ARRANQUE = 370; // Donde empieza el arco.
const SUELO = 518;
const OJO = { y: 430, distancia: 420 }; // Punto de vista para la perspectiva.

const ANGULO_MINIMO = 14;
const ANGULO_POR_INICIO = 9;
const ANGULO_MAXIMO = 78;
const ANGULO_ABIERTA = 90;

const rad = (grados) => (grados * Math.PI) / 180;
const puntos = (lista) => lista.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

// Altura del arco apuntado a una distancia `x` del centro.
const alturaArco = (x, mitad = MITAD) => ARRANQUE - Math.sqrt((1.5 * mitad) ** 2 - (Math.abs(x) + 0.5 * mitad) ** 2);

// Contorno del vano, ensanchado en `margen`.
function contorno(margen = 0) {
  const mitad = MITAD + margen;
  const r = 1.5 * mitad;
  const punta = alturaArco(0, mitad);
  return `M${CENTRO - mitad} ${SUELO}V${ARRANQUE}A${r} ${r} 0 0 1 ${CENTRO} ${punta}`
    + `A${r} ${r} 0 0 1 ${CENTRO + mitad} ${ARRANQUE}V${SUELO}Z`;
}

// Proyecta un punto de una hoja. `u` va de 0 (bisagra) a 1 (canto libre).
function proyectar(u, y, lado, angulo) {
  const avance = u * MITAD;
  const x = lado * (MITAD - avance * Math.cos(angulo));
  const escala = OJO.distancia / (OJO.distancia + avance * Math.sin(angulo));
  return [CENTRO + x * escala, OJO.y + (y - OJO.y) * escala];
}

const PASOS = Array.from({ length: 13 }, (_, i) => i / 12);
const TABLAS = [0.25, 0.5, 0.75];
const HERRAJES = [ARRANQUE + 14, SUELO - 34];

function trazarHoja(lado, angulo) {
  const arriba = (u) => alturaArco(MITAD * (1 - u));
  return {
    hoja: puntos([
      ...PASOS.map((u) => proyectar(u, arriba(u), lado, angulo)),
      proyectar(1, SUELO, lado, angulo), proyectar(0, SUELO, lado, angulo),
    ]),
    canto: puntos([proyectar(1, arriba(1), lado, angulo), proyectar(1, SUELO, lado, angulo)]),
    tablas: TABLAS.map((u) => puntos([proyectar(u, arriba(u), lado, angulo), proyectar(u, SUELO, lado, angulo)])),
    herrajes: HERRAJES.map((y) => puntos([
      proyectar(0, y - 5, lado, angulo), proyectar(0.8, y - 3, lado, angulo), proyectar(0.88, y, lado, angulo),
      proyectar(0.8, y + 3, lado, angulo), proyectar(0, y + 5, lado, angulo),
    ])),
  };
}

// Muro de sillares. La semilla fija hace que siempre sea el mismo muro.
function muro() {
  const azar = semilla(11);
  const piedras = [];
  const alto = 34;
  for (let y = 0, fila = 0; y < SUELO; y += alto, fila++) {
    let x = fila % 2 ? -30 : -4;
    while (x < ANCHO) {
      const ancho = 46 + azar() * 34;
      piedras.push(svg('rect', {
        x: x.toFixed(1), y: y + 0.75, width: (ancho - 1.5).toFixed(1), height: alto - 1.5,
        fill: '#7c96d6', 'fill-opacity': (0.025 + azar() * 0.05).toFixed(3),
      }));
      x += ancho;
    }
  }
  return piedras;
}

// Escalones que se acercan al espectador.
const ESCALONES = [[SUELO, 542, 104], [542, 574, 126], [574, 618, 154], [618, ALTO, 190]];

const parada = (offset, color, opacidad = 1) =>
  svg('stop', { offset, 'stop-color': color, 'stop-opacity': opacidad });

export function dibujarPuerta(inicios) {
  const hojas = [-1, 1].map(() => ({
    hoja: svg('polygon', { fill: 'url(#p-madera)' }),
    tablas: TABLAS.map(() => svg('polyline', { stroke: '#04070d', 'stroke-width': 1.5, fill: 'none' })),
    herrajes: HERRAJES.map(() => svg('polygon', { fill: '#2b3c66' })),
    canto: svg('polyline', { stroke: '#ffe6a6', 'stroke-width': 2, fill: 'none' }),
  }));
  const derrame = svg('polygon', { fill: 'url(#p-derrame)' });
  const resplandor = svg('rect', { width: ANCHO, height: ALTO, fill: 'url(#p-resplandor)' });

  const nodo = svg('svg', {
    viewBox: `0 0 ${ANCHO} ${ALTO}`, preserveAspectRatio: 'xMidYMid slice', class: 'puerta', 'aria-hidden': 'true',
  },
  svg('defs', {},
    svg('radialGradient', { id: 'p-luz', gradientUnits: 'userSpaceOnUse', cx: CENTRO, cy: 420, r: 190 },
      parada(0, '#fffaf0'), parada(0.35, '#ffe6a6'), parada(0.75, '#e2ad45'), parada(1, '#8a5a1c')),
    svg('radialGradient', { id: 'p-resplandor', gradientUnits: 'userSpaceOnUse', cx: CENTRO, cy: 420, r: 300 },
      parada(0, '#e2ad45', 0.5), parada(0.4, '#b9772c', 0.2), parada(1, '#b9772c', 0)),
    svg('linearGradient', { id: 'p-madera', x1: 0, y1: 0, x2: 0, y2: 1 }, parada(0, '#1a2747'), parada(1, '#0b1222')),
    svg('linearGradient', { id: 'p-derrame', gradientUnits: 'userSpaceOnUse', x1: 0, y1: SUELO, x2: 0, y2: ALTO },
      parada(0, '#ffe6a6', 0.9), parada(0.3, '#e2ad45', 0.5), parada(1, '#e2ad45', 0.04)),
    svg('linearGradient', { id: 'p-cielo', x1: 0, y1: 0, x2: 0, y2: 1 },
      parada(0, '#070b14'), parada(0.3, '#070b14', 0.55), parada(0.6, '#070b14', 0)),
    svg('clipPath', { id: 'p-vano' }, svg('path', { d: contorno() }))),
  svg('rect', { width: ANCHO, height: ALTO, fill: '#0b1325' }),
  ...muro(),
  resplandor,
  svg('rect', { width: ANCHO, height: SUELO, fill: 'url(#p-cielo)' }),
  // Arquivoltas: cada anillo entra un poco más en el muro.
  ...[[34, '#1d2b4e'], [23, '#15203c'], [12, '#2a3b66'], [4, '#0c1427']].map(([margen, color]) =>
    svg('path', { d: contorno(margen), fill: color })),
  svg('path', { d: contorno(12), fill: 'none', stroke: '#e2ad45', 'stroke-opacity': 0.35, 'stroke-width': 1 }),
  svg('path', { d: contorno(), fill: 'url(#p-luz)' }),
  svg('g', { 'clip-path': 'url(#p-vano)' },
    ...hojas.flatMap((h) => [h.hoja, ...h.tablas, ...h.herrajes, h.canto])),
  ...ESCALONES.map(([y1, y2, mitad], i) => svg('g', {},
    svg('rect', { x: CENTRO - mitad, y: y1, width: mitad * 2, height: y2 - y1, fill: ['#1a2747', '#152039', '#101a30', '#0b1325'][i] }),
    svg('rect', { x: CENTRO - mitad, y: y1, width: mitad * 2, height: 1.5, fill: '#4a629c', 'fill-opacity': 0.7 }))),
  derrame);

  function poner(grados) {
    const angulo = rad(grados);
    hojas.forEach((h, i) => {
      const trazo = trazarHoja(i === 0 ? -1 : 1, angulo);
      h.hoja.setAttribute('points', trazo.hoja);
      h.canto.setAttribute('points', trazo.canto);
      h.tablas.forEach((t, j) => t.setAttribute('points', trazo.tablas[j]));
      h.herrajes.forEach((t, j) => t.setAttribute('points', trazo.herrajes[j]));
    });
    const hueco = proyectar(1, SUELO, 1, angulo)[0] - CENTRO;
    const abajo = 16 + hueco * 2.3;
    derrame.setAttribute('points', puntos([
      [CENTRO - hueco, SUELO], [CENTRO + hueco, SUELO], [CENTRO + abajo, ALTO], [CENTRO - abajo, ALTO],
    ]));
    resplandor.setAttribute('opacity', (0.4 + 0.6 * Math.min(1, hueco / MITAD)).toFixed(2));
  }

  const reposo = Math.min(ANGULO_MINIMO + ANGULO_POR_INICIO * inicios, ANGULO_MAXIMO);
  poner(reposo);

  // Abre las hojas del todo. Devuelve una promesa que termina con la animación.
  function abrir(duracion) {
    return new Promise((listo) => {
      const comienzo = performance.now();
      const cuadro = (ahora) => {
        const t = Math.min(1, (ahora - comienzo) / duracion);
        poner(reposo + (ANGULO_ABIERTA - reposo) * (1 - (1 - t) ** 3));
        if (t < 1) requestAnimationFrame(cuadro);
        else listo();
      };
      requestAnimationFrame(cuadro);
    });
  }

  return { nodo, abrir };
}
