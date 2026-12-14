// Una partida en la mazmorra: del momento de entrar al botín final.
//
// Todo sale de marcas de tiempo, no de un reloj en marcha: la partida sigue aunque el
// teléfono se bloquee o la app se cierre. Pertenece al día en que se entró, incluso si
// se cobra después.
import { tirarBotin } from './botin.js';
import { CONFIG } from './config.js';
import { fechaDeJuego } from './fecha.js';
import { esEvitada, estaDerrotado, estaEnfurecido, ticketsPorGolpe, ticketsPorInicio } from './jefes.js';
import { nivelDeXp, regalosAlSubir } from './niveles.js';
import { calcularRacha, cerrarDias, regresoActivo } from './racha.js';
import { baseGolpe, baseInicio, baseMision, baseSesion, calcularXp, previaDelDia, totales, xpFija } from './xp.js';

const MS_POR_MINUTO = 60_000;

export const msDeBusqueda = () => CONFIG.mazmorra.segundos_busqueda * 1000;

export const temporizadores = () => ({
  opciones: Object.keys(CONFIG.xp.sesion).map(Number),
  porDefecto: CONFIG.mazmorra.minutos_por_defecto,
  libres: CONFIG.mazmorra.minutos_libres,
});

export const INVENTARIO_VACIO = {
  id: 'inventario', tickets: 0, fragmentos: 0, titulos: [], trofeos: [], titulo_activo: null,
};

// `tarea` es una copia: editar o archivar la misión a mitad de partida no cambia lo que paga.
export const nuevaSesion = ({ id, opcion, emocion, minutos = CONFIG.mazmorra.minutos_por_defecto }, ahora) => ({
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
  },
  emocion,
  fecha: fechaDeJuego(ahora),
  inicio: ahora.toISOString(),
  fin: null,
  minutos_plan: minutos,
  minutos: 0,
  resultado: null,
  evitada: esEvitada(opcion),
  numero_inicio: null,
  recompensas: [],
});

export const enCurso = (sesion) => sesion.fin === null;

// Fases: 'libre' (salir no cuenta), 'dentro' (el inicio ya cuenta) y 'cumplida'.
export function estadoDe(sesion, ahora) {
  const total = sesion.minutos_plan * MS_POR_MINUTO;
  const libre = CONFIG.mazmorra.minutos_libres * MS_POR_MINUTO;
  // Si el reloj del teléfono se atrasa, la partida no retrocede más allá del principio.
  const pasado = Math.min(Math.max(0, ahora - Date.parse(sesion.inicio)), total);
  const fase = pasado < libre ? 'libre' : pasado < total ? 'dentro' : 'cumplida';
  return { fase, pasado, libre, total, falta: (fase === 'libre' ? libre : total) - pasado };
}

const minutosDe = (sesion, ahora) => Math.floor(estadoDe(sesion, ahora).pasado / MS_POR_MINUTO);

const contoComoInicio = ({ resultado }) => Boolean(resultado) && resultado !== 'salida_libre';

