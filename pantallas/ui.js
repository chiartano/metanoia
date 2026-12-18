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
  const color = getComputedStyle(document.body).getPropertyValue('--noche').trim();
  document.querySelector('meta[name="theme-color"]').content = color;
  // Si Android dibuja la app detrás de su barra, debajo se ve el mismo color.
  document.documentElement.style.backgroundColor = color;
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

// Mantiene la pantalla encendida mientras `senal` no termine. Si el teléfono la apaga
// igual (batería baja), se vuelve a pedir al regresar.
export function mantenerEncendida(senal) {
  if (!('wakeLock' in navigator)) return;
  let candado = null;
  const pedir = async () => {
    if (document.visibilityState !== 'visible' || senal.aborted || (candado && !candado.released)) return;
    try {
      candado = await navigator.wakeLock.request('screen');
      if (senal.aborted) candado.release();
    } catch {
      // Sin permiso o sin batería: el temporizador sigue igual.
    }
  };
  document.addEventListener('visibilitychange', pedir, { signal: senal });
  senal.addEventListener('abort', () => candado?.release());
  pedir();
}

// Tres tonos cortos. El navegador solo deja sonar después de algún toque en la app.
let audio;
export function sonar() {
  try {
    audio ??= new AudioContext();
    audio.resume();
    const ahora = audio.currentTime;
    [0, 0.25, 0.5].forEach((desfase, i) => {
      const tono = audio.createOscillator();
      const volumen = audio.createGain();
      tono.frequency.value = i === 2 ? 880 : 660;
      volumen.gain.setValueAtTime(0.0001, ahora + desfase);
      volumen.gain.exponentialRampToValueAtTime(0.3, ahora + desfase + 0.02);
      volumen.gain.exponentialRampToValueAtTime(0.0001, ahora + desfase + 0.2);
      tono.connect(volumen).connect(audio.destination);
      tono.start(ahora + desfase);
      tono.stop(ahora + desfase + 0.22);
    });
  } catch {
    // Sin audio: queda la vibración.
  }
}
