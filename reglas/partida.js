// Una partida en la mazmorra: del momento de entrar al botín final.
//
// Todo sale de marcas de tiempo, no de un reloj en marcha: la partida sigue aunque el
// teléfono se bloquee o la app se cierre. Pertenece al día en que se entró, incluso si
// se cobra después.
import { tirarBotin } from './botin.js';
import { CONFIG } from './config.js';
import { fechaDeJuego } from './fecha.js';
import { inventarioDe } from './inventario.js';
import { esEvitada, estaDerrotado, estaEnfurecido, resolverApuesta, ticketsPorGolpe, ticketsPorInicio } from './jefes.js';
import { eventosDeRegalo } from './niveles.js';
import { calcularRacha, ganarDia, regresoActivo } from './racha.js';
import { sumarPremios } from './titulos.js';
import { baseGolpe, baseInicio, baseMision, baseSesion, calcularXp, extraCritico, previaDelDia, xpFija } from './xp.js';

const MS_POR_MINUTO = 60_000;

export const msDeBusqueda = () => CONFIG.mazmorra.segundos_busqueda * 1000;

export const temporizadores = () => ({
  opciones: Object.keys(CONFIG.xp.sesion).map(Number),
  porDefecto: CONFIG.mazmorra.minutos_por_defecto,
  libres: CONFIG.mazmorra.minutos_libres,
});

// `tarea` es una copia: editar o archivar la misión a mitad de partida no cambia lo que paga.
// Sin `minutos`, la sesión es de cronómetro: cuenta hacia arriba y no tiene meta a la vista.
export const nuevaSesion = ({ id, opcion, emocion = null, minutos = null }, ahora) => ({
  id,
  mision_id: opcion.esGolpe ? null : opcion.id,
  golpe_id: opcion.esGolpe ? opcion.id : null,
  jefe_id: opcion.jefe_id ?? null,
  tarea: {
    titulo: opcion.titulo,
    atributo: opcion.atributo,
    dificultad: opcion.dificultad,
    diasPendiente: opcion.diasPendiente,
    esGolpe: opcion.esGolpe,
    primer_paso: opcion.primer_paso ?? '', // El de la plantilla o el que se anotó.
  },
  emocion,
  fecha: fechaDeJuego(ahora),
  inicio: ahora.toISOString(),
  fin: null,
  cronometro: minutos === null,
  minutos_plan: minutos ?? CONFIG.taller.minutos_base,
  sigue_en: null, // Última vez que confirmó que sigue trabajando.
  minutos: 0,
  resultado: null,
  evitada: esEvitada(opcion),
  numero_inicio: null,
  combo: null, // Su puesto en el combo del día. Solo difiere de numero_inicio tras un abandono.
  en_juego: null, // Hardcore «abandono con pérdida»: el botín del inicio, que se cobra al terminar.
  recompensas: [],
});

export const enCurso = (sesion) => sesion.fin === null;

// Fases: 'libre' (salir no cuenta), 'dentro' (el inicio ya cuenta) y 'cumplida'.
export function estadoDe(sesion, ahora) {
  const total = sesion.minutos_plan * MS_POR_MINUTO;
  const libre = CONFIG.mazmorra.minutos_libres * MS_POR_MINUTO;
  // Si el reloj del teléfono se atrasa, la partida no retrocede más allá del principio.
  // `pasado` se detiene en el plan; `extra` sigue contando el tiempo de más.
  const real = Math.max(0, ahora - Date.parse(sesion.inicio));
  const pasado = Math.min(real, total);
  const fase = pasado < libre ? 'libre' : pasado < total ? 'dentro' : 'cumplida';
  return { fase, pasado, extra: real - pasado, libre, total, falta: (fase === 'libre' ? libre : total) - pasado };
}

// Los minutos de verdad, con el tiempo de más. La XP de la sesión sigue saliendo del plan.
const minutosDe = (sesion, ahora) => {
  const { pasado, extra } = estadoDe(sesion, ahora);
  return Math.floor((pasado + extra) / MS_POR_MINUTO);
};

