// Enrutador y arranque.
import * as ajustes from './pantallas/ajustes.js';
import * as hoy from './pantallas/hoy.js';
import { pendiente } from './pantallas/pendiente.js';
import { avisar, el } from './pantallas/ui.js';

const PANTALLAS = {
  hoy,
  ajustes,
  captura: pendiente('Captura', 2),
  mazmorra: pendiente('Mazmorra', 3),
  botin: pendiente('Botín', 3),
  cofre: pendiente('Cofre', 5),
  jefes: pendiente('Jefes', 6),
  personaje: pendiente('Personaje', 5),
};

const contenedor = document.querySelector('#pantalla');
let turno = 0;

async function mostrarRuta({ enfocar = true } = {}) {
  const ruta = location.hash.slice(1);
  if (!Object.hasOwn(PANTALLAS, ruta)) {
    location.replace('#hoy');
    return;
  }

  // Si el usuario cambia de pantalla mientras esta carga, se descarta la vieja.
  const miTurno = ++turno;
  const pantalla = PANTALLAS[ruta];
  let contenido;
  try {
    contenido = await pantalla.mostrar({ recargar: () => mostrarRuta({ enfocar: false }) });
  } catch (error) {
    console.error(error);
    contenido = el('div', { class: 'grupo' },
      el('h1', { tabindex: '-1' }, 'No se pudieron leer tus datos'),
      el('p', { class: 'suave' }, 'Cierra la app por completo y vuelve a abrirla. Tus datos siguen en el teléfono.'));
  }
  if (miTurno !== turno) return;

  contenedor.replaceChildren(contenido);
  document.title = `${pantalla.titulo} | METANOIA`;
  for (const enlace of document.querySelectorAll('.barra a')) {
    if (enlace.hash === `#${ruta}`) enlace.setAttribute('aria-current', 'page');
    else enlace.removeAttribute('aria-current');
  }
  if (enfocar) {
    scrollTo(0, 0);
    contenedor.querySelector('h1')?.focus();
  }
}

async function registrarServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  let actualizando = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (actualizando) location.reload();
  });

  const registro = await navigator.serviceWorker.register('sw.js');
  const ofrecer = (trabajador) => avisar('Hay una versión nueva.', {
    accion: 'Actualizar',
    alTocar: () => { actualizando = true; trabajador.postMessage('activar'); },
  });

  if (registro.waiting && navigator.serviceWorker.controller) ofrecer(registro.waiting);
  registro.addEventListener('updatefound', () => {
    const nuevo = registro.installing;
    nuevo.addEventListener('statechange', () => {
      // Sin controlador es la primera instalación: no hay nada que actualizar.
      if (nuevo.state === 'installed' && navigator.serviceWorker.controller) ofrecer(nuevo);
    });
  });
}

addEventListener('hashchange', () => mostrarRuta());
mostrarRuta({ enfocar: false });
registrarServiceWorker().catch((error) => console.error('Sin modo sin conexión:', error));
// Pide al navegador que no borre los datos cuando falte espacio.
navigator.storage?.persist?.();
