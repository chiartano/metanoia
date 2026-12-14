// Generadores para las pruebas.

// Devuelve los valores dados, en orden. Falla si se piden más.
export function secuencia(...valores) {
  return () => {
    if (valores.length === 0) throw new Error('La prueba pidió más azar del previsto');
    return valores.shift();
  };
}

export { semilla } from '../reglas/azar.js';