// Paga una o más acciones con una sola tirada de botín.
function pagar(sesion, momento, acciones, tickets, dias, { eventos, inventario, jefe, hardcore, azar }) {
  const { fecha, tarea } = sesion;
  const premio = tirarBotin(azar);
  const nuevos = [];
  const anotar = (tipo, xp) => nuevos.push({ id: `${sesion.id}:${momento}:${tipo}`, fecha, tipo, ...xp });

  for (const { tipo, base } of acciones) {
    anotar(tipo, {
      atributo: tarea.atributo,
      ...calcularXp({
        base,
        diasPendiente: tarea.diasPendiente,
        numeroInicio: sesion.numero_inicio,
        diasRacha: calcularRacha(dias.filter((d) => d.fecha <= fecha)).racha,
        hardcore,
        enfurecido: Boolean(jefe) && estaEnfurecido(jefe, fecha),
        regreso: regresoActivo(dias, fecha),
        critico: premio.tipo === 'critico',
        previaHoy: previaDelDia([...eventos, ...nuevos], tarea.atributo, fecha),
      }),
    });
  }
  if (premio.tipo === 'xp') anotar('botin', xpFija(premio.cantidad));

  const antes = totales(eventos).general;
  const regalos = regalosAlSubir(antes, totales(nuevos).general);
  for (const { nivel, xp } of regalos) anotar(`regalo-${nivel}`, xpFija(xp));

  const ganados = {
    tickets: tickets + (premio.tipo === 'ticket' ? premio.cantidad : 0),
    fragmentos: premio.tipo === 'fragmento' ? premio.cantidad : 0,
  };
  const previo = { ...INVENTARIO_VACIO, ...inventario };
  return {
    eventos_xp: nuevos,
    inventario: [{
      ...previo,
      tickets: previo.tickets + ganados.tickets,
      fragmentos: previo.fragmentos + ganados.fragmentos,
    }],
    recompensa: {
      momento,
      premio,
      pagos: nuevos.map(({ tipo, xp_contada }) => ({ tipo, xp: xp_contada })),
      ...ganados,
      nivel: regalos.length > 0 ? nivelDeXp(antes + totales(nuevos).general) : null,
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
  const previo = contexto.dias.find((d) => d.fecha === fecha);
  const cerrados = cerrarDias(contexto.dias, fecha, contexto.hardcore?.racha_cero);
  const hoy = { rescate: false, ...previo, fecha, ganado: true, escudo_usado: false, racha_cero: false };
  const dias = [...contexto.dias.filter((d) => d !== previo), ...cerrados, hoy];

  const numero_inicio = 1 + contexto.sesiones
    .filter((s) => s.id !== sesion.id && s.fecha === fecha && contoComoInicio(s)).length;
  const iniciada = { ...sesion, numero_inicio, resultado: 'inicio', minutos: minutosDe(sesion, ahora) };
  const base = baseInicio({ numeroInicio: numero_inicio, hora: new Date(sesion.inicio).getHours() });

  const { recompensa, ...cambios } = pagar(
    iniciada, 'inicio', [{ tipo: 'inicio', base }], ticketsPorInicio(sesion.tarea), dias, contexto,
  );
  return {
    ...cambios,
    dias: [...cerrados, hoy],
    sesiones: [{
      ...iniciada,
      recompensas: [{
        ...recompensa,
        dia_ganado: !previo?.ganado,
        dias_ganados: calcularRacha(dias).dias_ganados,
      }],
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
  if (!hecho && !cumplida) throw new Error('Para marcar «Avancé» hay que cumplir el tiempo.');

  const { tarea, fecha } = sesion;
  const acciones = [];
  if (cumplida) acciones.push({ tipo: 'sesion', base: baseSesion(sesion.minutos_plan) });
  if (hecho) {
    acciones.push(tarea.esGolpe
      ? { tipo: 'golpe', base: baseGolpe(tarea.dificultad) }
      : { tipo: 'mision', base: baseMision(tarea.dificultad) });
  }

  const cerrada = { ...sesion, resultado, fin: ahora.toISOString(), minutos: minutosDe(sesion, ahora) };
  const { recompensa, ...cambios } = pagar(
    cerrada, 'final', acciones, hecho && tarea.esGolpe ? ticketsPorGolpe() : 0, contexto.dias, contexto,
  );

  if (hecho && contexto.mision) cambios.misiones = [{ ...contexto.mision, estado: 'hecha', hecha_en: fecha }];
  if (hecho && contexto.jefe) {
    const golpes = contexto.jefe.golpes.map((g) => (g.id === sesion.golpe_id ? { ...g, hecho_en: fecha } : g));
    const derrotado = estaDerrotado({ golpes });
    cambios.jefes = [{ ...contexto.jefe, golpes, derrotado_en: derrotado ? fecha : null }];
    recompensa.jefe = { titulo: contexto.jefe.titulo, golpes, derrotado };
  }
  return { ...cambios, sesiones: [{ ...cerrada, recompensas: [...sesion.recompensas, recompensa] }] };
}

// Salir en los minutos libres no cuenta. Después, se conserva el inicio ya cobrado.
export function salir(sesion, ahora) {
  return {
    ...sesion,
    resultado: sesion.resultado ?? 'salida_libre',
    fin: ahora.toISOString(),
    minutos: minutosDe(sesion, ahora),
  };
}
