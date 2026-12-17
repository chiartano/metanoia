// Captura en una sola pantalla: se escribe, se ve cómo queda y se guarda.
// Corregir es opcional: basta tocar una misión.
import { todos } from '../datos/db.js';
import { guardarMisiones, misionesPendientes } from '../datos/misiones.js';
import { leerPerfil } from '../datos/perfil.js';
import { textoAMisiones } from '../ia/sin-ia.js';
import { estaVivo, opcionDeJefe, opcionDeMision } from '../reglas/misiones.js';
import { conPlantilla, PLANTILLAS } from '../reglas/plantillas.js';
import { iconoAtributo, NOMBRE_ATRIBUTO, NOMBRE_DIFICULTAD } from './campos.js';
import { abrirEditor, editarMision } from './editor.js';
import { describir } from './misiones.js';
import { avisar, el } from './ui.js';

export const titulo = 'Libreta';

// Se conservan mientras la app siga abierta, por si el usuario sale sin guardar.
let texto = '';
let correcciones = new Map(); // Título escrito: misión corregida.

const cuantas = (n) => (n === 1 ? '1 tarea' : `${n} tareas`);

export async function mostrar({ id, hoy, recargar }) {
  const [{ atributos_foco }, pendientes, jefes] = await Promise.all([leerPerfil(), misionesPendientes(), todos('jefes')]);

  const misiones = () => textoAMisiones(texto, id ?? atributos_foco[0])
    .map(conPlantilla)
    .map((m) => ({ clave: m.titulo, mision: correcciones.get(m.titulo) ?? m }));

  const area = el('textarea', {
    id: 'captura-texto',
    rows: '3',
    required: true,
    'data-enfoque': true,
    'aria-describedby': 'captura-ayuda',
    oninput: () => {
      texto = area.value;
      area.setCustomValidity('');
      pintar();
    },
  });
  area.value = texto;

  const lista = el('ul', { class: 'lista' });
  const ayuda = el('p', { id: 'captura-ayuda', class: 'ayuda' });
  const guardar = el('button', { class: 'boton boton-luz' });

  function pintar() {
    const actuales = misiones();
    guardar.textContent = actuales.length > 0 ? `Guardar ${cuantas(actuales.length)}` : 'Guardar';
    ayuda.textContent = actuales.length > 0 ? 'Así quedan. Toca una solo si quieres cambiarla.' : 'Una cosa por línea.';
    lista.replaceChildren(...actuales.map(({ clave, mision }) => el('li', {},
      el('button', {
        type: 'button',
        class: 'fila',
        onclick: () => abrirEditor({
          nombre: 'Ajustar tarea',
          mision,
          boton: 'Listo',
          alGuardar: (cambios) => { correcciones.set(clave, { ...mision, ...cambios }); pintar(); },
        }),
      },
      iconoAtributo(mision.atributo),
      el('span', { class: 'fila-texto' },
        el('span', {}, mision.titulo),
        el('span', { class: 'ayuda' }, `${NOMBRE_ATRIBUTO[mision.atributo]}, ${NOMBRE_DIFICULTAD[mision.dificultad].toLowerCase()}`))))));
  }
  pintar();

  // Un toque agrega la línea. Si termina en «:», falta el nombre: el cursor queda ahí.
  const agregar = (titulo) => {
    const antes = texto && !texto.endsWith('\n') ? `${texto}\n` : texto;
    texto = `${antes}${titulo}${titulo.endsWith(':') ? ' ' : '\n'}`;
    area.value = texto;
    area.focus();
    area.setSelectionRange(texto.length, texto.length);
    area.setCustomValidity('');
    pintar();
  };
  // Primero el grupo de lo que se vino a anotar (por ejemplo, #captura/negocio).
  const grupos = PLANTILLAS.toSorted((a, b) => (b.atributo === id) - (a.atributo === id));
  const plantillas = el('section', { class: 'plantillas', 'aria-labelledby': 'captura-plantillas' },
    el('h2', { id: 'captura-plantillas' }, 'O toca una plantilla'),
    ...grupos.map(({ grupo, lista }, i) => el('details', { class: 'todas', open: i === 0 },
      el('summary', {}, grupo),
      el('div', { class: 'chips' }, ...lista.map((p) => el('button', {
        type: 'button', class: 'chip', onclick: () => agregar(p.titulo),
      }, p.titulo))))));

  // Todo lo anotado vive aquí, no en el recibidor: allá solo se ve una cosa a la vez.
  const pasos = jefes.filter(estaVivo).map((j) => opcionDeJefe(j, hoy)).filter(Boolean);
  const fila = (opcion, alTocar) => el('li', { class: 'tarea' },
    el('button', { type: 'button', class: 'fila', onclick: alTocar },
      iconoAtributo(opcion.atributo),
      el('span', { class: 'fila-texto' }, el('span', {}, opcion.titulo), el('span', { class: 'ayuda' }, describir(opcion)))),
    el('a', { class: 'enlace', href: `#mazmorra/${opcion.id}` }, 'Entrar'));
  const anotadas = pendientes.length + pasos.length > 0 && el('details', { class: 'todas tus-tareas' },
    el('summary', {}, `Tus tareas (${pendientes.length + pasos.length})`),
    el('ul', { class: 'lista' },
      ...pendientes.toSorted((a, b) => a.creada.localeCompare(b.creada))
        .map((m) => fila(opcionDeMision(m, hoy), () => editarMision(m, recargar))),
      ...pasos.map((o) => fila(o, () => { location.hash = `#mazmorra/${o.id}`; }))));

  return el('form', {
    class: 'captura',
    onsubmit: async (e) => {
      e.preventDefault();
      const actuales = misiones();
      if (actuales.length === 0) {
        area.setCustomValidity('Escribe al menos una cosa pendiente.');
        area.reportValidity();
        return;
      }
      guardar.disabled = true;
      try {
        await guardarMisiones(actuales.map((a) => a.mision), hoy);
        texto = '';
        correcciones = new Map();
        avisar(actuales.length === 1 ? 'Tarea guardada.' : `${cuantas(actuales.length)} guardadas.`);
        location.hash = '#hoy'; // Hoy ya pide lo primero de lo que anotaste.
      } catch {
        guardar.disabled = false;
        avisar('No se pudo guardar. Inténtalo de nuevo.');
      }
    },
  },
  el('h1', {}, el('label', { for: 'captura-texto' }, '¿Qué tienes en la cabeza?')),
  el('div', { class: 'campo campo-grande' }, area),
  guardar,
  ayuda,
  lista,
  plantillas,
  anotadas);
}
