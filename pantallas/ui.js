// Piezas compartidas de la interfaz.

// Crea un elemento. El texto siempre entra como texto, nunca como HTML.
export function el(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) {
    if (nombre.startsWith('on')) nodo.addEventListener(nombre.slice(2), valor);
    else if (valor === true) nodo.setAttribute(nombre, '');
    else if (valor !== false && valor != null) nodo.setAttribute(nombre, valor);
  }
  nodo.append(...hijos.filter((h) => h != null && h !== false));
  return nodo;
}

// Como `el`, para dibujos SVG.
export function svg(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElementNS('http://www.w3.org/2000/svg', etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) nodo.setAttribute(nombre, valor);
  nodo.append(...hijos.filter(Boolean));
  return nodo;
}

export const icono = (trazo) =>
  svg('svg', { viewBox: '0 0 24 24', class: 'icono', 'aria-hidden': 'true' }, svg('path', { d: trazo }));

export const vibrar = (patron) => navigator.vibrate?.(patron);

// La barra de estado del teléfono toma el color del fondo.
export function pintarBarraDeEstado() {
  document.querySelector('meta[name="theme-color"]').content =
    getComputedStyle(document.body).getPropertyValue('--noche').trim();
}

// Cada mundo cambia los colores de toda la app: 'luz' al cruzar la puerta, 'madera' al trabajar.
export function cambiarMundo(nodo, mundo) {
  nodo.dataset.mundo = mundo;
  pintarBarraDeEstado();
}

export const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Con `duracion: Infinity` el aviso se queda hasta que el usuario toque su botón.
export function avisar(texto, { accion, alTocar, duracion = 4000 } = {}) {
  const aviso = el('div', { class: 'aviso' }, el('span', {}, texto));
  if (accion) {
    aviso.append(el('button', {
      type: 'button', class: 'boton', onclick: () => { aviso.remove(); alTocar(); },
    }, accion));
  }
  if (Number.isFinite(duracion)) setTimeout(() => aviso.remove(), duracion);
  document.querySelector('#avisos').append(aviso);
}

// Para lo que ya se ve en pantalla pero un lector de pantalla no diría solo.
export function anunciar(texto) {
  const nodo = el('span', { class: 'visualmente-oculto' }, texto);
  document.querySelector('#avisos').append(nodo);
  setTimeout(() => nodo.remove(), 4000);
}

// Devuelve true solo si el usuario toca el botón de confirmar.
export function confirmar({ titulo, texto, accion, peligro = false }) {
  return new Promise((resolver) => {
    const dialogo = el('dialog', { 'aria-labelledby': 'dialogo-titulo' },
      el('h1', { id: 'dialogo-titulo' }, titulo),
      el('p', {}, texto),
      el('form', { method: 'dialog' },
        el('button', { class: 'boton', value: 'no', autofocus: true }, 'Cancelar'),
        el('button', { class: `boton ${peligro ? 'boton-peligro' : 'boton-luz'}`, value: 'si' }, accion)));
    dialogo.addEventListener('close', () => {
      dialogo.remove();
      resolver(dialogo.returnValue === 'si');
    });
    document.body.append(dialogo);
    dialogo.showModal();
  });
}
