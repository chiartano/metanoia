// Crear, dividir y editar un jefe. Los golpes llegan con una plantilla: aceptarla es un toque.
import { leer } from '../datos/db.js';
import { cambiarJefe, crearJefe, PartidaEnCurso } from '../datos/jefes.js';
import { adivinarAtributo, GOLPES_POR_DEFECTO } from '../ia/sin-ia.js';
import { CONFIG } from '../reglas/config.js';
import { DIFICULTADES, estaVivo } from '../reglas/misiones.js';
import { camposPlan, campoTexto, elegirAtributo, grupoOpciones, NOMBRE_DIFICULTAD } from './campos.js';
import { enDecimal } from './formato.js';
import { sello } from './sello.js';
import { avisar, el } from './ui.js';

const TAMANOS = [['corto', 'Corto'], ['normal', 'Normal'], ['largo', 'Largo']];

// La lista de golpes. Con alguno ya dado, solo se pueden corregir los nombres.
// `alCambiar` avisa cuando cambia el dibujo del sello: cuántos golpes hay o su tamaño.
function camposGolpes(iniciales, alCambiar) {
  const { golpes_minimo: minimo, golpes_maximo: maximo, tamanos: peso } = CONFIG.jefes;
  const empezado = iniciales.some((g) => g.hecho_en);
  const lista = el('ol', { class: 'lista campos-golpes' });
  const tamanos = el('div', { class: 'grupo' });
  const agregar = el('button', {
    type: 'button',
    class: 'boton',
    onclick: () => {
      golpes.push(nuevo());
      pintar();
      golpes.at(-1).campo.entrada.focus();
    },
  }, 'Agregar otro golpe');
  let golpes = iniciales.map(nuevo);

  function nuevo({ id, titulo = '', tamano = 'normal', hecho_en } = {}) {
    const golpe = {
      id,
      hecho_en,
      campo: campoTexto('', { valor: titulo, obligatorio: true }),
      tamano: grupoOpciones('', TAMANOS, { valor: tamano, clase: 'segmentos', obligatorio: true }),
      quitar: el('button', {
        type: 'button',
        class: 'quitar',
        onclick: () => {
          golpes = golpes.filter((g) => g !== golpe);
          pintar();
          lista.querySelector('input').focus();
        },
      }, 'Quitar'),
    };
    golpe.campo.entrada.addEventListener('input', rotular);
    golpe.tamano.nodo.addEventListener('change', alCambiar);
    return golpe;
  }

  function rotular() {
    golpes.forEach((g, i) => {
      g.campo.nodo.querySelector('label').textContent = `Golpe ${i + 1}${g.hecho_en ? ', ya dado' : ''}`;
      g.quitar.setAttribute('aria-label', `Quitar el golpe ${i + 1}`);
      g.tamano.titulo.textContent = g.campo.leer() || `Golpe ${i + 1}`;
    });
  }

  function pintar() {
    lista.replaceChildren(...golpes.map((g) =>
      el('li', {}, g.campo.nodo, !empezado && golpes.length > minimo && g.quitar)));
    tamanos.replaceChildren(...golpes.map((g) => g.tamano.nodo));
    agregar.hidden = empezado || golpes.length >= maximo;
    rotular();
    alCambiar();
  }

  const leerGolpes = () => golpes.map((g) => ({ id: g.id, titulo: g.campo.leer(), tamano: g.tamano.leer() }));
  return {
    pintar,
    leer: leerGolpes,
    nodo: el('fieldset', { class: 'grupo' },
      el('legend', {}, empezado ? 'Golpes' : `Golpes, de ${minimo} a ${maximo}. El primero, el más pequeño.`),
      lista,
      agregar),
    tamanos: !empezado && el('details', {},
      el('summary', {}, 'Tamaño de los golpes'),
      el('p', { class: 'ayuda' }, 'Un golpe largo quita más vida. Todos pagan lo mismo.'),
      tamanos),
    paraSello: () => (empezado ? iniciales : leerGolpes().map((g) => ({ hp: peso[g.tamano] }))),
  };
}