// Con cronómetro, tras un buen rato sin tocar nada se pregunta si sigue. Devuelve
// 'trabajando', 'preguntar' o 'olvidada' (ya pasó la espera: se cierra en `cierre`).
export function vigilar(sesion, ahora) {
  const { preguntar_si_sigue, espera_respuesta } = CONFIG.taller;
  if (!sesion.cronometro || !enCurso(sesion)) return { estado: 'trabajando' };
  const desde = Date.parse(sesion.sigue_en ?? sesion.inicio);
  const pregunta = desde + preguntar_si_sigue * MS_POR_MINUTO;
  if (ahora < pregunta) return { estado: 'trabajando' };
  if (ahora < pregunta + espera_respuesta * MS_POR_MINUTO) return { estado: 'preguntar' };
  return { estado: 'olvidada', cierre: new Date(pregunta) };
}

// Cuándo se cumple el plan, para avisar aunque la app esté cerrada.
export const finDe = (sesion) => new Date(Date.parse(sesion.inicio) + sesion.minutos_plan * MS_POR_MINUTO);

const contoComoInicio = ({ resultado }) => Boolean(resultado) && resultado !== 'salida_libre';

// Los inicios del día en orden. Un abandono en Hardcore corta el combo, no la cuenta.
function inicioEnElDia(sesion, sesiones) {
  const previos = sesiones
    .filter((s) => s.id !== sesion.id && s.fecha === sesion.fecha && contoComoInicio(s))
    .toSorted((a, b) => (a.inicio < b.inicio ? -1 : 1));
  return {
    numero_inicio: previos.length + 1,
    combo: previos.length - previos.findLastIndex((s) => s.resultado === 'abandono'),
  };
}
export const comboDe = ({ combo, numero_inicio }) => combo ?? numero_inicio;

// Paga una o más acciones con una sola tirada de botín. `retener` la deja en juego, sin
// pagarla, y `retenido` es la del inicio, que se cobra ahora.
function pagar(sesion, momento, { acciones, tickets = 0, apuesta = 0, retener = false, retenido = null }, dias, contexto) {
  const { eventos, inventario, jefe, hardcore, azar } = contexto;
  const { fecha, tarea } = sesion;
  const premio = tirarBotin(azar);
  const cobrado = retener ? null : premio;
  const nuevos = [];
  const anotar = (tipo, xp) => nuevos.push({ id: `${sesion.id}:${momento}:${tipo}`, fecha, tipo, ...xp });
  const previa = () => previaDelDia([...eventos, ...nuevos], tarea.atributo, fecha);

  for (const { tipo, base } of acciones) {
    anotar(tipo, {
      atributo: tarea.atributo,
      ...calcularXp({
        base,
        diasPendiente: tarea.diasPendiente,
        numeroInicio: comboDe(sesion),
        diasRacha: calcularRacha(dias.filter((d) => d.fecha <= fecha)).racha,
        hardcore,
        enfurecido: Boolean(jefe) && estaEnfurecido(jefe, fecha),
        regreso: regresoActivo(dias, fecha),
        critico: cobrado?.tipo === 'critico',
        previaHoy: previa(),
      }),
    });
  }
  if (cobrado?.tipo === 'xp') anotar('botin', xpFija(cobrado.cantidad));
  if (retenido?.tipo === 'xp') anotar('botin-inicio', xpFija(retenido.cantidad));
  if (retenido?.tipo === 'critico') {
    const inicio = eventos.find((e) => e.id === `${sesion.id}:inicio:inicio`);
    if (inicio) anotar('critico-inicio', extraCritico(inicio, previa()));
  }

  const { nivel, regalos } = eventosDeRegalo(eventos, nuevos, { id: `${sesion.id}:${momento}`, fecha });
  nuevos.push(...regalos);

  const cuantos = (tipo) => [cobrado, retenido].reduce((n, p) => n + (p?.tipo === tipo ? p.cantidad : 0), 0);
  const ganados = { tickets: tickets + cuantos('ticket'), fragmentos: cuantos('fragmento') };
  const premios = sumarPremios(inventarioDe(inventario), { ...ganados, tickets: ganados.tickets + apuesta }, azar);
  return {
    eventos_xp: nuevos,
    inventario: [premios.inventario],
    recompensa: {
      momento,
      premio,
      pagos: nuevos.map(({ tipo, xp_contada }) => ({ tipo, xp: xp_contada })),
      en_juego: retener,
      ...ganados,
      apuesta,
      titulos: premios.titulos,
      nivel,
      vista: false,
    },
  };
}

