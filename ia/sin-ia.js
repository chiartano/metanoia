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

// Lo que siente el usuario antes de empezar y el primer paso que le sirve.
export const EMOCIONES = [
  { id: 'perdido', texto: 'No sé por dónde empezar', paso: 'Escribe en una línea cómo se vería terminado.' },
  { id: 'miedo', texto: 'Me da ansiedad o miedo', paso: 'Haz solo la parte más fácil durante 5 minutos.' },
  { id: 'aburre', texto: 'Me aburre', paso: 'Pon música o un podcast y trabaja 5 minutos con el temporizador.' },
  { id: 'cansado', texto: 'Estoy cansado', paso: 'Haz la versión de 2 minutos y gana el día.' },
  { id: 'fastidia', texto: 'Me fastidia', paso: 'Haz un borrador feo a propósito durante 5 minutos.' },
];

// Lo que responde cuando el personaje pregunta qué lo frena.
export const PASO_ALGO = 'paso_algo';
export const RAZONES = [...EMOCIONES, { id: PASO_ALGO, texto: 'Pasó algo' }];

// Un primer paso concreto para una tarea que no trae uno: verbo y algo que se toca.
// Sale del verbo con que empieza el título; si no lo reconoce, el paso sigue nombrando la tarea.
const PASOS_POR_VERBO = [
  [/cotiza/, 'Abre una cotización parecida y cámbiale el nombre.'],
  [/^(anotar|registrar|apuntar)/, 'Abre donde los llevas y anota solo el primero.'],
  [/^(enviar|mandar|responder|escribir|contestar|avisar|confirmar)/, 'Abre el chat y escribe solo la primera frase.'],
  [/^(llamar)/, 'Busca el número y marca.'],
  [/^(cobrar)/, 'Busca el valor pendiente y escribe el mensaje de cobro.'],
  [/^(pedir|comprar)/, 'Haz la lista de lo que falta, sin precios.'],
  [/^(hacer el plano|dibujar|plano)/, 'Abre el archivo y pon solo las medidas generales.'],
  [/^(revisar|buscar|mirar)/, 'Ábrelo y mira solo lo primero de la lista.'],
  [/^(ordenar|organizar|limpiar|recoger|despejar)/, 'Empieza por una sola cosa, la más cercana.'],
];
export function pasoParaTarea(titulo) {
  const verbo = PASOS_POR_VERBO.find(([patron]) => patron.test(sinTildes(titulo).trim()));
  return verbo ? verbo[1] : `Abre lo que necesitas para «${titulo}» y haz solo la primera parte.`;
}

export const primerPaso = (emocion) => EMOCIONES.find((e) => e.id === emocion).paso;

// Golpes para un jefe que el usuario todavía no ha dividido. El primero es el más pequeño.
export const GOLPES_POR_DEFECTO = [
  'Abrir lo necesario y mirar qué falta',
  'Hacer la parte más fácil',
  'Terminar lo que quede',
];
