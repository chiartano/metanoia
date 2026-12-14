// De a una operación: así dos toques o dos avisos seguidos no cobran dos veces. Si hubiera
// otra ventana abierta, el id fijo de cada evento hace fallar el segundo cobro entero.
let cola = Promise.resolve();

export const enFila = (trabajo) => {
  const resultado = cola.then(trabajo);
  cola = resultado.catch(() => {});
  return resultado;
};
