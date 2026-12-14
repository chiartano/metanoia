// Detección de tareas evitadas, golpes, enfurecido y apuestas.
import { CONFIG } from './config.js';
import { diasEntre } from './fecha.js';
import { inventarioDe } from './inventario.js';
import { diasPendiente, estaVivo, validarTarea } from './misiones.js';

export const esEvitada = ({ diasPendiente, esGolpe = false }) =>
  esGolpe || diasPendiente >= CONFIG.dia.dias_para_evitada;

export const ticketsPorInicio = (tarea) => (esEvitada(tarea) ? CONFIG.tickets.inicio_evitada : 0);
export const ticketsPorGolpe = () => CONFIG.tickets.golpe;

export function convieneJefe({ dificultad, veces_pospuesta }, dias) {
  const { pospuesta_para_proponer, dias_para_proponer_dura } = CONFIG.jefes;
  return veces_pospuesta >= pospuesta_para_proponer
    || (dificultad === 'dura' && dias >= dias_para_proponer_dura);
}

// Las misiones que la app propone convertir en jefe, de la más antigua a la más nueva.
// `sin_proponer` queda en las que el usuario ya dijo que no.
export const propuestasDeJefe = (misiones, hoy) => misiones
  .filter((m) => m.estado === 'pendiente' && !m.sin_proponer && convieneJefe(m, diasPendiente(m.creada, hoy)))
  .toSorted((a, b) => (a.creada < b.creada ? -1 : 1));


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

// Un jefe se ajusta a lo que el usuario escribió: `golpes` es [{ id, titulo, tamano }].
// Después del primer golpe dado, ya no cambia en cuántos se divide ni su vida: solo los nombres.
export function dividir(golpes, anteriores = []) {
  if (anteriores.some((g) => g.hecho_en)) {
    return anteriores.map((g) => ({ ...g, titulo: golpes.find((n) => n.id === g.id)?.titulo || g.titulo }));
  }
  const vida = repartirVida(golpes.map((g) => CONFIG.jefes.tamanos[g.tamano]));
  return golpes.map(({ id, titulo, tamano }, i) => ({ id, titulo, tamano, hp: vida[i], hecho_en: null }));
}

// Todo golpe exige su plan «Cuando ___, entonces ___», sin importar la dificultad.
export function validarJefe(jefe) {
  if (!jefe.golpes.every((g) => g.titulo)) throw new Error('Cada golpe necesita un nombre.');
  return validarTarea(jefe, { conPlan: true });
}

export const diasEvitado = ({ creado, derrotado_en }) => Math.max(0, diasEntre(creado, derrotado_en));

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
    return { estado: 'ganada', tickets: pagoDeApuesta(tickets) };
  }
  return { estado: derrotadoEl || hoy > hasta ? 'perdida' : 'pendiente', tickets: 0 };
}

// Los tickets salen del saldo al apostar. La fecha de la apuesta es la del jefe en ese
// momento: moverla después no la cambia. Hay una sola apuesta por jefe.
export function apostar(jefe, tickets, guardado, hoy) {
  const inventario = inventarioDe(guardado);
  if (!estaVivo(jefe)) throw new Error('Este jefe ya no está en pie.');
  if (jefe.apuesta) throw new Error('Este jefe ya tiene una apuesta.');
  if (!jefe.vence || jefe.vence < hoy) throw new Error('Para apostar, el jefe necesita una fecha de hoy en adelante.');
  if (!Number.isInteger(tickets) || tickets < 1 || tickets > inventario.tickets) {
    throw new RangeError('No alcanzan los tickets.');
  }
  return {
    jefes: [{ ...jefe, apuesta: { tickets, hasta: jefe.vence } }],
    inventario: [{ ...inventario, tickets: inventario.tickets - tickets }],
  };
}

export const pagoDeApuesta = (tickets) => tickets * CONFIG.jefes.pago_apuesta;
