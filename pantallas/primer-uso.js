// Primer uso: tres preguntas, una por pantalla, y a jugar.
// Todo lo demás tiene un valor por defecto o se pregunta cuando haga falta.
import { guardar } from '../datos/db.js';
import { nuevoJefe } from '../datos/jefes.js';
import { nuevaMision } from '../datos/misiones.js';
import { cambiarPerfil, leerPerfil } from '../datos/perfil.js';
import { adivinarAtributo, GOLPES_POR_DEFECTO } from '../ia/sin-ia.js';
import { xpDeBienvenida, xpFija } from '../reglas/xp.js';
import { ENTRAR_A_LA_MAZMORRA, MOMENTOS } from './campos.js';
import { sello } from './sello.js';
import { avisar, el } from './ui.js';
import { encendido } from '../reglas/config.js';

export const titulo = 'Primer uso';

const enMayuscula = (t) => t && t[0].toUpperCase() + t.slice(1);
const igual = (a, b) => a.toLowerCase() === b.toLowerCase();

// El sello tal como nacerá: con todos sus golpes por dar.
const vistaPrevia = (texto) => sello(texto, GOLPES_POR_DEFECTO.map(() => ({ hp: 1 })));

// Todo se guarda en una sola transacción: no puede quedar a medias ni pagar dos veces.
async function terminar({ evitada, facil, cuando }, hoy) {
  const perfil = await leerPerfil();
  const primera = nuevaMision({ titulo: facil, atributo: adivinarAtributo(facil), dificultad: 'facil' }, hoy);
  await guardar({
    perfil: [{ ...perfil, iniciado_en: hoy, borrador_inicio: null }],
    misiones: [primera],
    jefes: [nuevoJefe({
      titulo: evitada,
      atributo: adivinarAtributo(evitada),
      golpes: GOLPES_POR_DEFECTO.map((titulo) => ({ titulo })),
      disparador: { cuando, entonces: ENTRAR_A_LA_MAZMORRA, hora: '' },
    }, hoy)],
    eventos_xp: [{ id: 'bienvenida', fecha: hoy, tipo: 'bienvenida', ...xpFija(xpDeBienvenida()) }],
  });
  return primera.id;
}

export async function mostrar({ hoy }) {
  const perfil = await leerPerfil();
  let { evitada = '', facil = '' } = perfil.borrador_inicio ?? {};
  evitada ||= '';
  facil ||= '';
  const raiz = el('div', { class: 'primer-uso' });

  const recordar = () => cambiarPerfil({ borrador_inicio: { evitada, facil } })
    .catch(() => avisar('No se pudo guardar. Revisa el espacio libre del teléfono.'));

  function poner(...contenido) {
    raiz.replaceChildren(...contenido.filter(Boolean));
    scrollTo(0, 0);
    (raiz.querySelector('[data-enfoque]') ?? raiz.querySelector('h1'))?.focus();
  }

  const volver = (paso) => el('button', { type: 'button', class: 'enlace', onclick: paso }, 'Atrás');

  // Una pregunta con un solo campo de texto.
  function pregunta({ texto, ayuda, valor, boton, revisar, alEscribir, alSeguir, dibujo, pie }) {
    const campo = el('input', {
      id: 'respuesta', value: valor, required: true, pattern: '.*\\S.*', title: 'Escribe algo', maxlength: '120',
      autocomplete: 'off', enterkeyhint: 'go', 'data-enfoque': true, 'aria-describedby': 'respuesta-ayuda',
      oninput: () => {
        campo.setCustomValidity('');
        alEscribir?.(campo.value);
      },
    });
    poner(el('form', {
      class: 'pregunta',
      onsubmit: (e) => {
        e.preventDefault();
        const respuesta = enMayuscula(campo.value.trim());
        const error = revisar?.(respuesta);
        if (error) {
          campo.setCustomValidity(error);
          campo.reportValidity();
        } else {
          alSeguir(respuesta);
        }
      },
    },
    dibujo,
    el('h1', {}, el('label', { for: 'respuesta' }, texto)),
    el('div', { class: 'campo campo-grande' }, campo, el('p', { id: 'respuesta-ayuda', class: 'ayuda' }, ayuda)),
    el('button', { class: 'boton boton-luz' }, boton),
    pie));
  }

  function queEvitas() {
    const marco = el('div', { class: 'sello-grande' }, vistaPrevia(evitada));
    pregunta({
      texto: '¿Qué llevas tiempo evitando?',
      ayuda: 'Será tu primera tarea grande. Su sello nace de lo que escribas.',
      valor: evitada,
      boton: 'Darle la cara',
      dibujo: marco,
      alEscribir: (valor) => marco.replaceChildren(vistaPrevia(valor)),
      alSeguir: (respuesta) => { evitada = respuesta; recordar(); algoFacil(); },
      pie: el('a', { href: '#ajustes', class: 'enlace' }, 'Ya tengo un respaldo'),
    });
  }

  function algoFacil() {
    pregunta({
      texto: '¿Y algo fácil que puedas hacer hoy?',
      ayuda: 'Por aquí vas a empezar. Cuanto más pequeño, mejor.',
      valor: facil,
      boton: 'Seguir',
      revisar: (respuesta) => igual(respuesta, evitada) && 'Esa es la que evitas. Escribe otra más pequeña.',
      alSeguir: (respuesta) => { facil = respuesta; recordar(); cuandoEmpiezas(); },
      pie: volver(queEvitas),
    });
  }

  function cuandoEmpiezas() {
    const opciones = [['abra la app', 'Apenas abra la app'], ...MOMENTOS];
    const botones = opciones.map(([cuando, texto]) => el('button', {
      type: 'button',
      class: 'momento',
      onclick: async () => {
        for (const b of botones) b.disabled = true;
        try {
          // Directo a la primera mazmorra, con lo más fácil.
          const id = await terminar({ evitada, facil, cuando }, hoy);
          if (encendido('xp')) avisar(`Recibiste ${xpDeBienvenida()} XP de bienvenida.`);
          location.hash = `#mazmorra/${id}`;
        } catch {
          for (const b of botones) b.disabled = false;
          avisar('No se pudo guardar. Inténtalo de nuevo.');
        }
      },
    }, texto));
    poner(el('div', { class: 'pregunta' },
      el('div', { class: 'sello-grande' }, vistaPrevia(evitada)),
      el('h1', { tabindex: '-1' }, '¿Cuándo das el primer paso?'),
      el('p', { class: 'suave' }, evitada),
      el('div', { class: 'momentos' }, ...botones),
      volver(algoFacil)));
  }

  if (evitada && facil) cuandoEmpiezas();
  else if (evitada) algoFacil();
  else queEvitas();
  return raiz;
}
