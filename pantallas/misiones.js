// Cómo se describe una misión con palabras.
import { NOMBRE_ATRIBUTO, NOMBRE_DIFICULTAD } from './campos.js';

function diasEnPalabras(dias) {
  if (dias === 0) return 'de hoy';
  return dias === 1 ? '1 día pendiente' : `${dias} días pendiente`;
}

export const describir = ({ atributo, dificultad, diasPendiente }) =>
  [NOMBRE_ATRIBUTO[atributo], NOMBRE_DIFICULTAD[dificultad].toLowerCase(), diasEnPalabras(diasPendiente)].join(', ');
