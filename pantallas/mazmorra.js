// La mazmorra: buscar misión, decir qué se siente, empezar y trabajar.
// Entrar, emoción y Empezar: tres toques hasta el temporizador.
import { avisarFinDePartida, cancelarFinDePartida } from '../datos/avisos.js';
import { leer } from '../datos/db.js';
import {
  botinPendiente, iniciarPartida, marcarBotinVisto, opcionesParaEntrar, partidaActual, posponer, salirDePartida, terminarPartida,
} from '../datos/partida.js';
import { leerPerfil } from '../datos/perfil.js';
import { encendido } from '../reglas/config.js';
import { leerPersonaje } from '../datos/personaje.js';
import { EMOCIONES, primerPaso } from '../ia/sin-ia.js';
import { estadoDe, finDe, msDeBusqueda, temporizadores } from '../reglas/partida.js';
import { elegirMision } from '../reglas/seleccion.js';
import { arcoDelAzar } from './arco.js';
import { grupoOpciones } from './campos.js';
import { dice, figura } from './figura.js';
import { describir } from './misiones.js';
import { textoDePremio } from './probabilidades.js';
import { dibujarReloj } from './reloj.js';
import { sello } from './sello.js';
import { anunciar, avisar, cambiarMundo, el, mantenerEncendida, sinMovimiento, sonar, vibrar } from './ui.js';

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

  const sesion = await partidaActual();
  if (await botinPendiente()) {
    location.replace('#botin');
    return raiz;
  }
  if (sesion) {
    trabajar(sesion);
    return raiz;
  }

  const [opciones, { atributos_foco: foco, hardcore }, dia, vista] = await Promise.all([
    opcionesParaEntrar(hoy), leerPerfil(), leer('dias', hoy), leerPersonaje(),
  ]);
  const directa = opciones.find((o) => o.id === id);
  if (opciones.length === 0) {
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
    const reloj = dibujarReloj(estadoDe(partida, new Date()));
    const acciones = el('div', { class: 'acciones' });
    let faseMostrada;

    const cerrar = (trabajo) => async () => {
      const botones = acciones.querySelectorAll('button');
      for (const b of botones) b.disabled = true;
      try {
        await trabajo();
      } catch {
        for (const b of botones) b.disabled = false;
        noSeGuardo();
      }
    };
    const terminar = (resultado) => cerrar(async () => {
      await terminarPartida(resultado);
      cancelarFinDePartida(partida);
      location.replace('#botin');
    });
    const salir = cerrar(async () => {
      const cerrada = await salirDePartida();
      cancelarFinDePartida(partida);
      if (cerrada?.resultado === 'salida_libre') avisar('Saliste a tiempo. Vuelve cuando quieras.');
      if (cerrada?.resultado === 'abandono') avisar('Tu inicio y tu día siguen contigo.', { duracion: 6000 });
      location.hash = '#hoy';
    });
    const boton = (texto, clase, onclick) => el('button', { type: 'button', class: clase, onclick }, texto);

    const ACCIONES = {
      libre: () => [boton('Salir sin costo', 'boton', salir)],
      dentro: () => [
        boton('Ya la terminé', 'boton boton-luz', terminar('hecho')),
        boton(partida.en_juego
          ? `Salir y perder ${textoDePremio(partida.en_juego).join(' ')} y el combo`
          : 'Salir y conservar lo ganado', 'enlace', salir),
      ],
      cumplida: () => [
        boton('Hecho', 'boton boton-luz boton-grande', terminar('hecho')),
        boton('Avancé, falta terminar', 'boton', terminar('avance')),
      ],
    };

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

    function latir() {
      const estado = estadoDe(partida, new Date());
      reloj.poner(estado);
      if (estado.fase === faseMostrada) return;
      const primera = faseMostrada === undefined;
      faseMostrada = estado.fase;
      acciones.replaceChildren(...ACCIONES[estado.fase]());
      if (primera) return;
      vibrar(estado.fase === 'cumplida' ? [300, 150, 300, 150, 600] : [80, 60, 160]);
      sonar();
      if (partida.resultado === null) cobrar();
      else anunciar('Tiempo cumplido. Puedes seguir: el tiempo de más también cuenta.');
    }

    poner('madera',
      el('div', { class: 'elegida' },
        el('h1', { tabindex: '-1' }, partida.tarea.titulo),
        el('p', { class: 'suave' }, partida.tarea.primer_paso
          ? `Primer paso: ${partida.tarea.primer_paso}`
          : primerPaso(partida.emocion))),
      reloj.nodo,
      acciones,
      el('p', { class: 'ayuda' }, 'La pantalla se queda encendida mientras juegas.'));
    latir();
    mantenerEncendida(senal);
    // Si bloqueas el teléfono o cierras la app, el aviso llega igual (Ajustes, Avisos).
    if (estadoDe(partida, new Date()).fase !== 'cumplida') avisarFinDePartida(partida, finDe(partida));

    // El tiempo se calcula desde la hora de entrada: el intervalo solo refresca la pantalla.
    let intervalo = setInterval(latir, 1000);
    document.addEventListener('visibilitychange', () => {
      clearInterval(intervalo);
      if (document.visibilityState !== 'visible') return;
      latir();
      intervalo = setInterval(latir, 1000);
    }, { signal: senal });
    senal.addEventListener('abort', () => clearInterval(intervalo));
  }
}
