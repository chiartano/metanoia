// Versión sin IA: cada línea es una misión media y el atributo sale de palabras clave.
// Un asterisco significa «cualquier palabra que empiece así».
const PALABRAS = {
  negocio: 'cliente* cotiza* factur* vend* venta* proveedor* banco* pagar pago* impuesto* contab* contador* dian '
    + 'empresa* negocio* trabajo* jefe reunion* informe* correo* email pedido* cobrar cobro* contrato* inventario* '
    + 'nomina presupuesto* instalacion* declaracion renta',
  cuerpo: 'gimnasio gym correr trotar entren* ejercicio* medic* doctor* odontolog* dentista dieta dormir caminar '
    + 'salud examenes pesas nadar bicicleta fisioterap* vacuna* cita*',
  mente: 'leer libro* estudi* curso* aprend* ingles tesis clase* examen tarea* universidad investig* repasar '
    + 'lectura idioma* matricula*',
  creacion: 'escrib* disen* program* app dibuj* video* codigo pint* grab* crear musica cancion* blog foto* edit* '
    + 'construir pagina web',
  vinculos: 'mama papa llamar amig* novi* espos* famili* hij* cumpleanos visitar herman* regalo* mensaje* abuel* '
    + 'invitar pareja tio tia tios primo prima primos',
  calma: 'medit* ordenar limpiar descansar respirar terapia* psicolog* organizar cuarto casa lavar ropa '
    + 'escritorio closet arregl* cocina',
};

const sinTildes = (texto) => texto.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

const PATRONES = Object.entries(PALABRAS).map(([atributo, palabras]) => [
  atributo,
  palabras.split(' ').map((p) => (p.endsWith('*') ? { raiz: p.slice(0, -1) } : { palabra: p })),
]);

// Gana el atributo con más coincidencias. Sin ninguna, se usa `porDefecto`.
export function adivinarAtributo(texto, porDefecto = 'mente') {
  const palabras = sinTildes(texto).match(/[a-z0-9]+/g) ?? [];
  let mejor = { atributo: porDefecto, puntos: 0 };
  for (const [atributo, patrones] of PATRONES) {
    const puntos = palabras.filter((p) =>
      patrones.some(({ raiz, palabra }) => (raiz ? p.startsWith(raiz) : p === palabra))).length;
    if (puntos > mejor.puntos) mejor = { atributo, puntos };
  }
  return mejor.atributo;
}

const LARGO_TITULO = 120;

// Convierte el texto libre en borradores de misión, uno por línea.
export function textoAMisiones(texto, atributoPorDefecto) {
  return texto.split('\n')
    .map((linea) => linea.replace(/^\s*(?:[-*•·]|\d+[.)])\s+/, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .map((linea) => {
      const titulo = linea[0].toUpperCase() + linea.slice(1, LARGO_TITULO);
      return {
        titulo,
        atributo: adivinarAtributo(titulo, atributoPorDefecto),
        dificultad: 'media',
        primer_paso: '',
        disparador: null,
      };
    });
}

// Golpes para un jefe que el usuario todavía no ha dividido. El primero es el más pequeño.
export const GOLPES_POR_DEFECTO = [
  'Abrir lo necesario y mirar qué falta',
  'Hacer la parte más fácil',
  'Terminar lo que quede',
];
