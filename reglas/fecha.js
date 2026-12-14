// El día del juego no cambia a medianoche, sino a la hora de CONFIG.dia.hora_cambio.
// Las fechas son textos 'AAAA-MM-DD'.
import { CONFIG } from './config.js';

const MS_POR_DIA = 86_400_000;

export function fechaDeJuego(momento) {
  const atraso = momento.getHours() < CONFIG.dia.hora_cambio ? 1 : 0;
  // Se arma en UTC para que el cambio de horario no corra la fecha.
  return new Date(Date.UTC(momento.getFullYear(), momento.getMonth(), momento.getDate() - atraso))
    .toISOString().slice(0, 10);
}

export const diasEntre = (desde, hasta) => Math.round((Date.parse(hasta) - Date.parse(desde)) / MS_POR_DIA);

export const sumarDias = (fecha, dias) =>
  new Date(Date.parse(fecha) + dias * MS_POR_DIA).toISOString().slice(0, 10);
