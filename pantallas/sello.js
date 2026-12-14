// El sello de un jefe: un signo único que nace de su nombre, rodeado por un anillo
// con un tramo por golpe. Los golpes dados apagan su tramo.
import { semilla } from '../reglas/azar.js';
import { svg } from './ui.js';

// Número estable a partir de un texto (FNV-1a).
function huella(texto) {
  let h = 0x811c9dc5;
  for (const letra of texto.trim().toLowerCase()) h = Math.imul(h ^ letra.codePointAt(0), 0x01000193);
  return h >>> 0;
}

const COLUMNAS = [0, 9, 18, 26];
const FILAS = [-26, -13, 0, 13, 26];

// Trazos angulosos en media figura; la otra mitad es su reflejo.
function trazos(texto) {
  const azar = semilla(huella(texto));
  const elegir = (lista) => lista[Math.floor(azar() * lista.length)];
  const caminos = [];
  for (let i = 0; i < 3; i++) {
    let columna = i === 0 ? 0 : Math.floor(azar() * 3);
    let fila = Math.floor(azar() * FILAS.length);
    const camino = [[COLUMNAS[columna], FILAS[fila]]];
    for (let j = 0; j < 3; j++) {
      columna = Math.min(COLUMNAS.length - 1, Math.max(0, columna + elegir([-1, 1, 1])));
      fila = Math.min(FILAS.length - 1, Math.max(0, fila + elegir([-2, -1, 1, 2])));
      camino.push([COLUMNAS[columna], FILAS[fila]]);
    }
    caminos.push(camino);
  }
  const aTexto = (camino, signo) => `M${camino.map(([x, y]) => `${x * signo} ${y}`).join('L')}`;
  return `M0 -33V33${caminos.map((c) => aTexto(c, 1) + aTexto(c, -1)).join('')}`;
}

const RADIO = 45;
const SEPARACION = 0.09;

function arco(desde, hasta) {
  const punto = (a) => `${(RADIO * Math.sin(a)).toFixed(2)} ${(-RADIO * Math.cos(a)).toFixed(2)}`;
  return `M${punto(desde)}A${RADIO} ${RADIO} 0 ${hasta - desde > Math.PI ? 1 : 0} 1 ${punto(hasta)}`;
}

// `golpes`: [{ hp, hecho_en }]. Es decorativo: la vida también se dice con texto.
export function sello(texto, golpes) {
  const total = golpes.reduce((suma, g) => suma + g.hp, 0);
  let angulo = 0;
  const anillo = golpes.map((g) => {
    const desde = angulo + SEPARACION / 2;
    angulo += (g.hp / total) * 2 * Math.PI;
    return svg('path', { d: arco(desde, angulo - SEPARACION / 2), class: g.hecho_en ? 'golpe golpe-dado' : 'golpe' });
  });
  return svg('svg', { viewBox: '-50 -50 100 100', class: 'sello', 'aria-hidden': 'true' },
    ...anillo,
    texto.trim() && svg('path', { d: trazos(texto), class: 'signo' }));
}
