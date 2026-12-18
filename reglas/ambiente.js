// La luz y el musgo del recibidor. El musgo crece sobre lo pendiente del negocio y cada
// inicio de hoy lo limpia; la puerta refleja lo de hoy, no la cifra de la semana.
import { CONFIG } from './config.js';

// 'madrugada', 'dia' o 'noche'. `noche`: la hora del cierre ('HH:MM'), si es más temprano.
export function ambienteDe(ahora, noche = null) {
  const { madrugada_desde, dia_desde, noche_desde } = CONFIG.ambiente;
  const hora = ahora.getHours() + ahora.getMinutes() / 60;
  const partes = /^(\d{1,2}):(\d{2})$/.exec(noche ?? '');
  const desdeNoche = partes ? Math.min(noche_desde, Number(partes[1]) + Number(partes[2]) / 60) : noche_desde;
  if (hora >= madrugada_desde && hora < dia_desde) return 'madrugada';
  if (hora >= dia_desde && hora < desdeNoche) return 'dia';
  return 'noche';
}

// De 0 a 1: la parte del muro cubierta de musgo.
// `opciones`: lo que se puede entrar hoy (con atributo y diasPendiente). `inicios`: los de hoy.
export function musgoDe(opciones, inicios = 0) {
  const { minimo, por_tarea, por_semana_esperando, maximo, limpia_por_inicio } = CONFIG.musgo;
  const pendiente = opciones.filter((o) => o.atributo === 'negocio')
    .reduce((total, o) => total + por_tarea + por_semana_esperando * Math.min(2, (o.diasPendiente ?? 0) / 7), 0);
  const base = Math.min(maximo, minimo + pendiente);
  return Math.max(minimo, base * (1 - limpia_por_inicio) ** inicios);
}

// Los inicios de hoy: sesiones que contaron y el día ganado sin sesión.
const CUENTAN = new Set(['inicio', 'hecho', 'avance', 'abandono']);
export function iniciosDeHoy(sesiones, dias, hoy) {
  const deSesiones = sesiones.filter((s) => s.fecha === hoy && CUENTAN.has(s.resultado)).length;
  const sinSesion = deSesiones === 0 && dias.some((d) => d.fecha === hoy && d.ganado) ? 1 : 0;
  return deSesiones + sinSesion;
}
