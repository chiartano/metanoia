// El personaje en pantalla: sus piezas según datos/personaje.json, lo que lleva puesto y,
// en la puerta o en su cuarto, las cosas que ha ganado. Se mueve solo mientras se ve.
import { cuartoDe, gestosDe, juntoDe, puestosDe } from '../reglas/personaje.js';
import { ASENTARSE, CUARTO, paredes, ponerCosa } from './cuarto.js';
import { NOMBRES_DE_POSES, nuevoPersonaje } from './dibujo-personaje.js';
import { tenir } from './tenir.js';
import { el, sinMovimiento } from './ui.js';

const SIENTE = {
  neutral: 'tranquilo', contento: 'contento', concentrado: 'concentrado', cansado: 'cansado', pidiendo: 'con algo que pedirte',
};

// Lo que se ve de cada figura, en unidades de su escena. `pies` es dónde se para y `escala`,
// cuánto mide el dibujo original allí. La puerta usa las medidas de pantallas/puerta.js.
const MARCOS = {
  figura: { x: 60, y: 0, ancho: 744, alto: 1100, pies: [432, 1046], escala: 1 },
  busto: { x: 232, y: 100, ancho: 400, alto: 480, pies: [432, 1046], escala: 1 },
  puerta: { x: 12.5, y: 205, ancho: 350, alto: 400, pies: [187.5, 549], escala: 0.25 },
  cuarto: { x: 0, y: 0, ...CUARTO, pies: [175, 498], escala: 0.25 },
};
const BASE = NOMBRES_DE_POSES.map((n) => `pose_${n}`);
const NITIDEZ = 2; // Puntos por píxel como máximo: más no se nota y cuesta batería.

// ---- Imágenes ----

const imagenes = new Map();
function cargar(ruta) {
  if (!imagenes.has(ruta)) {
    imagenes.set(ruta, (async () => {
      const imagen = new Image();
      imagen.src = ruta;
      try {
        await imagen.decode();
        return imagen;
      } catch {
        console.error('No se pudo cargar', ruta);
        imagenes.delete(ruta); // Se vuelve a intentar la próxima vez.
        return null; // Sin esa pieza, el resto del personaje se ve igual.
      }
    })());
  }
  return imagenes.get(ruta);
}

// Cada pose trae al lado la máscara de su camiseta (`_ropa.png`); se tiñe del color elegido,
// una vez por color mientras la app está abierta.
const tenidas = new Map();
function tenida(ruta, color) {
  const id = `${ruta} ${color}`;
  if (!tenidas.has(id)) {
    tenidas.set(id, Promise.all([cargar(ruta), cargar(ruta.replace(/\.webp$/, '_ropa.png'))]).then(([original, mascara]) => {
      if (!original) { tenidas.delete(id); return null; }
      if (!mascara) return original;
      const lienzo = el('canvas', { width: original.naturalWidth, height: original.naturalHeight });
      const pincel = lienzo.getContext('2d', { willReadFrequently: true });
      pincel.drawImage(mascara, 0, 0);
      const marca = pincel.getImageData(0, 0, lienzo.width, lienzo.height).data;
      pincel.clearRect(0, 0, lienzo.width, lienzo.height);
      pincel.drawImage(original, 0, 0);
      const datos = pincel.getImageData(0, 0, lienzo.width, lienzo.height);
      tenir(datos.data, marca, color);
      pincel.putImageData(datos, 0, 0);
      return lienzo;
    }));
  }
  return tenidas.get(id);
}

// Lo que lleva puesto, por capa del dibujo.
function capasDe(puestos) {
  const capas = {};
  for (const { capas: suyas } of puestos) {
    for (const [capa, pieza] of Object.entries(suyas)) (capas[capa] ??= []).push(pieza);
  }
  return capas;
}

// Todo lo que hace falta para dibujarlo: { img, capas, cosas }.
async function armar(catalogo, personaje, lugar) {
  const { carpeta, piezas, ropa } = catalogo;
  const color = (ropa.colores.find((c) => c.id === personaje.color_ropa) ?? ropa.colores[0]).color;
  const { etapas } = catalogo.atributos.cuerpo;
  const suya = etapas[Math.min(personaje.atributos.cuerpo.etapa, etapas.length) - 1]?.carpeta ?? carpeta;
  const capas = capasDe(puestosDe(catalogo, personaje));
  const cosas = lugar === 'cuarto' ? cuartoDe(catalogo, personaje) : lugar === 'puerta' ? juntoDe(catalogo, personaje) : [];
  const nombres = [
    ...BASE.map((n) => [n, suya]),
    ...Object.values(capas).flat().map((p) => [typeof p === 'string' ? p : p.imagen, carpeta]),
    ...cosas.map((c) => [c.accesorio.id, carpeta]),
  ];
  const img = {};
  await Promise.all(nombres.map(async ([nombre, desde]) => {
    const ruta = `${desde}${nombre}.webp`;
    const imagen = await (ropa.tenidas.includes(nombre) ? tenida(ruta, color) : cargar(ruta));
    if (!imagen) return;
    const [x, y] = piezas[nombre] ?? [0, 0];
    img[nombre] = { imagen, x, y };
  }));
  return { img, capas, cosas: cosas.filter((c) => img[c.accesorio.id]) };
}

