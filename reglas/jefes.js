// Detección de tareas evitadas, golpes, enfurecido y apuestas.
import { CONFIG } from './config.js';
import { diasEntre } from './fecha.js';

export const esEvitada = ({ diasPendiente, esGolpe = false }) =>
  esGolpe || diasPendiente >= CONFIG.dia.dias_para_evitada;

export const ticketsPorInicio = (tarea) => (esEvitada(tarea) ? CONFIG.tickets.inicio_evitada : 0);
export const ticketsPorGolpe = () => CONFIG.tickets.golpe;

export function convieneJefe({ dificultad, veces_pospuesta }, diasPendiente) {
  const { pospuesta_para_proponer, dias_para_proponer_dura } = CONFIG.jefes;
  return veces_pospuesta >= pospuesta_para_proponer
    || (dificultad === 'dura' && diasPendiente >= dias_para_proponer_dura);
}

// Reparte la vida total según el tamaño de cada golpe, en enteros que suman justo el total.
// Para partes iguales, todos los tamaños valen lo mismo.
export function repartirVida(tamanos) {
  const { golpes_minimo, golpes_maximo, vida } = CONFIG.jefes;
  if (tamanos.length < golpes_minimo || tamanos.length > golpes_maximo) {
    throw new RangeError(`Un jefe tiene entre ${golpes_minimo} y ${golpes_maximo} golpes`);
  }
  if (!tamanos.every((t) => Number.isFinite(t) && t > 0)) {
    throw new RangeError('Cada golpe debe tener un tamaño mayor que cero');
  }
  const total = tamanos.reduce((suma, t) => suma + t, 0);
  const exactas = tamanos.map((t) => (t / total) * vida);
  const partes = exactas.map(Math.floor);
  const sobra = vida - partes.reduce((suma, v) => suma + v, 0);
  // Lo que falta por redondeo va a los golpes que más perdieron al redondear.
  exactas.map((v, i) => ({ i, resto: v - partes[i] }))
    .sort((a, b) => b.resto - a.resto || a.i - b.i)
    .slice(0, sobra)
    .forEach(({ i }) => { partes[i]++; });
  // Todo golpe quita al menos 1 de vida: se toma del más grande.
  partes.forEach((v, i) => {
    if (v > 0) return;
    partes[partes.indexOf(Math.max(...partes))]--;
    partes[i] = 1;
  });
  return partes;
}

export const vidaRestante = ({ golpes }) =>
  golpes.reduce((suma, golpe) => suma + (golpe.hecho_en ? 0 : golpe.hp), 0);

export const estaDerrotado = ({ golpes }) => golpes.length > 0 && golpes.every((g) => g.hecho_en);

// Sigue enfurecido si la fecha ya pasó.
export const estaEnfurecido = ({ vence }, hoy) =>
  Boolean(vence) && diasEntre(hoy, vence) <= CONFIG.jefes.dias_enfurecido;

// Los tickets se descuentan al apostar. Ganar los devuelve multiplicados; derrotarlo el
// mismo día de la fecha también gana. `derrotadoEl` es null mientras el jefe siga vivo.
export function resolverApuesta({ tickets, hasta }, derrotadoEl, hoy) {
  if (derrotadoEl && derrotadoEl <= hasta) {
    return { estado: 'ganada', tickets: tickets * CONFIG.jefes.pago_apuesta };
  }
  return { estado: derrotadoEl || hoy > hasta ? 'perdida' : 'pendiente', tickets: 0 };
}