function formulario({ encabezado, jefe, hoy, boton, guardar, volver }) {
  const marco = el('div', { class: 'sello-grande' });
  const titulo = campoTexto('¿Qué vas a enfrentar?', { valor: jefe.titulo, obligatorio: true });
  const golpes = camposGolpes(jefe.golpes, dibujar);
  const plan = camposPlan(jefe.disparador);
  const fecha = campoTexto('Fecha límite (opcional)', {
    valor: jefe.vence,
    type: 'date',
    min: jefe.vence && jefe.vence < hoy ? jefe.vence : hoy,
    ayuda: `A ${CONFIG.jefes.dias_enfurecido} días o menos se enfurece, y sus golpes pagan ×${enDecimal(CONFIG.multiplicadores.enfurecido)}.`,
  });
  const atributo = elegirAtributo(jefe.atributo ?? adivinarAtributo(jefe.titulo ?? ''));
  const dificultad = grupoOpciones('Dificultad', DIFICULTADES.map((d) => [d, NOMBRE_DIFICULTAD[d]]),
    { valor: jefe.dificultad, clase: 'segmentos', obligatorio: true });

  function dibujar() {
    marco.replaceChildren(sello(titulo.leer(), golpes.paraSello()));
  }

  // El atributo se adivina mientras se escribe, hasta que el usuario elija uno.
  let elegido = Boolean(jefe.atributo);
  atributo.nodo.addEventListener('input', () => { elegido = true; });
  titulo.entrada.addEventListener('input', () => {
    dibujar();
    if (elegido) return;
    atributo.nodo.querySelector(`[value="${adivinarAtributo(titulo.leer())}"]`).checked = true;
    atributo.nodo.dispatchEvent(new Event('change')); // Solo actualiza el nombre en la leyenda.
  });
  golpes.pintar();

  const enviar = el('button', { class: 'boton boton-luz boton-grande' }, boton);
  return el('form', {
    class: 'forma-jefe',
    onsubmit: async (e) => {
      e.preventDefault();
      enviar.disabled = true;
      try {
        const id = await guardar({
          titulo: titulo.leer(),
          atributo: atributo.leer(),
          dificultad: dificultad.leer(),
          golpes: golpes.leer(),
          disparador: { ...plan.leer(), hora: jefe.disparador?.hora ?? '' },
          vence: fecha.leer() || null,
        });
        location.replace(`#jefe/${id}`);
      } catch (error) {
        enviar.disabled = false;
        avisar(error instanceof PartidaEnCurso ? error.message : 'No se pudo guardar. Inténtalo de nuevo.');
      }
    },
  },
  el('h1', { tabindex: '-1' }, encabezado),
  marco,
  titulo.nodo,
  golpes.nodo,
  plan.nodo,
  fecha.nodo,
  el('div', {},
    golpes.tamanos,
    el('details', {},
      el('summary', {}, 'Atributo y dificultad'),
      el('div', { class: 'grupo' }, atributo.nodo, dificultad.nodo))),
  el('div', { class: 'acciones' }, enviar, el('a', { class: 'enlace', href: volver }, 'Cancelar')));
}

const irA = (destino) => {
  location.replace(destino);
  return el('div');
};

// `id` es el de la misión que se convierte, si la hay.
export const nuevo = {
  titulo: 'Nuevo jefe',
  seccion: 'jefes',
  mostrar: async ({ id, hoy }) => {
    const mision = id ? await leer('misiones', id) : null;
    if (id && mision?.estado !== 'pendiente') return irA('#jefes');
    return formulario({
      encabezado: mision ? 'Convertir en jefe' : 'Nuevo jefe',
      jefe: {
        titulo: mision?.titulo,
        atributo: mision?.atributo,
        dificultad: mision?.dificultad ?? 'dura',
        disparador: mision?.disparador,
        vence: mision?.vence,
        golpes: GOLPES_POR_DEFECTO.map((texto) => ({ titulo: texto })),
      },
      hoy,
      boton: 'Crear jefe',
      guardar: (datos) => crearJefe(datos, mision?.id),
      volver: mision ? '#hoy' : '#jefes',
    });
  },
};

export const editar = {
  titulo: 'Editar jefe',
  seccion: 'jefes',
  mostrar: async ({ id = '', hoy }) => {
    const jefe = await leer('jefes', id);
    if (!jefe || !estaVivo(jefe)) return irA('#jefes');
    return formulario({
      encabezado: 'Editar jefe',
      jefe,
      hoy,
      boton: 'Guardar',
      guardar: async (datos) => {
        await cambiarJefe(jefe.id, datos);
        avisar('Jefe guardado.');
        return jefe.id;
      },
      volver: `#jefe/${jefe.id}`,
    });
  },
};