// ---- El reloj ----
// Uno solo para todas las figuras. Se detiene cuando ninguna se ve.

const vivas = new Set();
let pedido = 0;
let antes = null;
function cuadro(ahora) {
  const dt = antes === null ? 0 : Math.min(0.05, (ahora - antes) / 1000);
  antes = ahora;
  for (const viva of vivas) {
    if (viva.nodo.isConnected) viva.puesta = true;
    else if (viva.puesta || ahora - viva.creada > 10000) { vivas.delete(viva); viva.soltar(); continue; }
    if (viva.visible) viva.paso(dt);
  }
  pedido = vivas.size > 0 ? requestAnimationFrame(cuadro) : 0;
  if (!pedido) antes = null;
}
function animar(viva) {
  vivas.add(viva);
  if (!pedido) pedido = requestAnimationFrame(cuadro);
}

// ---- La figura ----

// Dónde queda, en % del marco, el centro de lo que el detalle pone en el cuerpo.
function puntoDe(detalle, img, catalogo, marco) {
  const pieza = Object.values(detalle.capas ?? {}).map((p) => (typeof p === 'string' ? p : p.imagen)).find((n) => img[n]);
  if (!pieza) return null;
  const { imagen, x, y } = img[pieza];
  const ancho = imagen.naturalWidth ?? imagen.width;
  const alto = imagen.naturalHeight ?? imagen.height;
  const [px, py] = marco.pies;
  const [lx, ly] = catalogo.lienzo.pies;
  const ex = px + marco.escala * (x + ancho / 2 - lx);
  const ey = py + marco.escala * (y + alto / 2 - ly);
  return [(100 * (ex - marco.x)) / marco.ancho, (100 * (ey - marco.y)) / marco.alto];
}

