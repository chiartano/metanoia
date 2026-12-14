// Curvas de nivel, general y de atributos. `curva` es 'general' o 'atributo'.
import { CONFIG } from './config.js';
import { totales, xpFija } from './xp.js';

// XP acumulada necesaria para llegar a un nivel.
export function xpParaNivel(nivel, curva = 'general') {
  const { base, exponente } = CONFIG.niveles[curva];
  return Math.round(base * (nivel - 1) ** exponente);
}

export function nivelDeXp(xp, curva = 'general') {
  let nivel = 1;
  while (xp >= xpParaNivel(nivel + 1, curva)) nivel++;
  return nivel;
}

// Datos de la barra de nivel.
export function progreso(xp, curva = 'general') {
  const nivel = nivelDeXp(xp, curva);
  const desde = xpParaNivel(nivel, curva);
  const hasta = xpParaNivel(nivel + 1, curva);
  return { nivel, desde, hasta, falta: hasta - xp, fraccion: (xp - desde) / (hasta - desde) };
}

// XP de regalo al llegar a un nivel: una parte de lo que cuesta el siguiente.
export const regaloDeNivel = (nivel) =>
  Math.round((xpParaNivel(nivel + 1) - xpParaNivel(nivel)) * CONFIG.niveles.regalo);

// Un regalo por cada nivel general que se sube, incluido el que provoque otro regalo.
export function regalosAlSubir(xpAntes, xpGanada) {
  const regalos = [];
  let nivel = nivelDeXp(xpAntes);
  let xp = xpAntes + xpGanada;
  while (nivelDeXp(xp) > nivel) {
    nivel++;
    const regalo = regaloDeNivel(nivel);
    regalos.push({ nivel, xp: regalo });
    xp += regalo;
  }
  return regalos;
}

// Eventos de regalo por los niveles que hacen subir los eventos `nuevos`, y el nivel
// al que se llega (null si no se sube).
export function eventosDeRegalo(eventos, nuevos, { id, fecha }) {
  const antes = totales(eventos).general;
  const regalos = regalosAlSubir(antes, totales(nuevos).general).map(({ nivel, xp }) => ({
    id: `${id}:regalo-${nivel}`, fecha, tipo: `regalo-${nivel}`, ...xpFija(xp),
  }));
  const xp = antes + totales([...nuevos, ...regalos]).general;
  return { regalos, nivel: regalos.length > 0 ? nivelDeXp(xp) : null };
}
