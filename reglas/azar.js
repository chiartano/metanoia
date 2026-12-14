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
