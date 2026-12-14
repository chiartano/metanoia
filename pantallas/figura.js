// El personaje, armado por capas según datos/personaje.json.
import { capasDe, gestosDe } from '../reglas/personaje.js';
import { tenir } from './tenir.js';
import { el } from './ui.js';

const ALTO_CUERPO = 1024; // Puntos de alto del cuerpo ya teñido: nítido en un teléfono, y liviano.

const SIENTE = {
  neutral: 'tranquilo', contento: 'contento', concentrado: 'concentrado', cansado: 'cansado', pidiendo: 'con algo que pedirte',
};

async function cargar({ imagen, respaldo }) {
  for (const ruta of new Set([imagen, respaldo])) {
    try {
      const nodo = new Image();
      nodo.src = ruta;
      await nodo.decode();
      return nodo;
    } catch {
      console.error('No se pudo cargar', ruta);
    }
  }
  return null; // Sin esa pieza, el resto del personaje se ve igual.
}

// Teñir tarda; cada cuerpo se tiñe una vez por color mientras la app está abierta.
const tenidos = new Map();

async function cuerpoTenido(capa, clave, color) {
  const id = `${capa.imagen} ${color}`;
  if (!tenidos.has(id)) {
    const original = await cargar(capa);
    if (!original) return null;
    const lienzo = el('canvas');
    lienzo.height = ALTO_CUERPO;
    lienzo.width = Math.round((ALTO_CUERPO * original.naturalWidth) / original.naturalHeight);
    const pincel = lienzo.getContext('2d', { willReadFrequently: true });
    pincel.drawImage(original, 0, 0, lienzo.width, lienzo.height);
    const datos = pincel.getImageData(0, 0, lienzo.width, lienzo.height);
    tenir(datos.data, clave, color);
    pincel.putImageData(datos, 0, 0);
    tenidos.set(id, lienzo);
  }
  const { width, height } = tenidos.get(id);
  const copia = el('canvas', { width, height });
  copia.getContext('2d').drawImage(tenidos.get(id), 0, 0);
  return copia;
}

// `vista`: { catalogo, personaje }. La caja de la figura va de la cabeza a los pies y los
// objetos pueden salirse de ella. `solo` quita lo que lo rodea y `busto`, además, lo
// muestra de la cintura para arriba.
// `gesto` se mueve solo si ya lo aprendió.
export async function figura({ catalogo, personaje }, expresion, { busto = false, solo = busto, gesto } = {}) {
  const { lienzo, ropa } = catalogo;
  const color = (ropa.colores.find((c) => c.id === personaje.color_ropa) ?? ropa.colores[0]).color;
  const alto = lienzo.pies - lienzo.cabeza;

  const pieza = async (capa) => {
    const nodo = await (capa.es === 'figura' ? cuerpoTenido(capa, ropa.clave, color) : cargar(capa));
    if (!nodo) return null;
    nodo.className = 'pieza';
    nodo.style.cssText = `left: ${(100 * capa.x) / lienzo.ancho}%; top: ${(100 * (capa.y - lienzo.cabeza)) / alto}%; width: ${(100 * capa.ancho) / lienzo.ancho}%`;
    return nodo;
  };
  const capas = capasDe(catalogo, personaje, expresion);
  const [fondo, cuerpo, frente] = await Promise.all(
    [solo ? [] : capas.fondo, capas.cuerpo, solo ? [] : capas.frente].map((lista) => Promise.all(lista.map(pieza))));

  const vivo = el('div', { class: 'figura-cuerpo' }, ...cuerpo);
  const aprendido = gestosDe(catalogo, personaje).includes(gesto);
  if (aprendido) vivo.classList.add(`gesto-${gesto}`);
  else if (expresion === 'contento') vivo.classList.add('gesto-saltar'); // Lo hace desde el primer día.
  const nodo = el('div', { class: busto ? 'figura busto' : 'figura', role: 'img', 'aria-label': `Tu personaje, ${SIENTE[expresion]}` },
    ...fondo, vivo, ...frente);
  nodo.style.setProperty('--forma', `${lienzo.ancho} / ${alto}`);
  return nodo;
}

// El personaje de la cintura para arriba, con lo que dice al lado.
export const dice = (retrato, texto, etiqueta = 'h1') => el('div', { class: 'dice' },
  retrato, el(etiqueta, { class: 'habla', tabindex: etiqueta === 'h1' ? '-1' : null }, texto));
