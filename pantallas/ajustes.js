import { borrarTodo, leerTodo, reemplazarTodo } from '../datos/db.js';
import { cambiarPerfil, leerPerfil } from '../datos/perfil.js';
import { crearRespaldo, leerRespaldo, nombreArchivo } from '../datos/respaldo.js';
import { elegirFoco } from './campos.js';
import { seccionAvisos } from './avisos.js';
import { seccionHardcore } from './hardcore.js';
import { seccionTentaciones } from './tentaciones.js';
import { encendido } from '../reglas/config.js';
import { avisar, confirmar, el } from './ui.js';

export const titulo = 'Ajustes';
export const seccion = 'personaje'; // Se llega desde la Sala.

async function guardarCampo(cambios) {
  try {
    await cambiarPerfil(cambios);
    avisar('Guardado.');
  } catch {
    avisar('No se pudo guardar. Revisa el espacio libre del teléfono.');
  }
}

async function exportar() {
  try {
    const respaldo = crearRespaldo(await leerTodo());
    const url = URL.createObjectURL(new Blob([JSON.stringify(respaldo)], { type: 'application/json' }));
    el('a', { href: url, download: nombreArchivo() }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    avisar('Respaldo creado. Búscalo en Descargas.');
  } catch {
    avisar('No se pudo crear el respaldo.');
  }
}

async function importar(archivo, recargar) {
  try {
    const almacenes = leerRespaldo(await archivo.text());
    const seguro = await confirmar({
      titulo: '¿Importar este respaldo?',
      texto: `«${archivo.name}» reemplaza todo lo que hay ahora en la app.`,
      accion: 'Importar',
    });
    if (!seguro) return;
    await reemplazarTodo(almacenes);
    avisar('Respaldo importado.');
    recargar();
  } catch (error) {
    avisar(error.message, { duracion: 7000 });
  }
}

async function borrar(recargar) {
  const seguro = await confirmar({
    titulo: '¿Borrar todos los datos?',
    texto: 'Se borra todo tu progreso de este teléfono. Solo podrás recuperarlo con un respaldo exportado.',
    accion: 'Borrar todo',
    peligro: true,
  });
  if (!seguro) return;
  try {
    await borrarTodo();
    avisar('Datos borrados.');
    recargar();
  } catch {
    avisar('No se pudieron borrar los datos.');
  }
}

export async function mostrar({ recargar }) {
  const [perfil, tentaciones] = await Promise.all([leerPerfil(), seccionTentaciones()]);
  const foco = elegirFoco(perfil.atributos_foco);
  foco.nodo.addEventListener('change', () => {
    if (foco.valido()) guardarCampo({ atributos_foco: foco.leer() });
    else avisar('Elige 2 o 3 atributos para guardar el cambio.');
  });

  const selector = el('input', {
    type: 'file',
    accept: '.json,application/json',
    hidden: true,
    onchange: async () => {
      const [archivo] = selector.files;
      if (archivo) await importar(archivo, recargar);
      selector.value = '';
    },
  });

  return el('div', {},
    el('h1', { tabindex: '-1' }, 'Ajustes'),
    el('div', { class: 'pila' },
      seccionAvisos(perfil, recargar), // Primero: sin avisos, la app depende de que te acuerdes.
      encendido('tentaciones') && tentaciones,
      el('section', { class: 'grupo', 'aria-labelledby': 'tu-partida' },
        el('h2', { id: 'tu-partida' }, 'Lo básico'),
        el('div', { class: 'campo' },
          el('label', { for: 'nombre' }, 'Nombre'),
          el('input', {
            id: 'nombre',
            value: perfil.nombre,
            maxlength: '30',
            autocomplete: 'given-name',
            enterkeyhint: 'done',
            onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) e.target.blur(); },
            onchange: (e) => guardarCampo({ nombre: e.target.value.trim() }),
          })),
        encendido('cofre') && el('div', { class: 'campo' },
          el('label', { for: 'hora-cofre' }, 'Hora del cofre'),
          el('input', {
            id: 'hora-cofre',
            type: 'time',
            value: perfil.hora_cofre,
            required: true,
            onchange: (e) => {
              if (e.target.value) guardarCampo({ hora_cofre: e.target.value });
            },
          })),
        foco.nodo),
      encendido('hardcore') && seccionHardcore(perfil.hardcore),
      encendido('probabilidades') && el('section', { class: 'grupo', 'aria-labelledby': 'las-reglas' },
        el('h2', { id: 'las-reglas' }, 'Las reglas a la vista'),
        el('a', { class: 'boton', href: '#probabilidades' }, 'Probabilidades del botín y del cofre')),
      el('section', { class: 'grupo', 'aria-labelledby': 'tus-datos' },
        el('h2', { id: 'tus-datos' }, 'Tus datos'),
        el('p', { class: 'suave' },
          'Todo se guarda solo en este teléfono. Exporta un respaldo de vez en cuando y guárdalo en otro lugar.'),
        el('button', { type: 'button', class: 'boton boton-luz', onclick: exportar }, 'Exportar respaldo'),
        el('button', { type: 'button', class: 'boton', onclick: () => selector.click() }, 'Importar respaldo'),
        selector,
        el('button', { type: 'button', class: 'boton boton-peligro', onclick: () => borrar(recargar) }, 'Borrar todos los datos'))));
}
