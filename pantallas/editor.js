// Diálogo para editar o archivar una misión.
import { cambiarMision } from '../datos/misiones.js';
import { camposMision } from './campos.js';
import { avisar, el } from './ui.js';

export function editarMision(mision, alCambiar) {
  const campos = camposMision(mision, { conFecha: true });

  async function aplicar(cambios, texto, opciones) {
    try {
      await cambiarMision(mision.id, cambios);
      dialogo.close();
      alCambiar();
      avisar(texto, opciones);
    } catch {
      avisar('No se pudo guardar. Inténtalo de nuevo.');
    }
  }

  const archivar = () => aplicar({ estado: 'archivada' }, 'Misión archivada.', {
    duracion: 8000,
    accion: 'Deshacer',
    alTocar: async () => {
      await cambiarMision(mision.id, { estado: 'pendiente' });
      alCambiar();
    },
  });

  const dialogo = el('dialog', { 'aria-labelledby': 'editor-titulo' },
    el('h1', { id: 'editor-titulo', tabindex: '-1', autofocus: true }, 'Editar misión'),
    el('form', {
      class: 'editor',
      onsubmit: (e) => { e.preventDefault(); aplicar(campos.leer(), 'Cambios guardados.'); },
    },
    campos.nodo,
    el('div', { class: 'botones' },
      el('button', { type: 'button', class: 'boton', onclick: () => dialogo.close() }, 'Cancelar'),
      el('button', { class: 'boton boton-oro' }, 'Guardar')),
    el('button', { type: 'button', class: 'enlace', onclick: archivar }, 'Archivar misión')));
  dialogo.addEventListener('close', () => dialogo.remove());
  document.body.append(dialogo);
  dialogo.showModal();
}
