// La puerta a pantalla completa. Lo único que hay que decidir es entrar.
import { dibujarPuerta } from './puerta.js';
import { el, sinMovimiento } from './ui.js';

const MS_ENTRADA = 700;

// `arriba` son los textos sobre el arco; `personaje`, su figura de pie ante la puerta;
// `pedido`, lo que dice, y `pie`, lo que va debajo de Entrar.
// `musgo` y `musgoAntes`: si se limpió desde la última vez, se ve cómo se destapan las piedras.
export function escena({ inicios, musgo = 0, musgoAntes = null, ambiente = 'dia', arriba, personaje, pedido, pie = [], destino, accion }) {
  let a = destino;
  const limpiando = musgoAntes !== null && musgoAntes > musgo + 0.01;
  const puerta = dibujarPuerta({ inicios, musgo: limpiando ? musgoAntes : musgo });
  if (limpiando) setTimeout(() => puerta.ponerMusgo(musgo), 700);
  const nodo = el('section', { class: 'escena', 'data-ambiente': ambiente, 'aria-label': 'La puerta' },
    el('div', { class: 'mundo' }, puerta.nodo, personaje),
    ...arriba,
    pedido,
    el('a', {
      class: 'entrar',
      href: a,
      onclick: async (e) => {
        if (sinMovimiento()) return;
        e.preventDefault();
        personaje.agacharse?.();
        nodo.classList.add('entrando');
        await puerta.abrir(MS_ENTRADA);
        location.hash = a;
      },
    }, el('span', { class: 'entrar-umbral' }, accion)),
    el('div', { class: 'escena-pie' }, ...pie));
  // Entrar se apoya siempre encima de lo que haya debajo, sean uno o tres enlaces.
  const piso = nodo.querySelector('.escena-pie');
  new ResizeObserver(() => nodo.style.setProperty('--alto-pie', `${piso.offsetHeight}px`)).observe(piso);
  // Al cambiar de tarea en lo que dice el zorro, Entrar lleva a la nueva.
  nodo.cambiarDestino = (otro) => { a = otro; nodo.querySelector('.entrar').href = otro; };
  return nodo;
}

// El número más grande de la pantalla, con su explicación debajo.
export const cifraGrande = (cifra, texto, clase = '') => el('p', { class: `inicios ${clase}`.trim() },
  el('strong', {}, String(cifra)), ' ', el('span', {}, texto));
