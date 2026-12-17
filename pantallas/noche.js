// El cierre de la noche: tres preguntas, una por pantalla. Qué hiciste, qué quedó y qué va
// primero mañana. Lo de mañana se escribe como un paso de 5 minutos y es lo que trae el
// aviso de la mañana. Todo se marca con toques: cerrar el día toma menos de un minuto.
import { cerrarDia, leerCierre, programarAvisos } from '../datos/cierre.js';
import { todos } from '../datos/db.js';
import { guardarMisiones } from '../datos/misiones.js';
import { opcionesParaEntrar, rescatarHoy } from '../datos/partida.js';
import { leerPerfil } from '../datos/perfil.js';
import { leerPersonaje } from '../datos/personaje.js';
import { PASOS, primeroSinCierre, revisarPaso, textoDelPrimero } from '../reglas/cierre.js';
import { PLANTILLAS } from '../reglas/plantillas.js';
import { diaGanado } from '../reglas/racha.js';
import { EN_LA_OBRA } from '../reglas/rescate.js';
import { campoTexto } from './campos.js';
import { dice, figura } from './figura.js';
import { horaCorta } from './formato.js';
import { avisar, cambiarMundo, el, vibrar } from './ui.js';

export const titulo = 'Cierre';

const noSeGuardo = () => avisar('No se pudo guardar. Inténtalo de nuevo.');
const RESULTADO = { hecho: 'hecha', avance: 'avanzaste' };

// El orden de mañana: primero el negocio que más lleva esperando, después lo demás.
function enOrden(opciones) {
  const primero = primeroSinCierre(opciones)?.opcion;
  return [primero, ...opciones.filter((o) => o !== primero)
    .toSorted((a, b) => (b.atributo === 'negocio') - (a.atributo === 'negocio') || (b.diasPendiente ?? 0) - (a.diasPendiente ?? 0))]
    .filter(Boolean);
}

