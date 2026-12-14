// La puerta a pantalla completa. Lo único que hay que decidir es entrar.
import { dibujarPuerta } from './puerta.js';
import { el, sinMovimiento } from './ui.js';

const MS_ENTRADA = 700;

// `arriba` son los textos sobre el arco; `pie`, lo que va debajo de Entrar.
export function escena({ inicios, arriba, pie = [], destino, accion }) {
  const puerta = dibujarPuerta(inicios);
  const nodo = el('section', { class: 'escena', 'aria-label': 'La puerta' },
    puerta.nodo,
    ...arriba,
    el('a', {
      class: 'entrar',
      href: destino,
      onclick: async (e) => {
        if (sinMovimiento()) return;
        e.preventDefault();
        nodo.classList.add('entrando');
        await puerta.abrir(MS_ENTRADA);
        location.hash = destino;
      },
    }, accion),
    el('div', { class: 'escena-pie' }, ...pie));
  return nodo;
}

// El número más grande de la pantalla, con su explicación debajo.
export const cifraGrande = (cifra, texto, clase = '') => el('p', { class: `inicios ${clase}`.trim() },
  el('strong', {}, String(cifra)), ' ', el('span', {}, texto));
