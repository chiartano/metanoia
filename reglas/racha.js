// Días ganados, racha, escudos y regreso.
//
// Cada día terminado deja un registro { fecha, ganado, rescate, escudo_usado, racha_cero }.
// Los días perdidos guardan cómo se resolvieron (con escudo, o con Hardcore «racha a cero»),
// para que cambiar un ajuste después no reescriba el pasado.
import { CONFIG } from './config.js';
import { diasEntre, sumarDias } from './fecha.js';

const porFecha = (a, b) => (a.fecha < b.fecha ? -1 : 1);
const INICIO = { racha: 0, escudos: 0, dias_ganados: 0 };

function avanzar(estado, dia) {
  const { dias_por_escudo, escudos_maximo, factor_sin_escudo } = CONFIG.racha;
  if (dia.ganado) {
    const dias_ganados = estado.dias_ganados + 1;
    const gana = dias_ganados % dias_por_escudo === 0 ? 1 : 0;
    return {
      racha: estado.racha + 1,
      escudos: Math.min(estado.escudos + gana, escudos_maximo),
      dias_ganados,
    };
  }
  if (dia.escudo_usado) return { ...estado, escudos: Math.max(0, estado.escudos - 1) };
  return { ...estado, racha: dia.racha_cero ? 0 : Math.floor(estado.racha * factor_sin_escudo) };
}

export const calcularRacha = (dias) => dias.toSorted(porFecha).reduce(avanzar, INICIO);

// Registros de los días perdidos que faltan por cerrar, hasta ayer. Hoy sigue abierto.
export function cerrarDias(dias, hoy, rachaCero = false) {
  if (dias.length === 0) return [];
  const ordenados = dias.toSorted(porFecha);
  const nuevos = [];
  let estado = calcularRacha(ordenados);
  for (let fecha = sumarDias(ordenados.at(-1).fecha, 1); fecha < hoy; fecha = sumarDias(fecha, 1)) {
    const conEscudo = estado.escudos > 0;
    const dia = {
      fecha,
      ganado: false,
      rescate: false,
      escudo_usado: conEscudo,
      racha_cero: !conEscudo && rachaCero,
    };
    nuevos.push(dia);
    estado = avanzar(estado, dia);
  }
  return nuevos;
}

// La racha que se ve: días ganados seguidos de verdad, sin escudos ni rebajas a la mitad.
// Cuenta hasta hoy si hoy ya está ganado; si no, hasta ayer, porque hoy sigue en juego.
// Un día sin ganar la deja en cero: días ganados, el cuarto y el tiempo total no se tocan.
export function diasSeguidos(dias, hoy) {
  const ganados = new Set(dias.filter((d) => d.ganado).map((d) => d.fecha));
  const hoyGanado = ganados.has(hoy);
  let racha = 0;
  for (let fecha = hoyGanado ? hoy : sumarDias(hoy, -1); ganados.has(fecha); fecha = sumarDias(fecha, -1)) racha++;
  return { racha, hoyGanado };
}

// Días enteros sin ganar desde el último ganado, sin contar hoy.
export function diasSinGanar(dias, hoy) {
  const ganados = dias.filter((d) => d.ganado && d.fecha < hoy).map((d) => d.fecha).sort();
  return ganados.length === 0 ? 0 : diasEntre(ganados.at(-1), hoy) - 1;
}

export const diaGanado = (dias, fecha) => dias.some((d) => d.fecha === fecha && d.ganado);

// Gana el día `fecha`: cierra los perdidos que faltaban y lo suma.
// `cambios` son los registros por guardar y `dias`, la lista completa ya al día.
export function ganarDia(dias, fecha, { rachaCero = false, rescate = false } = {}) {
  const previo = dias.find((d) => d.fecha === fecha);
  const cerrados = cerrarDias(dias, fecha, rachaCero);
  const otros = [...dias.filter((d) => d !== previo), ...cerrados];
  const hoy = {
    fecha,
    ganado: true,
    rescate: rescate || Boolean(previo?.rescate),
    escudo_usado: false,
    racha_cero: false,
  };
  const todos = [...otros, hoy];
  const { dias_ganados, escudos } = calcularRacha(todos);
  const nuevo = !previo?.ganado;
  return {
    dias: todos,
    cambios: [...cerrados, hoy],
    logro: { dia_ganado: nuevo, dias_ganados, escudo: nuevo && escudos > calcularRacha(otros).escudos },
  };
}

export const diasParaEscudo = (dias_ganados) =>
  CONFIG.racha.dias_por_escudo - (dias_ganados % CONFIG.racha.dias_por_escudo);

// Escudos que cubrieron todos los días perdidos desde el último ganado, o 0 si no alcanzaron.
export function escudosRecientes(dias, hoy) {
  const previos = dias.filter((d) => d.fecha < hoy).toSorted(porFecha);
  const perdidos = previos.slice(previos.findLastIndex((d) => d.ganado) + 1);
  return perdidos.every((d) => d.escudo_usado) ? perdidos.length : 0;
}

// Dura todo el primer día que se vuelve a ganar, y espera hasta que eso pase.
export function regresoActivo(dias, hoy) {
  const ganados = dias.filter((d) => d.ganado && d.fecha < hoy).map((d) => d.fecha).sort();
  if (ganados.length === 0) return false;
  return diasEntre(ganados.at(-1), hoy) - 1 >= CONFIG.racha.dias_para_regreso;
}
