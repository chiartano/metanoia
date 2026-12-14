// Generadores para las pruebas.

// Devuelve los valores dados, en orden. Falla si se piden más.
export function secuencia(...valores) {
  return () => {
    if (valores.length === 0) throw new Error('La prueba pidió más azar del previsto');
    return valores.shift();
  };
}

// Generador con semilla (mulberry32): siempre produce la misma serie.
export function semilla(n) {
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
