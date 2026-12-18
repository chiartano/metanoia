// La puerta de Hoy. Cuantas más tareas evitadas empiezas en la semana, más se abre.
// Todo el dibujo es geometría: las hojas giran hacia adentro en perspectiva.
import { semilla } from '../reglas/azar.js';
import { svg } from './ui.js';

const ANCHO = 375;
const ALTO = 700;
const CENTRO = ANCHO / 2;
const LADOS = 240; // El muro sigue a cada lado, para pantallas más anchas que la puerta.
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
export function contorno(margen = 0) {
  const mitad = MITAD + margen;
  const r = 1.5 * mitad;
  const punta = alturaArco(0, mitad);
  return `M${CENTRO - mitad} ${SUELO}V${ARRANQUE}A${r} ${r} 0 0 1 ${CENTRO} ${punta}`
    + `A${r} ${r} 0 0 1 ${CENTRO + mitad} ${ARRANQUE}V${SUELO}Z`;
}

// Recuadro del vano con su marco, para dibujarlo solo en otras pantallas.
const BORDE = 14;
export const CAJA_VANO = {
  x: CENTRO - MITAD - BORDE,
  y: alturaArco(0) - BORDE - 4,
  ancho: 2 * (MITAD + BORDE),
  alto: SUELO - alturaArco(0) + BORDE + 4,
  techo: alturaArco(0),
  suelo: SUELO,
};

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

// Muro de sillares. La semilla fija hace que siempre sea el mismo muro, y cada piedra
// guarda su umbral: con más musgo se cubren más, y al limpiar se destapan las mismas.
function muro() {
  const azar = semilla(11);
  const piedras = [];
  const alto = 34;
  for (let y = 0, fila = 0; y < SUELO; y += alto, fila++) {
    let x = -LADOS - (fila % 2 ? 30 : 4);
    while (x < ANCHO + LADOS) {
      const ancho = 46 + azar() * 34;
      const umbral = azar();
      const piedra = svg('rect', {
        x: x.toFixed(1), y: y + 0.75, width: (ancho - 1.5).toFixed(1), height: alto - 1.5,
        class: 'piedra', 'fill-opacity': (0.35 + azar() * 0.5).toFixed(3),
      });
      piedra.style.transitionDelay = `${Math.round(azar() * 900)}ms`;
      piedras.push({ piedra, umbral });
      x += ancho;
    }
  }
  return {
    nodos: piedras.map((p) => p.piedra),
    // `musgo`: de 0 a 1, la parte del muro cubierta.
    poner: (musgo) => { for (const { piedra, umbral } of piedras) piedra.classList.toggle('con-musgo', umbral < musgo); },
  };
}

// Escalones que se acercan al espectador.
const ESCALONES = [[SUELO, 542, 104], [542, 574, 126], [574, 618, 154], [618, ALTO, CENTRO + LADOS]];

const parada = (offset, color, opacidad = 1) =>
  svg('stop', { offset, 'stop-color': color, 'stop-opacity': opacidad });

// `inicios`: los de hoy, que abren la puerta. `musgo`: de 0 a 1.
export function dibujarPuerta({ inicios = 0, musgo = 0 } = {}) {
  const paredes = muro();
  paredes.poner(musgo);
  const hojas = [-1, 1].map(() => ({
    hoja: svg('polygon', { fill: 'url(#p-madera)' }),
    tablas: TABLAS.map(() => svg('polyline', { stroke: 'var(--madera-honda)', 'stroke-width': 1.5, fill: 'none' })),
    herrajes: HERRAJES.map(() => svg('polygon', { fill: 'var(--piedra-clara)' })),
    canto: svg('polyline', { stroke: 'var(--luz)', 'stroke-width': 2, fill: 'none' }),
  }));
  const derrame = svg('polygon', { fill: 'url(#p-derrame)' });
  const todoElMuro = { x: -LADOS, width: ANCHO + 2 * LADOS };
  const resplandor = svg('rect', { ...todoElMuro, height: ALTO, fill: 'url(#p-resplandor)' });

  const nodo = svg('svg', {
    viewBox: `0 0 ${ANCHO} ${ALTO}`, class: 'puerta', 'aria-hidden': 'true',
  },
  svg('defs', {},
    svg('radialGradient', { id: 'p-luz', gradientUnits: 'userSpaceOnUse', cx: CENTRO, cy: 420, r: 190 },
      parada(0, 'var(--blanco)'), parada(0.4, 'var(--luz)'), parada(1, 'var(--luz-honda)')),
    svg('radialGradient', { id: 'p-resplandor', gradientUnits: 'userSpaceOnUse', cx: CENTRO, cy: 420, r: 300 },
      parada(0, 'var(--luz-honda)', 0.5), parada(0.4, 'var(--luz-honda)', 0.18), parada(1, 'var(--luz-honda)', 0)),
    svg('linearGradient', { id: 'p-madera', x1: 0, y1: 0, x2: 0, y2: 1 }, parada(0, 'var(--madera)'), parada(1, 'var(--madera-honda)')),
    svg('linearGradient', { id: 'p-derrame', gradientUnits: 'userSpaceOnUse', x1: 0, y1: SUELO, x2: 0, y2: ALTO },
      parada(0, 'var(--luz)', 0.9), parada(0.3, 'var(--luz-honda)', 0.5), parada(1, 'var(--luz-honda)', 0.04)),
    svg('linearGradient', { id: 'p-cielo', x1: 0, y1: 0, x2: 0, y2: 1 },
      parada(0, 'var(--noche)'), parada(0.4, 'var(--noche)', 0.8), parada(0.68, 'var(--noche)', 0)),
    svg('clipPath', { id: 'p-vano' }, svg('path', { d: contorno() }))),
  svg('rect', { ...todoElMuro, height: ALTO, fill: 'var(--muro)' }),
  ...paredes.nodos,
  resplandor,
  svg('rect', { ...todoElMuro, height: SUELO, fill: 'url(#p-cielo)' }),
  // Arquivoltas: cada anillo entra un poco más en el muro.
  ...[[34, 'var(--piedra-honda)'], [23, 'var(--hoja)'], [12, 'var(--piedra)'], [4, 'var(--noche)']].map(([margen, color]) =>
    svg('path', { d: contorno(margen), fill: color })),
  svg('path', { d: contorno(12), fill: 'none', stroke: 'var(--luz-honda)', 'stroke-opacity': 0.35, 'stroke-width': 1 }),
  svg('path', { d: contorno(), fill: 'url(#p-luz)' }),
  svg('g', { 'clip-path': 'url(#p-vano)' },
    ...hojas.flatMap((h) => [h.hoja, ...h.tablas, ...h.herrajes, h.canto])),
  ...ESCALONES.map(([y1, y2, mitad], i) => svg('g', {},
    svg('rect', { x: CENTRO - mitad, y: y1, width: mitad * 2, height: y2 - y1, fill: 'var(--piedra-honda)', 'fill-opacity': 1 - i * 0.22 }),
    svg('rect', { x: CENTRO - mitad, y: y1, width: mitad * 2, height: 1.5, fill: 'var(--piedra-clara)', 'fill-opacity': 0.7 }))),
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

  return { nodo, abrir, ponerMusgo: paredes.poner };
}
