// La mazmorra: buscar misión, decir qué se siente, empezar y trabajar.
// Entrar, emoción y Empezar: tres toques hasta el temporizador.
import { avisarFinDePartida, cancelarFinDePartida } from '../datos/avisos.js';
import { leer } from '../datos/db.js';
import {
  anotarEmocion, botinPendiente, cambiarLimite, confirmarQueSigue, iniciarPartida, marcarBotinVisto, opcionesParaEntrar, partidaActual, posponer, salirDePartida, terminarPartida,
} from '../datos/partida.js';
import { leerPerfil } from '../datos/perfil.js';
import { encendido } from '../reglas/config.js';
import { leerPersonaje, leerSituacion } from '../datos/personaje.js';
import { EMOCIONES, pasoParaTarea, primerPaso } from '../ia/sin-ia.js';
import { estadoDe, finDe, msDeBusqueda, temporizadores, vigilar } from '../reglas/partida.js';
import { pedidoDe } from '../reglas/personaje.js';
import { candidatas, elegirMision } from '../reglas/seleccion.js';
import { arcoDelAzar } from './arco.js';
import { grupoOpciones } from './campos.js';
import { dice, figura } from './figura.js';
import { describir } from './misiones.js';
import { dibujarPieza } from './pieza.js';
import { dibujarReloj } from './reloj.js';
import { sello } from './sello.js';
import { anunciar, avisar, cambiarMundo, el, icono, mantenerEncendida, sinMovimiento, sonar, vibrar } from './ui.js';

// Iconos de 24×24: un globo de diálogo y un reloj de arena.
const ICONO_CUESTA = 'M4 5h16v10H9l-5 4z';
const ICONO_LIMITE = 'M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9';

export const titulo = 'Taller';

// Hardcore «sin cambio de misión»: salir y volver a entrar encuentra la misma.
let fijada = null;

const CAMBIOS_DE_NOMBRE = 11; // Cuántos nombres pasan durante la búsqueda.
const noSeGuardo = () => avisar('No se pudo guardar. Inténtalo de nuevo.');

