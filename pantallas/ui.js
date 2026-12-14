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

export function icono(trazo) {
  const SVG = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const camino = document.createElementNS(SVG, 'path');
  camino.setAttribute('d', trazo);
  svg.append(camino);
  return svg;
}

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

// Devuelve true solo si el usuario toca el botón de confirmar.
export function confirmar({ titulo, texto, accion, peligro = false }) {
  return new Promise((resolver) => {
    const dialogo = el('dialog', { 'aria-labelledby': 'dialogo-titulo' },
      el('h1', { id: 'dialogo-titulo' }, titulo),
      el('p', {}, texto),
      el('form', { method: 'dialog' },
        el('button', { class: 'boton', value: 'no', autofocus: true }, 'Cancelar'),
        el('button', { class: `boton ${peligro ? 'boton-brasa' : 'boton-oro'}`, value: 'si' }, accion)));
    dialogo.addEventListener('close', () => {
      dialogo.remove();
      resolver(dialogo.returnValue === 'si');
    });
    document.body.append(dialogo);
    dialogo.showModal();
  });
}
