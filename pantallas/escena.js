// La puerta a pantalla completa. Lo único que hay que decidir es entrar.
import { dibujarPuerta } from './puerta.js';
import { avisar, el, sinMovimiento } from './ui.js';

const MS_ENTRADA = 700;

// `arriba` son los textos sobre el arco; `personaje`, su figura de pie ante la puerta;
// `pedido`, lo que dice, y `pie`, lo que va debajo de Entrar.
// `musgo` y `musgoAntes`: si se limpió desde la última vez, se ve cómo se destapan las piedras.
// `destino`: la ruta, o una función que la prepara al entrar (por ejemplo, crea la tarea).
// `nota`: una línea pequeña bajo la acción, como «sin presión». `cerrada`: el día descansa.
export function escena({ inicios, musgo = 0, musgoAntes = null, ambiente = 'dia', arriba, personaje, pedido, pie = [], destino, accion, nota = null, cerrada = false }) {
  let a = destino;
  const href = (d) => (typeof d === 'function' ? '#mazmorra' : d);
  const limpiando = musgoAntes !== null && musgoAntes > musgo + 0.01;
  const puerta = dibujarPuerta({ inicios, musgo: limpiando ? musgoAntes : musgo, cerrada });
  if (limpiando) setTimeout(() => puerta.ponerMusgo(musgo), 700);
  const nodo = el('section', { class: 'escena', 'data-ambiente': ambiente, 'aria-label': 'La puerta' },
    el('div', { class: 'mundo' }, puerta.nodo, personaje),
    ...arriba,
    pedido,
    el('a', {
      class: 'entrar',
      href: href(a),
      onclick: async (e) => {
        e.preventDefault();
        const boton = e.currentTarget;
        if (boton.dataset.entrando) return;
        boton.dataset.entrando = 'si';
        let ir;
        try {
          ir = typeof a === 'function' ? await a() : a;
        } catch {
          delete boton.dataset.entrando;
          avisar('No se pudo guardar. Inténtalo de nuevo.');
          return;
        }
        if (!sinMovimiento()) {
          personaje.agacharse?.();
          nodo.classList.add('entrando');
          await puerta.abrir(MS_ENTRADA);
        }
        location.hash = ir;
      },
    }, el('span', { class: 'entrar-umbral' }, accion), nota && el('span', { class: 'entrar-nota' }, nota)),
    el('div', { class: 'escena-pie' }, ...pie));
  // Entrar se apoya siempre encima de lo que haya debajo, sean uno o tres enlaces.
  const piso = nodo.querySelector('.escena-pie');
  new ResizeObserver(() => nodo.style.setProperty('--alto-pie', `${piso.offsetHeight}px`)).observe(piso);
  // Al cambiar de tarea en lo que dice el zorro, Entrar lleva a la nueva.
  nodo.cambiarDestino = (otro) => { a = otro; nodo.querySelector('.entrar').setAttribute('href', href(otro)); };
  return nodo;
}

// El número más grande de la pantalla, con su explicación debajo.
export const cifraGrande = (cifra, texto, clase = '') => el('p', { class: `inicios ${clase}`.trim() },
  el('strong', {}, String(cifra)), ' ', el('span', {}, texto));
