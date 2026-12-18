// Enrutador y arranque.
import { leerPerfil } from './datos/perfil.js';
import * as ajustes from './pantallas/ajustes.js';
import * as captura from './pantallas/captura.js';
import * as cofre from './pantallas/cofre.js';
import * as conversacion from './pantallas/conversacion.js';
import * as hoy from './pantallas/hoy.js';
import * as botin from './pantallas/botin.js';
import * as formaJefe from './pantallas/forma-jefe.js';
import * as jefe from './pantallas/jefe.js';
import * as jefes from './pantallas/jefes.js';
import * as mazmorra from './pantallas/mazmorra.js';
import * as noche from './pantallas/noche.js';
import * as personaje from './pantallas/personaje.js';
import * as probabilidades from './pantallas/probabilidades.js';
import * as regreso from './pantallas/regreso.js';
import * as rescate from './pantallas/rescate.js';
import * as respuesta from './pantallas/respuesta.js';
import * as revision from './pantallas/revision.js';
import * as primerUso from './pantallas/primer-uso.js';
import { avisar, el, pintarBarraDeEstado } from './pantallas/ui.js';
import { encendido } from './reglas/config.js';
import { fechaDeJuego } from './reglas/fecha.js';

const PANTALLAS = {
  hoy,
  captura,
  ajustes,
  mazmorra,
  noche,
  botin,
  rescate,
  respuesta,
  revision,
  regreso,
  conversacion,
  cofre,
  probabilidades,
  jefes,
  jefe,
  'jefe-nuevo': formaJefe.nuevo,
  'jefe-editar': formaJefe.editar,
  personaje,
};

// Pantallas de piezas apagadas en config.js: llevan al recibidor.
const DE_PIEZA = {
  cofre: 'cofre', probabilidades: 'probabilidades', jefes: 'jefes', jefe: 'jefes', 'jefe-nuevo': 'jefes', 'jefe-editar': 'jefes',
};

const contenedor = document.querySelector('#pantalla');
let turno = 0;
let fechaMostrada;
let salida = new AbortController(); // Avisa a la pantalla que ya no está a la vista.

async function mostrarRuta({ enfocar = true } = {}) {
  const [ruta, id] = location.hash.slice(1).split('/');
  if (!Object.hasOwn(PANTALLAS, ruta) || (DE_PIEZA[ruta] && !encendido(DE_PIEZA[ruta]))) {
    location.replace('#hoy');
    return;
  }

  // Si el usuario cambia de pantalla mientras esta carga, se descarta la vieja.
  const miTurno = ++turno;
  salida.abort();
  salida = new AbortController();
  const { signal: senal } = salida;
  const fecha = fechaDeJuego(new Date());
  let pantalla = PANTALLAS[ruta];
  let contenido;
  try {
    // Ajustes queda abierto desde el inicio para poder importar un respaldo.
    const { iniciado_en } = await leerPerfil();
    if (!iniciado_en && ruta !== 'ajustes') pantalla = primerUso;
    contenido = await pantalla.mostrar({ id, hoy: fecha, senal, recargar: () => mostrarRuta({ enfocar: false }) });
  } catch (error) {
    console.error(error);
    contenido = el('div', { class: 'grupo' },
      el('h1', { tabindex: '-1' }, 'No se pudieron leer tus datos'),
      el('p', { class: 'suave' }, 'Cierra la app por completo y vuelve a abrirla. Tus datos siguen en el teléfono.'));
  }
  if (miTurno !== turno) return;

  fechaMostrada = fecha;
  contenedor.replaceChildren(contenido);
  // En el taller no hay puertas de escape: solo la tarea, el zorro y el tiempo.
  document.body.classList.toggle('sin-barra', pantalla === primerUso || pantalla === mazmorra);
  pintarBarraDeEstado();
  document.title = `${pantalla.titulo} | METANOIA`;
  for (const enlace of document.querySelectorAll('.barra a')) {
    if (enlace.hash === `#${pantalla.seccion ?? ruta}`) enlace.setAttribute('aria-current', 'page');
    else enlace.removeAttribute('aria-current');
  }
  if (enfocar) {
    scrollTo(0, 0);
    (contenedor.querySelector('[data-enfoque]') ?? contenedor.querySelector('h1'))?.focus();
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
    duracion: Infinity,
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
// Si la app quedó abierta de un día para otro, Hoy se pone al día al volver.
document.addEventListener('visibilitychange', () => {
  const cambioElDia = fechaDeJuego(new Date()) !== fechaMostrada;
  if (document.visibilityState === 'visible' && cambioElDia && location.hash === '#hoy') mostrarRuta({ enfocar: false });
});
mostrarRuta({ enfocar: false });
registrarServiceWorker().catch((error) => console.error('Sin modo sin conexión:', error));
// Pide al navegador que no borre los datos cuando falte espacio.
navigator.storage?.persist?.();
