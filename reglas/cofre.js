// El cofre nocturno y los de jefe: cuáles esperan, cuándo se abren y qué entregan.
//
// No se guarda nada hasta abrirlos. Cada día ganado tiene un cofre y cada jefe derrotado,
// otro; los que faltan por abrir salen de comparar esas dos listas con los ya abiertos.
import { cofreDeJefe, contadorPiedad, tirarCofre } from './botin.js';
import { fechaDeJuego, momentoDe } from './fecha.js';
import { inventarioDe } from './inventario.js';
import { eventosDeRegalo } from './niveles.js';
import { diaGanado } from './racha.js';
import { sumarPremios } from './titulos.js';
import { xpFija } from './xp.js';

const idNocturno = (fecha) => `nocturno:${fecha}`;
const idDeJefe = (jefe) => `jefe:${jefe.id}`;

export const aperturaDe = (fecha, hora) => momentoDe(fecha, hora);

// Los cofres listos para abrir: primero los de jefe y después los nocturnos, del más
// antiguo al más nuevo. El de hoy espera su hora; los de días pasados, no.
export function cofresListos({ dias, cofres, jefes, hora }, ahora) {
  const abiertos = new Set(cofres.map((c) => c.id));
  const hoy = fechaDeJuego(ahora);
  const deJefes = jefes.filter((j) => j.derrotado_en)
    .map((j) => ({ id: idDeJefe(j), tipo: 'jefe', fecha: j.derrotado_en, jefe: j.titulo }));
  const nocturnos = dias.filter((d) => d.ganado && (d.fecha < hoy || ahora >= aperturaDe(d.fecha, hora)))
    .map((d) => ({ id: idNocturno(d.fecha), tipo: 'nocturno', fecha: d.fecha }));
  const porFecha = (a, b) => (a.fecha < b.fecha ? -1 : 1);
  return [...deJefes.toSorted(porFecha), ...nocturnos.toSorted(porFecha)].filter((c) => !abiertos.has(c.id));
}

// Cómo está el cofre de hoy: 'cerrado' (falta ganar el día), 'esperando', 'listo' o 'abierto'.
export function cofreDeHoy({ dias, cofres, hora }, ahora) {
  const fecha = fechaDeJuego(ahora);
  const abre = aperturaDe(fecha, hora);
  const ganado = diaGanado(dias, fecha);
  const estado = cofres.some((c) => c.id === idNocturno(fecha)) ? 'abierto'
    : !ganado ? 'cerrado'
      : ahora < abre ? 'esperando' : 'listo';
  return { estado, ganado, falta: Math.max(0, abre - ahora) };
}

// Abre un cofre de `cofresListos`. Devuelve los cambios por almacén y lo que se muestra.
// El id fijo de los eventos impide cobrarlo dos veces.
export function abrirCofre(cofre, { eventos, cofres, inventario, azar }, ahora) {
  const tirada = cofre.tipo === 'jefe' ? cofreDeJefe() : tirarCofre(contadorPiedad(cofres), azar);
  const { contenido } = tirada;
  const fecha = fechaDeJuego(ahora);
  const id = `cofre:${cofre.id}`;

  const pago = { id, fecha, tipo: 'cofre', ...xpFija(contenido.xp) };
  const { nivel, regalos } = eventosDeRegalo(eventos, [pago], { id, fecha });
  const eventos_xp = [pago, ...regalos];
  const premios = sumarPremios(inventarioDe(inventario), contenido, azar);

  const abierto = { ...cofre, ...tirada, titulos: premios.titulos, abierto_en: ahora.toISOString() };
  return {
    cambios: { cofres: [abierto], eventos_xp, inventario: [premios.inventario] },
    logro: {
      ...abierto,
      nivel,
      pagos: eventos_xp.map(({ tipo, xp_contada }) => ({ tipo, xp: xp_contada })),
      tickets: contenido.tickets,
      fragmentos: contenido.fragmentos,
    },
  };
}
