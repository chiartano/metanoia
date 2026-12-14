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

// Dura todo el primer día que se vuelve a ganar, y espera hasta que eso pase.
export function regresoActivo(dias, hoy) {
  const ganados = dias.filter((d) => d.ganado && d.fecha < hoy).map((d) => d.fecha).sort();
  if (ganados.length === 0) return false;
  return diasEntre(ganados.at(-1), hoy) - 1 >= CONFIG.racha.dias_para_regreso;
}
