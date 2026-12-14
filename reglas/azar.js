// `azar` es una función que devuelve un número en [0, 1). En la app es Math.random;
// en las pruebas, un generador fijo.

// Elige un elemento con probabilidad proporcional a su peso.
export function elegirPonderado(elementos, pesoDe, azar = Math.random) {
  const pesos = elementos.map(pesoDe);
  let punto = azar() * pesos.reduce((suma, peso) => suma + peso, 0);
  for (let i = 0; i < elementos.length; i++) {
    punto -= pesos[i];
    if (punto < 0) return elementos[i];
  }
  return elementos.at(-1); // Solo se llega aquí por redondeo.
}

// Generador con semilla (mulberry32): la misma semilla produce siempre la misma serie.
export function semilla(n) {
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
