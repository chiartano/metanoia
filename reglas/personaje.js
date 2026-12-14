// El personaje: cómo crece, qué pide y cuándo pregunta por qué se evita algo.
//
// `catalogo` es datos/personaje.json. Aquí no hay nombres, textos ni imágenes: cambiar
// cómo se ve el personaje es editar ese archivo.
import { CONFIG } from './config.js';
import { diasEntre, sumarDias } from './fecha.js';
import { ATRIBUTOS, lunesDe } from './misiones.js';
import { nivelDeXp } from './niveles.js';
import { candidatas } from './seleccion.js';
import { totales } from './xp.js';

// ---- Crecer ----

export function etapaDe(nivel) {
  const { etapas, niveles_por_etapa } = CONFIG.personaje;
  return Math.min(1 + Math.floor(nivel / niveles_por_etapa), etapas);
}

// Nivel de la próxima etapa, o null si ya llegó a la última.
export const nivelProximaEtapa = (etapa) =>
  (etapa < CONFIG.personaje.etapas ? etapa * CONFIG.personaje.niveles_por_etapa : null);

const PRIMER_DIA = { nivel: 1, etapa: 1 };
const alPrincipio = () => Object.fromEntries(ATRIBUTOS.map((a) => [a, { ...PRIMER_DIA }]));

export const personajeDe = (guardado, { color, iniciado_en = null }) => ({
  id: 'personaje',
  color_ropa: color,
  atributos: alPrincipio(),
  detalles: [],
  captura_dia_1: { fecha: iniciado_en, color_ropa: color },
  conversacion_en: null, // Último día en que preguntó.
  ...guardado,
});

export const elPrimerDia = ({ captura_dia_1 }) => ({
  color_ropa: captura_dia_1.color_ropa, atributos: alPrincipio(), detalles: [],
});

// Pone al día nivel, etapa y detalles. Nada baja, aunque después cambien la curva de
// niveles o el catálogo: se guarda lo más alto que alcanzó.
// `medidas`: { jefes: [atributo de cada jefe derrotado] }.
export function crecer(personaje, eventos, catalogo, { jefes = [] } = {}) {
  const xp = totales(eventos).atributos;
  const novedades = [];
  const atributos = {};
  const detalles = [...personaje.detalles];
  for (const atributo of ATRIBUTOS) {
    const antes = personaje.atributos[atributo] ?? PRIMER_DIA;
    const nivel = Math.max(antes.nivel, nivelDeXp(xp[atributo] ?? 0, 'atributo'));
    const etapa = Math.max(antes.etapa, etapaDe(nivel));
    atributos[atributo] = { nivel, etapa };
    if (etapa > antes.etapa) novedades.push({ tipo: 'etapa', atributo, etapa });
    for (const detalle of catalogo.atributos[atributo].detalles) {
      const cumple = detalle.nivel <= nivel && (detalle.requiere !== 'jefe' || jefes.includes(atributo));
      if (!cumple || detalles.includes(detalle.id)) continue;
      detalles.push(detalle.id);
      novedades.push({ tipo: 'detalle', atributo, detalle });
    }
  }
  return { personaje: { ...personaje, atributos, detalles }, novedades };
}

// ---- Cómo se ve ----

// Lo que no está aprobado en su ficha se ve con su imagen provisional.
const imagenDe = ({ aprobada }, pieza) => (aprobada && pieza.imagen) || pieza.provisional;
const conExpresion = (ruta, expresion) => ruta.replace('{expresion}', expresion);

const ATRIBUTO_DEL_CUERPO = 'cuerpo';

