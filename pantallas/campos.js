// Campos de formulario compartidos por la captura, el editor y el primer uso.
// Se apoyan en la validación nativa del navegador (`required`, `pattern`).
import { ATRIBUTOS, DIFICULTADES, exigePlan } from '../reglas/misiones.js';
import { el, icono } from './ui.js';

export const NOMBRE_ATRIBUTO = {
  negocio: 'Negocio', cuerpo: 'Cuerpo', mente: 'Mente', creacion: 'Creación', vinculos: 'Vínculos', calma: 'Calma',
};
export const NOMBRE_DIFICULTAD = { facil: 'Fácil', media: 'Media', dura: 'Dura' };

const TRAZOS = {
  negocio: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  cuerpo: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12',
  mente: 'M12 6c-2-1.5-5-2-8-1.5V18c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6 0-8 1.5zM12 6v13.5',
  creacion: 'M4 20l1-4L16 5l3 3L8 19zM13.5 7.5l3 3',
  vinculos: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6M18 14.5c2 .8 3.5 2.8 3.5 5.5',
  calma: 'M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z',
};
export const iconoAtributo = (atributo) => icono(TRAZOS[atributo]);

let contador = 0;
const idNuevo = (prefijo) => `${prefijo}-${++contador}`;

// Para campos de hora, fecha y número, que no aceptan las restricciones de texto.
const SIN_TEXTO = { maxlength: null, pattern: null, title: null };

// Campo con su etiqueta. `obligatorio` también rechaza los espacios sueltos.
export function campoTexto(etiqueta, { valor, ayuda, obligatorio = false, ...atributos } = {}) {
  const id = idNuevo('campo');
  const entrada = el('input', {
    id,
    value: valor ?? '',
    maxlength: '120',
    autocomplete: 'off',
    enterkeyhint: 'next',
    required: obligatorio,
    pattern: '.*\\S.*',
    title: 'Escribe algo',
    'aria-describedby': ayuda ? `${id}-ayuda` : null,
    ...(atributos.type ? SIN_TEXTO : {}),
    ...atributos,
  });
  const nodo = el('div', { class: 'campo' },
    el('label', { for: id }, etiqueta),
    entrada,
    ayuda && el('p', { id: `${id}-ayuda`, class: 'ayuda' }, ayuda));
  return { nodo, entrada, leer: () => entrada.value.trim() };
}

// Grupo de opciones excluyentes. Cada opción es [valor, texto, icono].
export function grupoOpciones(leyenda, opciones, { valor, clase, obligatorio = false }) {
  const nombre = idNuevo('grupo');
  const soloIconos = clase === 'solo-iconos';
  const titulo = el('legend', {}, leyenda);
  const nodo = el('fieldset', { class: `opciones ${clase}` },
    titulo,
    el('div', { class: 'opciones-fila' }, ...opciones.map(([v, texto, dibujo]) =>
      el('label', { class: 'opcion' },
        el('input', {
          type: 'radio',
          name: nombre,
          value: v,
          checked: v === valor,
          required: obligatorio,
          'aria-label': soloIconos ? texto : null,
        }),
        dibujo,
        !soloIconos && el('span', {}, texto)))));
  const leer = () => nodo.querySelector('input:checked')?.value ?? null;
  return { nodo, titulo, leer, primera: nodo.querySelector('input') };
}

// Un toque para corregir. El nombre del elegido se lee en la leyenda.
export function elegirAtributo(valor) {
  const grupo = grupoOpciones('', ATRIBUTOS.map((a) => [a, NOMBRE_ATRIBUTO[a], iconoAtributo(a)]),
    { valor, clase: 'solo-iconos', obligatorio: true });
  const nombrar = () => {
    grupo.titulo.textContent = `Atributo: ${NOMBRE_ATRIBUTO[grupo.leer()] ?? 'elige uno'}`;
  };
  grupo.nodo.addEventListener('change', nombrar);
  nombrar();
  return grupo;
}

