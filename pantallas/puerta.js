// La puerta de Hoy. Cuantos más inicios hoy, más abierta: cuatro momentos dibujados.
// El vano sigue siendo geometría, para dibujarlo solo en otras pantallas.
import { svg } from './ui.js';

const ANCHO = 375;
const ALTO = 700;
const CENTRO = ANCHO / 2;
const MITAD = 82; // Media anchura del vano.
const ARRANQUE = 370; // Donde empieza el arco.
const SUELO = 518;
const OJO = { y: 430, distancia: 420 }; // Punto de vista para la perspectiva.

const ANGULO_MINIMO = 14;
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

// Las imágenes de la escena: el muro con su suelo y la puerta en cuatro momentos.
const IMAGENES = 'imagenes/escena/';
export const MOMENTOS_PUERTA = ['cerrada', 'entreabierta', 'abriendose', 'abierta'];
// El hueco que deja cada momento, en grados de hoja, para la luz que cae al suelo.
const GRADOS = { cerrada: 0, entreabierta: ANGULO_MINIMO, abriendose: 45, abierta: ANGULO_ABIERTA };
// El muro mide 672 × 1491 y su suelo empieza en el píxel 1145: esa línea va en SUELO.
const MURO = { alto: ANCHO * (1491 / 672), suelo: ANCHO * (1145 / 672) };
// La puerta (640 × 866) con su arco de piedra: el vano de madera coincide con el de `contorno`.
const PUERTA = { ancho: 240, alto: 240 * (866 / 640), base: SUELO + 18 };

// Con los inicios de hoy la puerta se abre más. Cerrada solo si el día descansa.
export function momentoDePuerta(inicios, cerrada = false) {
  if (cerrada) return 'cerrada';
  if (inicios >= 3) return 'abierta';
  return inicios >= 1 ? 'abriendose' : 'entreabierta';
}

const parada = (offset, color, opacidad = 1) =>
  svg('stop', { offset, 'stop-color': color, 'stop-opacity': opacidad });

// `inicios`: los de hoy, que abren la puerta. `musgo`: de 0 a 1, un velo verde sobre el muro.
// `cerrada`: el día en descanso.
export function dibujarPuerta({ inicios = 0, musgo = 0, cerrada = false } = {}) {
  const yMuro = SUELO - MURO.suelo;
  const muro = (x, espejo) => svg('image', {
    href: `${IMAGENES}muro.webp`, x, y: yMuro, width: ANCHO, height: MURO.alto,
    preserveAspectRatio: 'none', ...(espejo ? { transform: 'scale(-1 1)' } : {}),
  });
  const velo = svg('rect', { x: -ANCHO, y: yMuro, width: 3 * ANCHO, height: MURO.alto, class: 'musgo-velo', fill: 'var(--musgo)' });
  const ponerMusgo = (m) => velo.setAttribute('opacity', (Math.max(0, Math.min(1, m)) * 0.45).toFixed(3));
  ponerMusgo(musgo);
  const caja = { x: CENTRO - PUERTA.ancho / 2, y: PUERTA.base - PUERTA.alto, width: PUERTA.ancho, height: PUERTA.alto };
  const cuadros = Object.fromEntries(MOMENTOS_PUERTA.map((m) => [m, svg('image', {
    href: `${IMAGENES}puerta-${m}.webp`, ...caja, class: 'puerta-cuadro', preserveAspectRatio: 'none',
  })]));
  const derrame = svg('polygon', { fill: 'url(#p-derrame)' });
  const resplandor = svg('rect', { x: -ANCHO, width: 3 * ANCHO, height: ALTO, fill: 'url(#p-resplandor)' });

  const nodo = svg('svg', {
    viewBox: `0 0 ${ANCHO} ${ALTO}`, class: 'puerta', 'aria-hidden': 'true',
  },
  svg('defs', {},
    svg('radialGradient', { id: 'p-resplandor', gradientUnits: 'userSpaceOnUse', cx: CENTRO, cy: 420, r: 300 },
      parada(0, 'var(--luz-honda)', 0.35), parada(0.4, 'var(--luz-honda)', 0.12), parada(1, 'var(--luz-honda)', 0)),
    svg('linearGradient', { id: 'p-derrame', gradientUnits: 'userSpaceOnUse', x1: 0, y1: SUELO, x2: 0, y2: ALTO },
      parada(0, 'var(--luz)', 0.7), parada(0.3, 'var(--luz-honda)', 0.35), parada(1, 'var(--luz-honda)', 0))),
  // A cada lado, el mismo muro en espejo, para pantallas más anchas que la puerta.
  muro(0, true), muro(0, false), muro(-2 * ANCHO, true),
  velo,
  resplandor,
  ...Object.values(cuadros),
  derrame);

  function luz(grados) {
    const hueco = proyectar(1, SUELO, 1, rad(grados))[0] - CENTRO;
    const abajo = 16 + hueco * 2.3;
    const base = PUERTA.base;
    derrame.setAttribute('points', puntos([
      [CENTRO - hueco, base], [CENTRO + hueco, base], [CENTRO + abajo, ALTO], [CENTRO - abajo, ALTO],
    ]));
    derrame.setAttribute('opacity', grados === 0 ? 0 : 1);
    resplandor.setAttribute('opacity', (0.3 + 0.7 * Math.min(1, hueco / MITAD)).toFixed(2));
  }
  function mostrarMomento(m) {
    for (const [nombre, cuadro] of Object.entries(cuadros)) cuadro.classList.toggle('visible', nombre === m);
    luz(GRADOS[m]);
  }

  const reposo = momentoDePuerta(inicios, cerrada);
  mostrarMomento(reposo);

  // Abre la puerta del todo, momento a momento. Devuelve una promesa que termina al abrirse.
  function abrir(duracion) {
    const faltan = MOMENTOS_PUERTA.slice(MOMENTOS_PUERTA.indexOf(reposo) + 1);
    return new Promise((listo) => {
      if (faltan.length === 0) { listo(); return; }
      faltan.forEach((m, i) => setTimeout(() => {
        mostrarMomento(m);
        if (i === faltan.length - 1) setTimeout(listo, duracion / (faltan.length + 1));
      }, (duracion / (faltan.length + 1)) * i));
    });
  }

  return { nodo, abrir, ponerMusgo, ponerMomento: mostrarMomento };
}