// `vista`: { catalogo, personaje }. `lugar`: 'puerta' o 'cuarto' para dibujarlo allí con las
// cosas que ha ganado; sin él va solo. `busto` lo muestra de la cintura para arriba.
// `gesto` se mueve solo si ya lo aprendió. `nuevos`: ids que acaba de ganar, para que caigan.
// `foco`: un detalle que lleva puesto; se marca su sitio para que la mirada vaya ahí.
// El nodo trae saludar(), agacharse() y vestir(personaje).
export async function figura({ catalogo, personaje }, expresion, { busto = false, gesto, lugar = null, nuevos = [], foco = null } = {}) {
  const marco = MARCOS[busto ? 'busto' : lugar ?? 'figura'];
  const armado = await armar(catalogo, personaje, lugar);
  const personajeVivo = nuevoPersonaje(armado.img, armado.capas, expresion);
  const lienzo = el('canvas');
  const fondo = lugar && el('canvas', { class: 'figura-escena' });
  const vivo = el('div', { class: 'figura-cuerpo' }, lienzo);
  const [px, py] = marco.pies;
  vivo.style.transformOrigin = `${(100 * (px - marco.x)) / marco.ancho}% ${(100 * (py - marco.y)) / marco.alto}%`;
  const aprendido = gestosDe(catalogo, personaje).includes(gesto);
  if (aprendido) personajeVivo.gesto(gesto); // Cada gesto es una pose dibujada.
  const salta = expresion === 'contento' && !(aprendido && gesto === 'agacharse'); // Celebra desde el primer día.
  const clase = ['figura', busto && 'busto', lugar && `en-${lugar}`].filter(Boolean).join(' ');
  const etiqueta = lugar === 'cuarto' ? 'Tu personaje en su cuarto' : 'Tu personaje';
  const nodo = el('div', { class: clase, role: 'img', 'aria-label': `${etiqueta}, ${SIENTE[expresion] ?? SIENTE.neutral}` }, fondo, vivo);
  nodo.style.setProperty('--forma', `${marco.ancho} / ${marco.alto}`);
  const punto = foco && puntoDe(foco, armado.img, catalogo, marco);
  if (punto) {
    nodo.classList.add('con-foco');
    nodo.style.setProperty('--foco-x', `${punto[0]}%`);
    nodo.style.setProperty('--foco-y', `${punto[1]}%`);
    nodo.append(el('span', { class: 'figura-foco', 'aria-hidden': 'true' }));
  }

  let reloj = 0;
  let sucio = true;
  let ancho = 0;
  const llegadas = Object.fromEntries(nuevos.map((id) => [id, null])); // Empiezan a caer al verse.

  function medir() {
    const visto = nodo.clientWidth;
    if (visto > 0 && ancho === 0 && salta && !sinMovimiento()) personajeVivo.saltar(); // Al aparecer, salta.
    ancho = visto;
    if (!visto) return;
    const escala = Math.min(devicePixelRatio || 1, NITIDEZ);
    for (const lamina of [lienzo, fondo].filter(Boolean)) {
      lamina.width = Math.round(visto * escala);
      lamina.height = Math.round((visto * escala * marco.alto) / marco.ancho);
    }
    sucio = true;
    if (sinMovimiento()) dibujar();
  }

  const enEscena = (pincel, lamina) => {
    const k = lamina.width / marco.ancho;
    pincel.setTransform(k, 0, 0, k, -marco.x * k, -marco.y * k);
  };
  function dibujarFondo() {
    const pincel = fondo.getContext('2d');
    pincel.setTransform(1, 0, 0, 1, 0, 0);
    pincel.clearRect(0, 0, fondo.width, fondo.height);
    enEscena(pincel, fondo);
    if (lugar === 'cuarto') paredes(pincel);
    for (const cosa of armado.cosas) {
      const desde = llegadas[cosa.accesorio.id];
      const llego = desde === undefined || sinMovimiento() ? 9 : reloj - (desde ?? reloj);
      ponerCosa(pincel, armado.img[cosa.accesorio.id].imagen, cosa, llego);
    }
  }
  function dibujar() {
    if (!lienzo.width) return;
    if (fondo) {
      for (const id of Object.keys(llegadas)) llegadas[id] ??= reloj;
      const cayendo = Object.values(llegadas).some((desde) => reloj - desde < ASENTARSE);
      if (sucio || cayendo) dibujarFondo();
    }
    sucio = false;
    const pincel = lienzo.getContext('2d');
    pincel.setTransform(1, 0, 0, 1, 0, 0);
    pincel.clearRect(0, 0, lienzo.width, lienzo.height);
    enEscena(pincel, lienzo);
    pincel.translate(px, py);
    pincel.scale(marco.escala, marco.escala);
    pincel.translate(-catalogo.lienzo.pies[0], -catalogo.lienzo.pies[1]);
    personajeVivo.dibujar(pincel);
  }

  const viva = {
    nodo,
    creada: performance.now(),
    puesta: false,
    visible: true,
    paso(dt) {
      if (sinMovimiento()) {
        if (sucio) { personajeVivo.posar(); dibujar(); }
        return;
      }
      reloj += dt;
      personajeVivo.avanzar(dt / 2);
      personajeVivo.avanzar(dt / 2);
      dibujar();
    },
    soltar() { tamano.disconnect(); vista.disconnect(); },
  };
  const tamano = new ResizeObserver(medir);
  tamano.observe(nodo);
  const vista = new IntersectionObserver(([entrada]) => { viva.visible = entrada.isIntersecting; });
  vista.observe(nodo);
  animar(viva);

  vivo.addEventListener('click', (e) => {
    const { left, width } = vivo.getBoundingClientRect();
    personajeVivo.tocar(e.clientX < left + width / 2 ? -1 : 1);
  });
  const siSeMueve = (accion) => () => { if (!sinMovimiento()) accion(); };
  Object.assign(nodo, {
    saludar: siSeMueve(() => personajeVivo.saludar(0.3)),
    agacharse: siSeMueve(() => personajeVivo.agacharse()),
    async vestir(otro) {
      const nuevo = await armar(catalogo, otro, lugar);
      Object.assign(armado.img, nuevo.img);
      armado.cosas = nuevo.cosas;
      personajeVivo.vestir(nuevo.capas);
      sucio = true;
      if (sinMovimiento()) dibujar();
    },
  });
  return nodo;
}

// El personaje de la cintura para arriba, con lo que dice al lado.
export const dice = (retrato, texto, etiqueta = 'h1') => el('div', { class: 'dice' },
  retrato, el(etiqueta, { class: 'habla', tabindex: etiqueta === 'h1' ? '-1' : null }, texto));
