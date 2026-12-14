// XP base, multiplicadores y rendimientos decrecientes.
import { CONFIG } from './config.js';

// ---- XP base ----

// `hora` es la hora local (0 a 23). La madrugada antes del cambio de día no es «temprano».
export function baseInicio({ numeroInicio, hora }) {
  const { inicio, primer_golpe, primer_golpe_hasta } = CONFIG.xp;
  const temprano = hora >= CONFIG.dia.hora_cambio && hora < primer_golpe_hasta;
  return inicio + (numeroInicio === 1 && temprano ? primer_golpe : 0);
}

export function baseSesion(minutos) {
  const xp = CONFIG.xp.sesion[minutos];
  if (xp === undefined) throw new RangeError(`No hay sesiones de ${minutos} minutos`);
  return xp;
}

export function baseMision(dificultad) {
  const xp = CONFIG.xp.mision[dificultad];
  if (xp === undefined) throw new RangeError(`Dificultad desconocida: ${dificultad}`);
  return xp;
}

export const baseGolpe = (dificultad) => baseMision(dificultad) * CONFIG.xp.factor_golpe;
export const baseRescate = () => CONFIG.xp.rescate;
export const xpDeBienvenida = () => CONFIG.xp.bienvenida;

// ---- Multiplicadores ----

export function multiplicadorEvitacion(diasPendiente) {
  const { evitacion_por_dia, evitacion_tope } = CONFIG.multiplicadores;
  return Math.min(1 + evitacion_por_dia * Math.max(0, diasPendiente), evitacion_tope);
}

export function multiplicadorCombo(numeroInicio) {
  const { combo } = CONFIG.multiplicadores;
  return combo[Math.min(Math.max(numeroInicio, 1), combo.length) - 1];
}

export function multiplicadorRacha(diasRacha, rachaCero = false) {
  const { racha_por_dia, racha_tope, racha_tope_hardcore } = CONFIG.multiplicadores;
  return 1 + Math.min(racha_por_dia * diasRacha, rachaCero ? racha_tope_hardcore : racha_tope);
}

// Hardcore está activo si al menos uno de sus interruptores lo está.
export const hardcoreActivo = (interruptores = {}) => Object.values(interruptores).some(Boolean);

// ---- Rendimientos decrecientes ----

function cuantoCuenta(xpDelDia) {
  let resta = xpDelDia;
  let cuenta = 0;
  for (const tramo of CONFIG.decrecientes.tramos) {
    const enTramo = Math.min(resta, tramo.xp);
    cuenta += enTramo * tramo.cuenta;
    resta -= enTramo;
  }
  return Math.round(cuenta + resta * CONFIG.decrecientes.resto);
}

// `previaHoy` es la XP final, sin reducir, que ese atributo ya sumó hoy.
// Al restar dos totales, el resultado no depende de en cuántas partes se gane la XP.
export const aplicarDecrecientes = (xpFinal, previaHoy) =>
  cuantoCuenta(previaHoy + xpFinal) - cuantoCuenta(previaHoy);

// ---- Cálculo de una acción ----

// Devuelve los campos de XP del evento. `xp_final` es el resultado de la fórmula y
// `xp_contada`, lo que suma a los niveles. Se guardan los dos para que cambiar
// config.js nunca altere lo ya ganado.
export function calcularXp({
  base,
  diasPendiente = 0,
  numeroInicio = 1,
  diasRacha = 0,
  hardcore = {},
  enfurecido = false,
  regreso = false,
  critico = false,
  previaHoy = 0,
}) {
  const m = CONFIG.multiplicadores;
  const multiplicadores = {
    evitacion: multiplicadorEvitacion(diasPendiente),
    combo: multiplicadorCombo(numeroInicio),
    racha: multiplicadorRacha(diasRacha, hardcore.racha_cero),
    hardcore: hardcoreActivo(hardcore) ? m.hardcore : 1,
    enfurecido: enfurecido ? m.enfurecido : 1,
    regreso: regreso ? m.regreso : 1,
    critico: critico ? m.critico : 1,
  };
  const producto = Object.values(multiplicadores).reduce((total, valor) => total * valor, base);
  // toFixed quita el ruido binario: 1.1 × 1.15 × 50 debe redondear igual que a mano.
  const xp_final = Math.round(Number(producto.toFixed(6)));
  return { xp_base: base, multiplicadores, xp_final, xp_contada: aplicarDecrecientes(xp_final, previaHoy) };
}

// Lo que suma un golpe crítico sobre una acción que ya se pagó sin él.
export function extraCritico({ atributo, xp_base, multiplicadores, xp_final }, previaHoy) {
  const critico = CONFIG.multiplicadores.critico - 1;
  const extra = Math.round(xp_final * critico);
  return {
    atributo,
    xp_base,
    multiplicadores: { ...multiplicadores, critico },
    xp_final: extra,
    xp_contada: aplicarDecrecientes(extra, previaHoy),
  };
}

// XP del botín, el cofre y los regalos: valor fijo, sin multiplicadores, sin atributo
// y sin rendimientos decrecientes.
export const xpFija = (xp) => ({
  atributo: null, xp_base: xp, multiplicadores: {}, xp_final: xp, xp_contada: xp,
});

// ---- Totales desde el registro de eventos ----

export const previaDelDia = (eventos, atributo, fecha) => eventos
  .filter((e) => e.atributo === atributo && e.fecha === fecha)
  .reduce((suma, e) => suma + e.xp_final, 0);

export function totales(eventos) {
  const atributos = {};
  let general = 0;
  for (const { atributo, xp_contada } of eventos) {
    general += xp_contada;
    if (atributo) atributos[atributo] = (atributos[atributo] ?? 0) + xp_contada;
  }
  return { general, atributos };
}
