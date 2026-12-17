// Diálogo para ajustar una misión, esté guardada o no.
import { cambiarMision } from '../datos/misiones.js';
import { camposMision } from './campos.js';
import { avisar, el } from './ui.js';
import { encendido } from '../reglas/config.js';

// `alGuardar` recibe los cambios. Si falla, el diálogo queda abierto con lo escrito.
export function abrirEditor({ nombre, mision, boton, conExtras = false, alGuardar, pie }) {
  const campos = camposMision(mision, { conExtras });
  const cerrar = () => dialogo.close();

  const dialogo = el('dialog', { 'aria-labelledby': 'editor-titulo' },
    el('h1', { id: 'editor-titulo', tabindex: '-1', autofocus: true }, nombre),
    el('form', {
      class: 'editor',
      onsubmit: async (e) => {
        e.preventDefault();
        try {
          await alGuardar(campos.leer());
          cerrar();
        } catch {
          avisar('No se pudo guardar. Inténtalo de nuevo.');
        }
      },
    },
    campos.nodo,
    el('div', { class: 'botones' },
      el('button', { type: 'button', class: 'boton', onclick: cerrar }, 'Cancelar'),
      el('button', { class: 'boton boton-luz' }, boton)),
    pie?.(cerrar)));
  dialogo.addEventListener('close', () => dialogo.remove());
  document.body.append(dialogo);
  dialogo.showModal();
}

export function editarMision(mision, alCambiar) {
  async function archivar(cerrar) {
    try {
      await cambiarMision(mision.id, { estado: 'archivada' });
      cerrar();
      alCambiar();
      avisar('Tarea archivada.', {
        duracion: 8000,
        accion: 'Deshacer',
        alTocar: async () => {
          await cambiarMision(mision.id, { estado: 'pendiente' });
          alCambiar();
        },
      });
    } catch {
      avisar('No se pudo archivar. Inténtalo de nuevo.');
    }
  }

  abrirEditor({
    nombre: 'Editar tarea',
    mision,
    boton: 'Guardar',
    conExtras: true,
    alGuardar: async (cambios) => {
      await cambiarMision(mision.id, cambios);
      alCambiar();
      avisar('Tarea guardada.');
    },
    pie: (cerrar) => el('div', { class: 'editor-pie' },
      encendido('jefes') && el('a', { class: 'enlace', href: `#jefe-nuevo/${mision.id}`, onclick: cerrar }, 'Convertir en jefe'),
      el('button', { type: 'button', class: 'enlace', onclick: () => archivar(cerrar) }, 'Archivar tarea')),
  });
}
