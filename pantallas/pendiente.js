// Pantalla provisional. Cada una se reemplaza por su módulo al llegar a su hito.
import { el } from './ui.js';

export const pendiente = (titulo, hito) => ({
  titulo,
  mostrar: () => el('div', { class: 'grupo' },
    el('h1', { tabindex: '-1' }, titulo),
    el('p', { class: 'suave' }, `Esta pantalla se construye en el hito ${hito}.`)),
});