export function elegirFoco(valores = []) {
  const nodo = el('fieldset', { class: 'opciones foco' },
    el('legend', {}, 'Atributos de foco (2 o 3)'),
    el('div', { class: 'opciones-fila' }, ...ATRIBUTOS.map((a) =>
      el('label', { class: 'opcion' },
        el('input', { type: 'checkbox', value: a, checked: valores.includes(a) }),
        iconoAtributo(a),
        el('span', {}, NOMBRE_ATRIBUTO[a])))));
  const casillas = [...nodo.querySelectorAll('input')];
  const leer = () => casillas.filter((c) => c.checked).map((c) => c.value);
  const valido = () => leer().length === 2 || leer().length === 3;
  const revisar = () => casillas[0].setCustomValidity(valido() ? '' : 'Elige 2 o 3 atributos.');
  nodo.addEventListener('change', revisar);
  revisar();
  return { nodo, leer, valido };
}

// El plan «Cuando ___, entonces ___» se elige con un toque. La acción siempre es entrar.
export const ENTRAR_A_LA_MAZMORRA = 'entro a la mazmorra';
export const MOMENTOS = [
  ['termine de desayunar', 'Después de desayunar'],
  ['termine de almorzar', 'Después de almorzar'],
  ['me siente a trabajar', 'Al sentarme a trabajar'],
  ['llegue a casa', 'Al llegar a casa'],
];
const OTRO = 'otro';

export function camposPlan(disparador) {
  const conocido = MOMENTOS.some(([cuando]) => cuando === disparador?.cuando);
  const momentos = grupoOpciones('¿Cuándo entras?', [...MOMENTOS, [OTRO, 'Otro momento']], {
    valor: conocido ? disparador.cuando : disparador?.cuando && OTRO, clase: 'columna', obligatorio: true,
  });
  const otro = campoTexto('Cuando…', { valor: conocido ? '' : disparador?.cuando, obligatorio: true });
  const ajustar = () => {
    const visible = momentos.leer() === OTRO;
    otro.nodo.hidden = !visible;
    otro.entrada.disabled = !visible;
  };
  momentos.nodo.addEventListener('change', () => {
    ajustar();
    if (momentos.leer() === OTRO) otro.entrada.focus();
  });
  ajustar();
  return {
    nodo: el('fieldset', { class: 'plan' }, momentos.nodo, otro.nodo),
    leer: () => ({
      cuando: momentos.leer() === OTRO ? otro.leer() : momentos.leer(),
      entonces: disparador?.entonces || ENTRAR_A_LA_MAZMORRA,
    }),
  };
}

// Los campos de una misión. El plan aparece, obligatorio, solo si es dura.
// Lo que no hace falta para empezar queda plegado en «Más opciones».
export function camposMision(mision, { conExtras = false } = {}) {
  const titulo = campoTexto('Misión', { valor: mision.titulo, obligatorio: true });
  const atributo = elegirAtributo(mision.atributo);
  const dificultad = grupoOpciones('Dificultad', DIFICULTADES.map((d) => [d, NOMBRE_DIFICULTAD[d]]),
    { valor: mision.dificultad, clase: 'segmentos', obligatorio: true });
  const plan = camposPlan(mision.disparador);
  const paso = campoTexto('Primer paso, de 5 minutos o menos', { valor: mision.primer_paso });
  const hora = campoTexto('Hora del plan', { valor: mision.disparador?.hora, type: 'time' });
  const vence = campoTexto('Fecha límite', { valor: mision.vence, type: 'date' });

  // Un fieldset desactivado no se valida ni se puede enfocar.
  const ajustar = () => {
    const visible = exigePlan(dificultad.leer());
    plan.nodo.hidden = !visible;
    plan.nodo.disabled = !visible;
    hora.nodo.hidden = !visible;
  };
  dificultad.nodo.addEventListener('change', ajustar);
  ajustar();

  return {
    nodo: el('div', { class: 'grupo' },
      titulo.nodo, atributo.nodo, dificultad.nodo, plan.nodo,
      conExtras && el('details', { class: 'extras' },
        el('summary', {}, 'Más opciones'),
        el('div', { class: 'grupo' }, paso.nodo, vence.nodo, hora.nodo))),
    leer: () => ({
      titulo: titulo.leer(),
      atributo: atributo.leer(),
      dificultad: dificultad.leer(),
      disparador: exigePlan(dificultad.leer()) ? { ...plan.leer(), hora: hora.leer() } : null,
      ...(conExtras ? { primer_paso: paso.leer(), vence: vence.leer() || null } : {}),
    }),
  };
}
