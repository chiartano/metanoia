// Elección ponderada de la mazmorra.
// Cada opción es { id, dificultad, atributo, diasPendiente, esGolpe }.
import { elegirPonderado } from './azar.js';
import { CONFIG } from './config.js';
import { multiplicadorEvitacion } from './xp.js';

export function pesoDe({ dificultad, atributo, diasPendiente, esGolpe = false }, foco = []) {
  const { dificultad: pesos, golpe, foco: porFoco } = CONFIG.seleccion;
  return pesos[dificultad]
    * multiplicadorEvitacion(diasPendiente)
    * (esGolpe ? golpe : 1)
    * (foco.includes(atributo) ? porFoco : 1);
}

// Las de mayor peso, de mayor a menor.
export const candidatas = (opciones, foco = []) => opciones
  .toSorted((a, b) => pesoDe(b, foco) - pesoDe(a, foco))
  .slice(0, CONFIG.seleccion.candidatas);

// `rechazada` es el id de la misión que el usuario cambió. Solo se repite si no hay otra.
export function elegirMision(opciones, { foco = [], rechazada = null, azar = Math.random } = {}) {
  const otras = opciones.filter((o) => o.id !== rechazada);
  const posibles = candidatas(otras.length > 0 ? otras : opciones, foco);
  if (posibles.length === 0) return null;
  return elegirPonderado(posibles, (o) => pesoDe(o, foco), azar);
}