export async function mostrar({ hoy }) {
  const raiz = el('div', { class: 'noche' });
  const [opciones, sesiones, dias, perfil, vista, yaCerrado] = await Promise.all([
    opcionesParaEntrar(hoy), todos('sesiones'), todos('dias'), leerPerfil(), leerPersonaje(), leerCierre(hoy),
  ]);
  const retrato = await figura(vista, 'contento', { busto: true });
  const horaManana = horaCorta(perfil.avisos.manana);
  let ganado = diaGanado(dias, hoy);
  const hechas = new Set();
  const quedaron = [];
  let pendientes = opciones;

  const poner = (...contenido) => {
    raiz.replaceChildren(...contenido.filter(Boolean));
    cambiarMundo(raiz, 'noche');
    scrollTo(0, 0);
    raiz.querySelector('h1')?.focus();
  };
  const paso = (n) => el('p', { class: 'ayuda noche-paso' }, `${n} de 3`);
  const siguiente = (texto, alTocar) => el('button', { type: 'button', class: 'boton boton-luz boton-grande', onclick: alTocar }, texto);
  const atras = (alTocar) => el('button', { type: 'button', class: 'enlace', onclick: alTocar }, 'Atrás');

  if (yaCerrado) cerrado(yaCerrado);
  else queHiciste();
  return raiz;

  // ---- 1. Qué hiciste ----

  function queHiciste() {
    const delTaller = sesiones.filter((s) => s.fecha === hoy && s.fin && RESULTADO[s.resultado]);
    const obra = !ganado && el('button', {
      type: 'button',
      class: 'chip',
      onclick: async (e) => {
        const boton = e.currentTarget;
        boton.disabled = true;
        try {
          await rescatarHoy(EN_LA_OBRA);
          ganado = true;
          vibrar(60);
          boton.replaceWith(el('p', { class: 'suave' }, 'Anotado: lo hiciste en la obra. Día ganado.'));
        } catch {
          boton.disabled = false;
          noSeGuardo();
        }
      },
    }, 'Lo hice en la obra');
    poner(
      paso(1),
      dice(retrato, 'Cerremos. ¿Qué hiciste hoy?'),
      delTaller.length > 0 && el('ul', { class: 'noche-hecho' },
        ...delTaller.map((s) => el('li', {}, `${s.tarea.titulo}: ${RESULTADO[s.resultado]}, ${s.minutos} min.`))),
      pendientes.length > 0 && el('p', { class: 'suave' }, 'Toca lo que terminaste:'),
      pendientes.length > 0 && el('div', { class: 'chips' }, ...pendientes.map((o) => {
        const chip = el('button', {
          type: 'button',
          class: 'chip',
          'aria-pressed': String(hechas.has(o.id)),
          onclick: () => {
            if (hechas.has(o.id)) hechas.delete(o.id); else hechas.add(o.id);
            chip.setAttribute('aria-pressed', String(hechas.has(o.id)));
          },
        }, o.titulo);
        return chip;
      })),
      obra,
      siguiente('Siguiente', queQuedo),
      el('a', { class: 'enlace', href: '#hoy' }, 'Ahora no'));
  }

  // ---- 2. Qué quedó ----

  function queQuedo() {
    const quedan = () => pendientes.filter((o) => !hechas.has(o.id));
    const lista = el('ul', { class: 'noche-quedan' });
    const pintar = () => lista.replaceChildren(...quedan().map((o) => el('li', {}, o.titulo)));
    pintar();
    const campo = campoTexto('¿Algo más que quedó pendiente?', { enterkeyhint: 'done', placeholder: 'Ej.: Llamar a Ruiz' });
    const anotar = async () => {
      const texto = campo.leer().replace(/:$/, '');
      if (!texto) return;
      try {
        const [nueva] = await guardarMisiones([{ titulo: texto, atributo: 'negocio', dificultad: 'facil' }], hoy);
        const [opcion] = (await opcionesParaEntrar(hoy)).filter((o) => o.id === nueva.id);
        pendientes = [...pendientes, opcion ?? { ...nueva, diasPendiente: 0, esGolpe: false }];
        quedaron.push(nueva.id);
        campo.entrada.value = '';
        pintar();
      } catch {
        noSeGuardo();
      }
    };
    const [clientes] = PLANTILLAS;
    poner(
      paso(2),
      el('h1', { tabindex: '-1' }, '¿Qué quedó?'),
      quedan().length > 0 ? lista : el('p', { class: 'suave' }, 'No queda nada anotado.'),
      el('form', { class: 'noche-anotar', onsubmit: (e) => { e.preventDefault(); anotar(); } },
        campo.nodo,
        el('div', { class: 'chips' }, ...clientes.lista.slice(1, 6).map((p) => el('button', {
          type: 'button',
          class: 'chip',
          onclick: () => {
            campo.entrada.value = p.titulo.endsWith(':') ? `${p.titulo.slice(0, -1)} ` : p.titulo;
            campo.entrada.focus();
          },
        }, p.titulo.replace(/:$/, '…')))),
        el('button', { type: 'submit', class: 'boton' }, 'Anotar')),
      siguiente('Siguiente', primeroManana),
      atras(queHiciste));
  }

  // ---- 3. Qué va primero mañana ----

  function primeroManana() {
    const orden = enOrden(pendientes.filter((o) => !hechas.has(o.id)));
    if (orden.length === 0) {
      poner(paso(3), el('h1', { tabindex: '-1' }, '¿Qué va primero mañana?'),
        el('p', { class: 'suave' }, 'No queda nada pendiente. Anota algo en el paso anterior.'),
        atras(queQuedo));
      return;
    }
    let elegida = orden[0];
    const campo = campoTexto('El primer paso, de 5 minutos', {
      obligatorio: true, enterkeyhint: 'done', maxlength: '140',
      ayuda: 'Un verbo y algo que se pueda tocar. Por ejemplo: «Abrir la cotización de Ruiz y anotar las medidas».',
    });
    const llenar = (opcion) => {
      campo.entrada.value = opcion.primer_paso ?? '';
      campo.entrada.setCustomValidity('');
    };
    llenar(elegida);
    const botones = orden.slice(0, 6).map((o) => {
      const boton = el('button', {
        type: 'button',
        class: 'momento',
        'aria-pressed': String(o === elegida),
        onclick: () => {
          elegida = o;
          for (const b of botones) b.setAttribute('aria-pressed', String(b === boton));
          llenar(o);
        },
      }, o.titulo);
      return boton;
    });
    // Un toque pone la plantilla; el «…» queda seleccionado para escribir el nombre encima.
    const plantillas = el('div', { class: 'chips' }, ...PASOS.map((texto) => el('button', {
      type: 'button',
      class: 'chip',
      onclick: () => {
        campo.entrada.value = texto;
        campo.entrada.setCustomValidity('');
        campo.entrada.focus();
        const donde = texto.indexOf('…');
        campo.entrada.setSelectionRange(donde, donde + 1);
      },
    }, texto)));
    const cerrar = el('button', { type: 'submit', class: 'boton boton-luz boton-grande' }, 'Cerrar el día');
    poner(
      paso(3),
      el('h1', { tabindex: '-1' }, '¿Qué va primero mañana?'),
      el('div', { class: 'momentos', role: 'group', 'aria-label': 'Tarea de mañana' }, ...botones),
      el('form', {
        class: 'noche-paso-form',
        onsubmit: async (e) => {
          e.preventDefault();
          const falta = revisarPaso(campo.leer(), elegida.titulo);
          campo.entrada.setCustomValidity(falta ?? '');
          if (falta) { campo.entrada.reportValidity(); return; }
          cerrar.disabled = true;
          try {
            const cierre = await cerrarDia({ hoy, opcion: elegida, primer_paso: campo.leer(), hechas: [...hechas], quedaron });
            programarAvisos(hoy, { ganado }).catch(() => {});
            vibrar(60);
            cerrado(cierre);
          } catch {
            cerrar.disabled = false;
            noSeGuardo();
          }
        },
      }, campo.nodo, el('details', { class: 'todas', open: true }, el('summary', {}, 'Plantillas de primer paso'), plantillas), cerrar),
      atras(queQuedo));
  }

  // ---- Listo ----

  function cerrado(cierre) {
    const texto = textoDelPrimero({ opcion: { titulo: cierre.titulo }, primer_paso: cierre.primer_paso });
    poner(
      dice(retrato, `Listo. Mañana a las ${horaManana} te traigo esto: ${texto}.`),
      el('p', { class: 'suave' }, `Para «${cierre.titulo}».`),
      el('a', { class: 'boton boton-luz boton-grande', href: '#hoy' }, 'Volver al recibidor'),
      el('button', { type: 'button', class: 'enlace', onclick: primeroManana }, 'Cambiar lo de mañana'));
  }
}
