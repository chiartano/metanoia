// Curvas de nivel, general y de atributos. `curva` es 'general' o 'atributo'.
import { CONFIG } from './config.js';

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