// Las piezas por capa: 'fondo' va detrás, 'cuerpo' se mueve con él y 'frente' va delante.
// Cada una es { es, imagen, respaldo, x, y, ancho }, en las unidades del lienzo del cuerpo.
// `respaldo` es la provisional, por si falta el archivo de la imagen aprobada.
export function capasDe(catalogo, { atributos, detalles }, expresion) {
  const capas = { fondo: [], cuerpo: [], frente: [] };
  const agregar = (ficha, pieza, es) => capas[pieza.capa].push({
    es, imagen: imagenDe(ficha, pieza), respaldo: pieza.provisional, x: pieza.x, y: pieza.y, ancho: pieza.ancho,
  });
  for (const atributo of ATRIBUTOS) {
    const ficha = catalogo.atributos[atributo];
    const { nivel, etapa } = atributos[atributo] ?? PRIMER_DIA;
    const actual = ficha.etapas[etapa - 1];
    if (atributo === ATRIBUTO_DEL_CUERPO) {
      capas.cuerpo.unshift({
        es: 'figura',
        imagen: conExpresion(imagenDe(ficha, actual), expresion),
        respaldo: conExpresion(actual.provisional, expresion),
        x: 0, y: 0, ancho: catalogo.lienzo.ancho,
      });
    } else if (nivel > 1) {
      agregar(ficha, actual, atributo); // Los demás aparecen en la escena desde su nivel 2.
    }
    for (const detalle of ficha.detalles) {
      if (detalle.tipo === 'objeto' && detalles.includes(detalle.id)) agregar(ficha, detalle, detalle.id);
    }
  }
  return capas;
}

// Los gestos que ya tiene, para moverlo.
export const gestosDe = (catalogo, { detalles }) => ATRIBUTOS
  .flatMap((a) => catalogo.atributos[a].detalles)
  .filter((d) => d.tipo === 'gesto' && detalles.includes(d.id))
  .map((d) => d.gesto);

// ---- Días sin empezar ----

// Todo inicio y todo rescate deja XP en su atributo; los regalos y el botín, en ninguno.
const ultimaVez = (eventos, atributo) => eventos
  .filter((e) => (atributo ? e.atributo === atributo : e.atributo))
  .reduce((ultima, e) => (e.fecha > ultima ? e.fecha : ultima), '');

// Días completos sin empezar, sin contar hoy ni la última vez. Solo cuenta desde que hay
// algo pendiente: no se evita lo que no existe.
function diasSinInicio({ eventos, opciones, desde, hoy }, atributo) {
  const suyas = opciones.filter((o) => !atributo || o.atributo === atributo);
  const antigua = Math.max(0, ...suyas.map((o) => o.diasPendiente));
  const pendiente = suyas.length > 0 ? sumarDias(hoy, -antigua) : '';
  const desdeCuando = [ultimaVez(eventos, atributo), pendiente, desde ?? hoy].toSorted().at(-1);
  return Math.max(0, diasEntre(desdeCuando, hoy) - 1);
}

// Lo más evitado de una lista de opciones.
const masEvitada = (opciones) => candidatas(opciones)[0] ?? null;

// Los atributos con algo pendiente, del que más falta hace al que menos. El foco va
// primero, pero solo mientras lleve algún día sin atención.
function porAtencion(contexto, atributos) {
  const { foco = [] } = contexto;
  return atributos
    .map((atributo) => ({
      atributo,
      dias: diasSinInicio(contexto, atributo),
      opcion: masEvitada(contexto.opciones.filter((o) => o.atributo === atributo)),
    }))
    .toSorted((a, b) => (b.dias > 0) - (a.dias > 0)
      || foco.includes(b.atributo) - foco.includes(a.atributo)
      || b.dias - a.dias
      || (b.opcion?.diasPendiente ?? -1) - (a.opcion?.diasPendiente ?? -1));
}

const conPendientes = ({ opciones }) => ATRIBUTOS.filter((a) => opciones.some((o) => o.atributo === a));

// ---- Pedidos ----

const llenar = (texto, datos) => texto.replace(/\{(\w+)\}/g, (_, clave) => datos[clave] ?? '');

// Un texto distinto cada día, pero el mismo durante todo el día.
const delDia = (lista, hoy) => lista[(diasEntre('2026-01-01', hoy) % lista.length + lista.length) % lista.length];

// Las frases de una ficha sin aprobar no se usan: hablan las provisionales.
const frasesDe = (catalogo, atributo) => {
  const { aprobada, frases } = catalogo.atributos[atributo];
  return { ...catalogo.frases, ...catalogo.frases_por_atributo[atributo], ...(aprobada ? frases : {}) };
};