// Pasar los minutos libres: gana el día y lanza la primera tirada.
// `contexto`: { eventos, dias, sesiones, inventario, jefe, hardcore, azar }.
// Devuelve los cambios por almacén, listos para guardar juntos.
export function cobrarInicio(sesion, contexto, ahora) {
  if (sesion.resultado !== null) throw new Error('Este inicio ya se cobró.');
  if (estadoDe(sesion, ahora).fase === 'libre') throw new Error('Todavía no pasan los minutos libres.');

  const { fecha } = sesion;
  const dia = ganarDia(contexto.dias, fecha, { rachaCero: contexto.hardcore?.racha_cero });

  const iniciada = {
    ...sesion, ...inicioEnElDia(sesion, contexto.sesiones), resultado: 'inicio', minutos: minutosDe(sesion, ahora),
  };
  const base = baseInicio({ numeroInicio: iniciada.numero_inicio, hora: new Date(sesion.inicio).getHours() });
  const retener = Boolean(contexto.hardcore?.abandono_pierde);

  const { recompensa, ...cambios } = pagar(iniciada, 'inicio', {
    acciones: [{ tipo: 'inicio', base }], tickets: ticketsPorInicio(sesion.tarea), retener,
  }, dia.dias, contexto);
  return {
    ...cambios,
    dias: dia.cambios,
    sesiones: [{
      ...iniciada,
      en_juego: retener ? recompensa.premio : null,
      recompensas: [{ ...recompensa, ...dia.logro }],
    }],
  };
}

// Cerrar con «Hecho» (misión o golpe completo) o «Avancé» (tiempo cumplido sin terminar).
// «Hecho» se puede marcar antes de que acabe el tiempo, pero solo el tiempo cumplido paga
// la sesión completa. `contexto` incluye además la `mision`, si no es un golpe.
export function terminar(sesion, resultado, contexto, ahora) {
  if (sesion.resultado !== 'inicio' || !enCurso(sesion)) throw new Error('Esta partida no se puede terminar.');
  const cumplida = estadoDe(sesion, ahora).fase === 'cumplida';
  const hecho = resultado === 'hecho';
  if (!hecho && !cumplida && !sesion.cronometro) throw new Error('Para marcar «Avancé» hay que cumplir el tiempo.');

  const { tarea, fecha } = sesion;
  const acciones = [];
  if (cumplida) acciones.push({ tipo: 'sesion', base: baseSesion(sesion.minutos_plan) });
  if (hecho) {
    acciones.push(tarea.esGolpe
      ? { tipo: 'golpe', base: baseGolpe(tarea.dificultad) }
      : { tipo: 'mision', base: baseMision(tarea.dificultad) });
  }

  const cerrada = { ...sesion, resultado, fin: ahora.toISOString(), minutos: minutosDe(sesion, ahora) };
  const jefe = hecho ? contexto.jefe : null;
  const golpes = jefe?.golpes.map((g) => (g.id === sesion.golpe_id ? { ...g, hecho_en: fecha } : g));
  const derrotado = Boolean(jefe) && estaDerrotado({ golpes });
  const { recompensa, ...cambios } = pagar(cerrada, 'final', {
    acciones,
    tickets: hecho && tarea.esGolpe ? ticketsPorGolpe() : 0,
    apuesta: derrotado && jefe.apuesta ? resolverApuesta(jefe.apuesta, fecha, fecha).tickets : 0,
    retenido: sesion.en_juego,
  }, contexto.dias, contexto);

  if (hecho && contexto.mision) cambios.misiones = [{ ...contexto.mision, estado: 'hecha', hecha_en: fecha }];
  if (jefe) {
    cambios.jefes = [{ ...jefe, golpes, derrotado_en: derrotado ? fecha : null }];
    recompensa.jefe = { id: jefe.id, titulo: jefe.titulo, golpes, derrotado };
  }
  return { ...cambios, sesiones: [{ ...cerrada, recompensas: [...sesion.recompensas, recompensa] }] };
}

// Salir en los minutos libres no cuenta. Después, se conserva el inicio ya cobrado; solo
// con «abandono con pérdida» se quedan adentro el botín en juego y el combo del día.
export function salir(sesion, ahora) {
  return {
    ...sesion,
    resultado: sesion.en_juego ? 'abandono' : sesion.resultado ?? 'salida_libre',
    fin: ahora.toISOString(),
    minutos: minutosDe(sesion, ahora),
  };
}