export async function mostrar({ id, hoy, senal }) {
  const raiz = el('div', { class: 'mazmorra', 'data-mundo': 'luz' });
  const poner = (mundo, ...contenido) => {
    raiz.replaceChildren(...contenido.filter(Boolean));
    cambiarMundo(raiz, mundo);
    scrollTo(0, 0);
    raiz.querySelector('h1')?.focus();
  };

  let detenerTaller = () => {};
  const sesion = await partidaActual();
  if (await botinPendiente()) {
    location.replace('#botin');
    return raiz;
  }
  const [opciones, { atributos_foco: foco, hardcore }, dia, vista] = await Promise.all([
    opcionesParaEntrar(hoy), leerPerfil(), leer('dias', hoy), leerPersonaje(),
  ]);
  const retrato = await figura(vista, 'concentrado', { busto: true, gesto: 'respirar-hondo' });
  if (sesion) {
    trabajar(sesion);
    return raiz;
  }
  const directa = opciones.find((o) => o.id === id);
  if (opciones.length > 0 && !encendido('ruleta')) {
    // Sin búsqueda: lo que se pidió, o lo primero del orden del día. Entrar ya es empezar.
    const elegida = directa ?? pedidoDe(vista.catalogo, await leerSituacion(hoy))?.opcion ?? candidatas(opciones, foco)[0];
    try {
      trabajar(await iniciarPartida({ opcion: elegida }));
    } catch {
      noSeGuardo();
      location.replace('#hoy');
    }
  } else if (opciones.length === 0) {
    poner('luz',
      el('h1', { tabindex: '-1' }, 'No hay nada pendiente'),
      el('p', { class: 'suave' }, 'Escribe algo que quieras empezar y vuelve a entrar.'),
      el('a', { class: 'boton boton-luz', href: '#captura' }, 'Escribir algo'));
  } else if (directa) {
    presentar(directa);
  } else if (hardcore.sin_cambio && fijada?.fecha === hoy && opciones.some((o) => o.id === fijada.id)) {
    presentar(opciones.find((o) => o.id === fijada.id), { alAzar: true });
  } else {
    buscar();
  }
  return raiz;

  // ---- Buscar ----

  function buscar(rechazada = null) {
    const elegida = elegirMision(opciones, { foco, rechazada });
    fijada = { fecha: hoy, id: elegida.id };
    const nombre = el('p', { class: 'ruleta', 'aria-hidden': 'true' });
    poner('luz', el('div', { class: 'busqueda' },
      el('h1', { tabindex: '-1' }, 'Buscando tarea…'),
      arcoDelAzar(nombre)));

    const total = msDeBusqueda();
    if (!sinMovimiento()) {
      // Los nombres pasan cada vez más lento, hasta caer en la elegida.
      const otros = opciones.filter((o) => o !== elegida);
      for (let i = 0; i <= CAMBIOS_DE_NOMBRE; i++) {
        const ultimo = i === CAMBIOS_DE_NOMBRE || otros.length === 0;
        setTimeout(() => { nombre.textContent = (ultimo ? elegida : otros[i % otros.length]).titulo; },
          total * 0.85 * (i / CAMBIOS_DE_NOMBRE) ** 1.8);
      }
    }
    setTimeout(() => {
      if (senal.aborted) return;
      vibrar(30);
      presentar(elegida, { alAzar: true, yaCambio: rechazada !== null });
    }, total);
  }

  // ---- La misión elegida ----

  function presentar(opcion, origen = {}) {
    const { alAzar = false, yaCambio = false } = origen;
    const { jefe, disparador } = opcion;
    poner('luz',
      jefe && el('div', { class: 'golpe-a' },
        sello(jefe.titulo, jefe.golpes),
        el('p', {}, `Paso de: ${jefe.titulo}`)),
      el('div', { class: 'elegida' },
        el('h1', { tabindex: '-1' }, opcion.titulo),
        el('p', { class: 'suave' }, describir(opcion)),
        disparador && el('p', { class: 'suave' }, `Tu plan: cuando ${disparador.cuando}, ${disparador.entonces}.`)),
      el('section', { 'aria-labelledby': 'que-sientes' },
        el('h2', { id: 'que-sientes' }, '¿Qué sientes al verla?'),
        el('div', { class: 'momentos' }, ...EMOCIONES.map((e) =>
          el('button', { type: 'button', class: 'momento', onclick: () => preparar(opcion, e.id, origen) }, e.texto)))),
      alAzar && !yaCambio && !hardcore.sin_cambio && opciones.length > 1 && el('button', {
        type: 'button',
        class: 'enlace',
        onclick: async (e) => {
          const boton = e.currentTarget;
          boton.disabled = true;
          try {
            await posponer(opcion);
            buscar(opcion.id);
          } catch {
            boton.disabled = false;
            noSeGuardo();
          }
        },
      }, 'Cambiarla por otra (una vez)'),
      alAzar && hardcore.sin_cambio && el('p', { class: 'ayuda' }, 'Hardcore: esta es tu tarea, sin cambios.'),
      !alAzar && el('a', { class: 'enlace', href: '#hoy' }, 'Volver a Hoy'));
  }

  // ---- El primer paso ----

  async function preparar(opcion, emocion, origen) {
    const retrato = await figura(vista, 'concentrado', { busto: true, gesto: 'respirar-hondo' });
    const { opciones: minutos, porDefecto, libres } = temporizadores();
    const tiempo = grupoOpciones('Minutos', minutos.map((m) => [String(m), String(m)]),
      { valor: String(porDefecto), clase: 'segmentos', obligatorio: true });
    const empezar = el('button', {
      type: 'button',
      class: 'boton boton-luz boton-grande',
      onclick: async () => {
        empezar.disabled = true;
        try {
          trabajar(await iniciarPartida({ opcion, emocion, minutos: Number(tiempo.leer()) }));
          fijada = null;
        } catch {
          empezar.disabled = false;
          noSeGuardo();
        }
      },
    }, 'Empezar');
    poner('luz',
      el('p', { class: 'suave' }, opcion.titulo),
      dice(retrato, primerPaso(emocion)),
      opcion.primer_paso && el('p', {}, `Tu primer paso: ${opcion.primer_paso}`),
      // Su primer paso promete ganar el día en 2 minutos: eso lo cumple el rescate.
      emocion === 'cansado' && !dia?.ganado && el('a', { class: 'boton', href: '#rescate' }, 'Elegir algo de 2 minutos'),
      tiempo.nodo,
      empezar,
      el('p', { class: 'ayuda' }, `Los primeros ${libres} minutos puedes salir sin costo.`),
      el('button', { type: 'button', class: 'enlace', onclick: () => presentar(opcion, origen) }, 'Atrás'));
  }

  // ---- Trabajar ----

  function trabajar(partida) {
    // «Ponerle un límite» vuelve a dibujar el taller: el de antes deja de latir.
    detenerTaller();
    const propio = new AbortController();
    detenerTaller = () => propio.abort();
    const vivo = AbortSignal.any([senal, propio.signal]);
    const conMeta = !partida.cronometro;
    const reloj = conMeta && dibujarReloj(estadoDe(partida, new Date()));
    // Tiempo pequeño y tenue, con «llevas» para que no se lea como cuenta atrás.
    const cifras = el('span', { class: 'cronometro-cifras' });
    const tiempo = el('p', { class: 'cronometro', role: 'timer' }, el('span', { class: 'cronometro-rotulo' }, 'llevas '), cifras);
    const pieza = dibujarPieza();
    const salida = el('div', { class: 'taller-salir' });
    const acciones = el('div', { class: 'acciones' });
    const ayuda = el('div', { class: 'taller-ayuda' });
    const pregunta = el('div', { class: 'sigues', hidden: true });
    let faseMostrada;

    const cerrar = (trabajo) => async () => {
      const botones = raiz.querySelectorAll('.acciones button, .sigues button');
      for (const b of botones) b.disabled = true;
      try {
        await trabajo();
      } catch {
        for (const b of botones) b.disabled = false;
        noSeGuardo();
      }
    };
    const terminar = (resultado, cuando) => cerrar(async () => {
      await terminarPartida(resultado, cuando);
      cancelarFinDePartida(partida);
      location.replace('#botin');
    });
    const salir = cerrar(async () => {
      const cerrada = await salirDePartida();
      cancelarFinDePartida(partida);
      // El minuto 5 no se anuncia: al salir antes, el zorro lo dice sin números.
      if (cerrada?.resultado === 'salida_libre') avisar('Casi. Un ratito más y ganamos el día.', { duracion: 6000 });
      if (cerrada?.resultado === 'abandono') avisar('Tu inicio y tu día siguen contigo.', { duracion: 6000 });
      location.hash = '#hoy';
    });
    const boton = (texto, clase, onclick) => el('button', { type: 'button', class: clase, onclick }, texto);

    // Con cronómetro: Hecho o Avancé desde el minuto 5, sin meta. Con límite: como antes.
    // Salir va aparte, pequeño y abajo: lo que se ve primero es seguir.
    const ACCIONES = conMeta ? {
      libre: () => [],
      dentro: () => [boton('Ya la terminé', 'boton boton-luz', terminar('hecho'))],
      cumplida: () => [
        boton('Hecho', 'boton boton-luz boton-grande', terminar('hecho')),
        boton('Avancé, falta terminar', 'boton', terminar('avance')),
      ],
    } : {
      libre: () => [],
      dentro: () => [
        boton('Hecho', 'boton boton-luz boton-grande', terminar('hecho')),
        boton('Avancé, falta terminar', 'boton', terminar('avance')),
      ],
    };
    ACCIONES.cumplida ??= ACCIONES.dentro;
    const puedeSalir = (fase) => fase === 'libre' || (conMeta && fase === 'dentro');

    async function cobrar() {
      try {
        const cobrada = await partidaActual();
        // Sin botín, el minuto 5 no saca del taller.
        if (!encendido('botin')) {
          if (cobrada) { partida = cobrada; await marcarBotinVisto(cobrada.id); }
          return;
        }
        if (!senal.aborted) location.replace('#botin');
      } catch {
        noSeGuardo();
      }
    }

    // «Me cuesta»: la emoción es opcional y no detiene el reloj.
    function meCuesta() {
      ayuda.replaceChildren(
        el('p', {}, '¿Qué sientes?'),
        el('div', { class: 'momentos' }, ...EMOCIONES.map((e) => el('button', {
          type: 'button',
          class: 'momento',
          onclick: async () => {
            anotarEmocion(e.id).catch(() => {});
            ayuda.replaceChildren(dice(await figura(vista, 'concentrado', { busto: true }), e.paso));
          },
        }, e.texto))));
    }

    // Un límite de tiempo, solo si hace falta. Se elige al principio.
    function ponerLimite() {
      const { opciones: minutos } = temporizadores();
      ayuda.replaceChildren(el('p', {}, '¿Cuánto tiempo?'), el('div', { class: 'momentos' }, ...minutos.map((m) => el('button', {
        type: 'button',
        class: 'momento',
        onclick: async () => {
          try {
            partida = await cambiarLimite(m);
            trabajar(partida);
          } catch {
            noSeGuardo();
          }
        },
      }, `${m} minutos`))));
    }

    const textoDeMinutos = (ms) => {
      const s = Math.floor(ms / 1000);
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    };

    function latir() {
      const ahora = new Date();
      const estado = estadoDe(partida, ahora);
      if (conMeta) reloj.poner(estado);
      else {
        cifras.textContent = textoDeMinutos(estado.pasado + estado.extra);
        pieza.poner((estado.pasado + estado.extra) / 60_000);
      }
      const vigilancia = vigilar(partida, ahora);
      pregunta.hidden = vigilancia.estado !== 'preguntar';
      if (vigilancia.estado === 'olvidada') {
        clearInterval(intervalo);
        // Se cierra en el último momento en que se supo que seguía.
        if (partida.resultado === null) salir();
        else terminar('avance', vigilancia.cierre)();
        return;
      }
      if (estado.fase === faseMostrada) return;
      const primera = faseMostrada === undefined;
      const antes = faseMostrada;
      faseMostrada = estado.fase;
      acciones.replaceChildren(...ACCIONES[estado.fase]());
      salida.replaceChildren(...(puedeSalir(estado.fase) ? [boton('Salir', 'salir-discreto', salir)] : []));
      if (primera) return;
      if (partida.resultado === null) cobrar(); // El minuto 5 gana el día en silencio.
      if (conMeta && antes !== 'libre' && estado.fase === 'cumplida') {
        vibrar([300, 150, 300, 150, 600]);
        sonar();
        anunciar('Tiempo cumplido. Puedes seguir: el tiempo de más también cuenta.');
      }
    }

    pregunta.append(
      el('p', {}, '¿Sigues?'),
      boton('Sigo', 'boton boton-luz', cerrar(async () => {
        partida = (await confirmarQueSigue()) ?? partida;
        pregunta.hidden = true;
        for (const b of pregunta.querySelectorAll('button')) b.disabled = false;
      })));

    // Ayudas para seguir, con forma de botón: no se confunden con salir.
    const pastilla = (trazo, texto, onclick) => el('button', { type: 'button', class: 'pastilla', onclick }, icono(trazo), texto);
    const enlaces = el('div', { class: 'taller-ayudas' },
      pastilla(ICONO_CUESTA, 'Me cuesta', meCuesta),
      !conMeta && estadoDe(partida, new Date()).fase === 'libre' && pastilla(ICONO_LIMITE, 'Ponerle un límite', ponerLimite));

    poner('madera',
      el('div', { class: 'elegida taller-cabeza' },
        el('h1', { tabindex: '-1' }, partida.tarea.titulo),
        el('p', { class: 'suave' }, `Primer paso: ${partida.tarea.primer_paso || pasoParaTarea(partida.tarea.titulo)}`)),
      conMeta ? reloj.nodo : el('div', { class: 'taller-obra' }, el('div', { class: 'taller-zorro' }, retrato), pieza.nodo),
      !conMeta && tiempo,
      pregunta,
      acciones,
      enlaces,
      ayuda,
      salida);
    let intervalo;
    latir();
    mantenerEncendida(vivo);
    // Con límite, el aviso de fin llega aunque bloquees el teléfono. El cronómetro no tiene fin.
    if (conMeta && estadoDe(partida, new Date()).fase !== 'cumplida') avisarFinDePartida(partida, finDe(partida));

    // El tiempo se calcula desde la hora de entrada: el intervalo solo refresca la pantalla.
    intervalo = setInterval(latir, 1000);
    document.addEventListener('visibilitychange', () => {
      clearInterval(intervalo);
      if (document.visibilityState !== 'visible') return;
      latir();
      intervalo = setInterval(latir, 1000);
    }, { signal: vivo });
    vivo.addEventListener('abort', () => clearInterval(intervalo));
  }
}