// Un solo pedido. Si el atributo no tiene nada pendiente, trae una misión fácil que se
// crea al tocarlo. `contexto`: { eventos, opciones, foco, desde, hoy }; `desde` es el día en
// que el usuario empezó a usar la app.
export function pedidoDe(catalogo, contexto) {
  const { hoy, foco = [] } = contexto;
  const atributos = [...new Set([...conPendientes(contexto), ...foco])];
  const [elegido] = porAtencion(contexto, atributos);
  if (!elegido) return null;
  const { atributo, opcion } = elegido;
  const frases = frasesDe(catalogo, atributo);
  if (opcion) {
    const plantilla = delDia(opcion.esGolpe ? frases.pedir_golpe : frases.pedir, hoy);
    return { atributo, opcion, texto: llenar(plantilla, { mision: opcion.titulo, jefe: opcion.jefe?.titulo }) };
  }
  const { texto, mision } = delDia(frases.proponer, hoy);
  return { atributo, opcion: null, texto, mision };
}

// ---- Conversación de evitación ----

// Se abre con varios días sin un inicio en un atributo, o con menos si no hay ninguno.
// Pregunta una vez al día y solo antes del primer inicio de hoy.
// Devuelve { atributo, dias, total, opcion } o null.
export function conversacionDe(contexto, { conversacion_en }) {
  const { eventos, hoy } = contexto;
  const { dias_sin_inicio_atributo, dias_sin_inicio_total } = CONFIG.personaje;
  if (conversacion_en === hoy || ultimaVez(eventos) === hoy) return null;

  const atributos = porAtencion(contexto, conPendientes(contexto));
  if (atributos.length === 0) return null;
  const callado = atributos.find((a) => a.dias >= dias_sin_inicio_atributo);
  if (callado) return { ...callado, total: false };
  const dias = diasSinInicio(contexto);
  return dias >= dias_sin_inicio_total ? { ...atributos[0], dias, total: true } : null;
}

// A quien regresa no se le cuentan los días.
export function preguntaDe(catalogo, { atributo, dias, total }, { regreso = false } = {}) {
  const frases = frasesDe(catalogo, atributo);
  if (regreso) return frases.preguntar_regreso;
  return llenar(total ? frases.preguntar_total : frases.preguntar, { dias });
}

// Una respuesta por día: si cambia de idea, reemplaza la anterior.
export const nuevaEvitacion = ({ atributo, dias }, razon, hoy) => ({
  id: `evitacion:${hoy}`, fecha: hoy, atributo, dias_sin_inicio: dias, razon, sesion_reintento_id: null,
});

// «Por qué evito»: cuántas veces apareció cada razón en cada atributo, de mayor a menor.
export function porQueEvito(evitaciones, hoy) {
  const desde = sumarDias(lunesDe(hoy), 7 * (1 - CONFIG.personaje.semanas_de_razones));
  const recientes = evitaciones.filter((e) => e.fecha >= desde);
  const contar = (filtro) => recientes.filter(filtro).length;
  const atributos = ATRIBUTOS.filter((a) => contar((e) => e.atributo === a) > 0);
  const razones = [...new Set(recientes.map((e) => e.razon))]
    .map((razon) => ({
      razon,
      total: contar((e) => e.razon === razon),
      veces: atributos.map((a) => contar((e) => e.razon === razon && e.atributo === a)),
    }))
    .toSorted((a, b) => b.total - a.total);
  return { total: recientes.length, atributos, razones };
}

// ---- Ánimo ----

// Un solo inicio lo pone contento. Nunca está bravo ni decepcionado.
export function animoDe(contexto, { ocupado = false, pide = false } = {}) {
  if (ocupado) return 'concentrado';
  if (ultimaVez(contexto.eventos) === contexto.hoy) return 'contento';
  if (diasSinInicio(contexto) >= CONFIG.personaje.dias_sin_inicio_total) return 'cansado';
  return pide ? 'pidiendo' : 'neutral';
}
