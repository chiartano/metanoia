// Primer uso: cinco pasos, tres minutos. Cada paso guarda lo escrito.
import { guardar } from '../datos/db.js';
import { nuevaMision, nuevoJefe } from '../datos/misiones.js';
import { cambiarPerfil, leerPerfil } from '../datos/perfil.js';
import { adivinarAtributo } from '../ia/sin-ia.js';
import { xpDeBienvenida, xpFija } from '../reglas/xp.js';
import { camposPlan, campoTexto, elegirFoco, grupoOpciones } from './campos.js';
import { avisar, el } from './ui.js';

export const titulo = 'Primer uso';

const COSAS_MINIMO = 3;
const COSAS_MAXIMO = 5;
const TENTACIONES_MAXIMO = 3;

const enMayuscula = (t) => t && t[0].toUpperCase() + t.slice(1);

// Cada paso recibe lo ya escrito y devuelve sus campos y cómo leerlos.
const PASOS = [
  function quienEres(e) {
    const nombre = campoTexto('¿Cómo te llamas?', {
      valor: e.nombre, obligatorio: true, maxlength: '30', autocomplete: 'given-name',
    });
    const foco = elegirFoco(e.foco);
    return {
      titulo: 'Empieza lo que evitas',
      texto: 'Tres minutos para preparar tu primera partida.',
      campos: [nombre.nodo, foco.nodo],
      leer: () => ({ nombre: nombre.leer(), foco: foco.leer() }),
      pie: el('a', { href: '#ajustes', class: 'enlace' }, 'Ya tengo un respaldo'),
    };
  },

  function pendientes(e) {
    const cosas = Array.from({ length: COSAS_MAXIMO }, (_, i) => campoTexto(
      `Pendiente ${i + 1}${i < COSAS_MINIMO ? '' : ' (opcional)'}`,
      { valor: e.cosas?.[i], obligatorio: i < COSAS_MINIMO },
    ));
    const leer = () => cosas.map((c) => enMayuscula(c.leer())).filter(Boolean);
    const revisar = () => {
      const repetida = new Set(leer()).size < leer().length;
      cosas[0].entrada.setCustomValidity(repetida ? 'Hay dos pendientes iguales. Cambia uno.' : '');
    };
    for (const cosa of cosas) cosa.entrada.addEventListener('input', revisar);
    return {
      titulo: 'Saca lo que tienes en la cabeza',
      texto: 'De 3 a 5 cosas que tengas pendientes, grandes o pequeñas.',
      campos: cosas.map((c) => c.nodo),
      leer: () => ({ cosas: leer() }),
    };
  },

  function cualEvitas(e) {
    const opciones = e.cosas.map((c) => [c, c]);
    const evitada = grupoOpciones('¿Cuál evitas más?', opciones,
      { valor: e.evitada, clase: 'columna', obligatorio: true });
    const facil = grupoOpciones('¿Y cuál es la más fácil?', opciones,
      { valor: e.facil, clase: 'columna', obligatorio: true });
    const revisar = () => facil.primera.setCustomValidity(
      facil.leer() && facil.leer() === evitada.leer() ? 'Elige una distinta de la que más evitas.' : '');
    for (const grupo of [evitada, facil]) grupo.nodo.addEventListener('change', revisar);
    revisar();
    return {
      titulo: 'Elige a tu primer jefe',
      texto: 'La que más evitas será tu primer jefe. Vas a empezar por la más fácil.',
      campos: [evitada.nodo, facil.nodo],
      leer: () => ({ evitada: evitada.leer(), facil: facil.leer() }),
    };
  },

  function golpes(e) {
    const partes = ['Primer golpe', 'Segundo golpe', 'Tercer golpe'].map((nombre, i) =>
      campoTexto(nombre, { valor: e.golpes?.[i], obligatorio: true }));
    const plan = camposPlan(e.disparador);
    return {
      titulo: e.evitada,
      texto: 'Divide a tu jefe en 3 golpes, en orden. Que el primero sea pequeño.',
      campos: [...partes.map((p) => p.nodo), plan.nodo],
      leer: () => ({ golpes: partes.map((p) => enMayuscula(p.leer())), disparador: plan.leer() }),
    };
  },

  function premios(e) {
    const hora = campoTexto('¿A qué hora quieres abrir tu cofre?',
      { valor: e.hora_cofre, type: 'time', obligatorio: true });
    const filas = Array.from({ length: TENTACIONES_MAXIMO }, (_, i) => {
      const previa = e.tentaciones?.[i];
      return {
        nombre: campoTexto(`Tentación ${i + 1}${i === 0 ? '' : ' (opcional)'}`,
          { valor: previa?.nombre, obligatorio: i === 0, placeholder: i === 0 ? '1 hora de Dota' : null }),
        precio: campoTexto('Tickets', {
          valor: String(previa?.precio_tickets ?? 1),
          type: 'number', inputmode: 'numeric', min: '1', max: '99', step: '1', obligatorio: true,
        }),
      };
    });
    return {
      titulo: 'Tus premios',
      texto: 'Escribe de 1 a 3 gustos. Los pagarás con tickets, que se ganan al empezar lo que evitas. '
        + 'Sugerencia: 1 ticket por 1 hora de Dota.',
      campos: [hora.nodo, ...filas.map((f) => el('div', { class: 'tentacion' }, f.nombre.nodo, f.precio.nodo))],
      leer: () => ({
        hora_cofre: hora.leer(),
        tentaciones: filas
          .map((f) => ({ nombre: enMayuscula(f.nombre.leer()), precio_tickets: Number(f.precio.leer()) }))
          .filter((t) => t.nombre),
      }),
      boton: 'Empezar a jugar',
    };
  },
];

// Todo se guarda en una sola transacción: no puede quedar a medias ni pagar dos veces.
async function terminar(e, hoy) {
  const atributoDe = (texto) => adivinarAtributo(texto, e.foco[0]);
  const perfil = await leerPerfil();
  await guardar({
    perfil: [{
      ...perfil,
      nombre: e.nombre,
      atributos_foco: e.foco,
      hora_cofre: e.hora_cofre,
      iniciado_en: hoy,
      borrador_inicio: null,
    }],
    misiones: e.cosas.filter((c) => c !== e.evitada).map((c) => nuevaMision({
      titulo: c, atributo: atributoDe(c), dificultad: c === e.facil ? 'facil' : 'media',
    }, hoy)),
    jefes: [nuevoJefe({
      titulo: e.evitada, atributo: atributoDe(e.evitada), golpes: e.golpes, disparador: e.disparador,
    }, hoy)],
    tentaciones: e.tentaciones.map((t) => ({ id: crypto.randomUUID(), ...t })),
    eventos_xp: [{ id: 'bienvenida', fecha: hoy, tipo: 'bienvenida', ...xpFija(xpDeBienvenida()) }],
  });
}

export async function mostrar({ hoy, recargar }) {
  const perfil = await leerPerfil();
  let estado = perfil.borrador_inicio
    ?? { paso: 0, nombre: perfil.nombre, foco: perfil.atributos_foco, hora_cofre: perfil.hora_cofre };
  const raiz = el('div', {});

  function pintar() {
    const paso = PASOS[estado.paso](estado);
    const seguir = el('button', { class: 'boton boton-oro' }, paso.boton ?? 'Seguir');

    const ir = async (numero) => {
      const nuevo = { ...estado, paso: numero };
      await cambiarPerfil({ borrador_inicio: nuevo });
      estado = nuevo;
      pintar();
      scrollTo(0, 0);
      raiz.querySelector('h1').focus();
    };

    async function enviar(evento) {
      evento.preventDefault();
      seguir.disabled = true;
      estado = { ...estado, ...paso.leer() };
      // Si volvió atrás y cambió los pendientes, la elección anterior ya no vale.
      for (const clave of ['evitada', 'facil']) {
        if (estado[clave] && !estado.cosas.includes(estado[clave])) estado[clave] = null;
      }
      try {
        if (estado.paso + 1 < PASOS.length) {
          await ir(estado.paso + 1);
          return;
        }
        await terminar(estado, hoy);
        avisar(`Recibiste ${xpDeBienvenida()} XP de bienvenida.`);
        if (location.hash === '#hoy') recargar();
        else location.hash = '#hoy';
      } catch {
        seguir.disabled = false;
        avisar('No se pudo guardar. Inténtalo de nuevo.');
      }
    }

    raiz.replaceChildren(el('form', { class: 'grupo', onsubmit: enviar },
      el('progress', {
        max: String(PASOS.length),
        value: String(estado.paso + 1),
        'aria-label': `Paso ${estado.paso + 1} de ${PASOS.length}`,
      }),
      el('h1', { tabindex: '-1' }, paso.titulo),
      el('p', { class: 'suave' }, paso.texto),
      ...paso.campos,
      el('div', { class: 'botones' },
        estado.paso > 0 && el('button', { type: 'button', class: 'boton', onclick: () => ir(estado.paso - 1) }, 'Atrás'),
        seguir),
      paso.pie));
  }

  pintar();
  return raiz;
}
