// El personaje: cómo crece, qué pide y cuándo pregunta por qué se evita algo.
//
// `catalogo` es datos/personaje.json. Aquí no hay nombres, textos ni imágenes: cambiar
// cómo se ve el personaje es editar ese archivo.
import { primeroDeHoy, textoDelPrimero } from './cierre.js';
import { CONFIG } from './config.js';
import { diasEntre, sumarDias } from './fecha.js';
import { ATRIBUTOS, lunesDe } from './misiones.js';
import { nivelDeXp, xpParaNivel } from './niveles.js';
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
  detalles: [], // Lo que ha ganado, en el orden en que lo ganó.
  puestos: {}, // Lo que eligió ponerse en cada sitio: { sitio: { id, con } }.
  captura_dia_1: { fecha: iniciado_en, color_ropa: color },
  conversacion_en: null, // Último día en que preguntó.
  ...guardado,
});

export const elPrimerDia = ({ captura_dia_1 }) => ({
  color_ropa: captura_dia_1.color_ropa, atributos: alPrincipio(), detalles: [], puestos: {},
});

// Los detalles de cada atributo y los de constancia, que se ganan con días ganados.
export const todosLosDetalles = (catalogo) => [
  ...ATRIBUTOS.flatMap((atributo) => catalogo.atributos[atributo].detalles.map((d) => ({ ...d, atributo }))),
  ...catalogo.constancia.detalles.map((d) => ({ ...d, atributo: 'constancia' })),
];

// Pone al día nivel, etapa y detalles. Nada baja, aunque después cambien la curva de
// niveles o el catálogo: se guarda lo más alto que alcanzó.
// `medidas`: { jefes: [atributo de cada jefe derrotado], dias_ganados }.
// `porNivel` false: los accesorios ya no llegan por nivel ni por días, sino por la tirada
// de cada sesión (reglas/piezas.js). Los gestos siguen llegando por nivel.
export function crecer(personaje, eventos, catalogo, { jefes = [], dias_ganados = 0, porNivel = true } = {}) {
  const xp = totales(eventos).atributos;
  const novedades = [];
  const atributos = {};
  const detalles = [...personaje.detalles];
  for (const atributo of ATRIBUTOS) {
    const antes = personaje.atributos[atributo] ?? PRIMER_DIA;
    const nivel = Math.max(antes.nivel, nivelDeXp(xp[atributo] ?? 0, 'atributo'));
    const etapa = Math.max(antes.etapa, etapaDe(nivel));
    atributos[atributo] = { nivel, etapa };
    // Se anuncia solo la etapa que tiene su propio dibujo.
    if (etapa > antes.etapa && catalogo.atributos[atributo].etapas?.[etapa - 1]) novedades.push({ tipo: 'etapa', atributo, etapa });
  }
  for (const detalle of todosLosDetalles(catalogo)) {
    const { atributo } = detalle;
    const cumple = atributo === 'constancia'
      ? detalle.dias <= dias_ganados
      : detalle.nivel <= atributos[atributo].nivel && (detalle.requiere !== 'jefe' || jefes.includes(atributo));
    if (!cumple || detalles.includes(detalle.id) || (!porNivel && detalle.tipo === 'accesorio')) continue;
    detalles.push(detalle.id);
    novedades.push({ tipo: 'detalle', atributo, detalle });
  }
  return { personaje: { ...personaje, atributos, detalles }, novedades };
}

// ---- Cómo se ve ----

// Los accesorios que ya ganó, del más viejo al más nuevo.
export function accesoriosDe(catalogo, { detalles }) {
  const orden = new Map(detalles.map((id, i) => [id, i]));
  return todosLosDetalles(catalogo)
    .filter((d) => d.tipo === 'accesorio' && orden.has(d.id))
    .toSorted((a, b) => orden.get(a.id) - orden.get(b.id));
}

const delSitio = (catalogo, personaje, sitio) => accesoriosDe(catalogo, personaje).filter((a) => a.sitio === sitio);

// Lo que lleva puesto: uno por sitio. Manda lo más nuevo, salvo que haya elegido otra cosa
// (o nada) después de ganarlo.
export function puestosDe(catalogo, personaje) {
  const puestos = personaje.puestos ?? {};
  const sitios = [...new Set(accesoriosDe(catalogo, personaje).filter((a) => a.sitio).map((a) => a.sitio))];
  return sitios.flatMap((sitio) => {
    const lista = delSitio(catalogo, personaje, sitio);
    const elegido = puestos[sitio];
    if (elegido?.con === lista.length) {
      if (elegido.id === null) return [];
      const cual = lista.find((a) => a.id === elegido.id);
      if (cual) return [cual];
    }
    return [lista.at(-1)];
  });
}

// `id` null deja el sitio vacío.
export function ponerse(catalogo, personaje, sitio, id) {
  const con = delSitio(catalogo, personaje, sitio).length;
  return { ...personaje, puestos: { ...personaje.puestos, [sitio]: { id, con } } };
}

// Lo que se queda en su cuarto, de atrás hacia adelante, con su lugar: { accesorio, x, y, alto }.
// Lo que va sobre un mueble espera en el piso hasta que llega el mueble.
export function cuartoDe(catalogo, personaje) {
  const tiene = accesoriosDe(catalogo, personaje).filter((a) => a.lugar);
  const ids = new Set(tiene.map((a) => a.id));
  return tiene
    .map((accesorio) => {
      const encima = accesorio.sobre && ids.has(accesorio.sobre);
      const [x, y, alto] = encima ? accesorio.encima : accesorio.lugar;
      return { accesorio, x, y, alto, orden: accesorio.lugar[1] + (accesorio.sobre ? 1 : 0) };
    })
    .toSorted((a, b) => a.orden - b.orden)
    .map(({ orden, ...lugar }) => lugar);
}

// Junto a la puerta van solo las cosas más nuevas que caben ahí. Cada una ocupa siempre el
// mismo lugar: la nueva reemplaza a la más vieja.
export function juntoDe(catalogo, personaje) {
  const { junto, escala } = catalogo.puerta;
  const caben = accesoriosDe(catalogo, personaje).filter((a) => a.lugar && !a.cuelga && !a.grande);
  return caben
    .map((accesorio, i) => ({ accesorio, i }))
    .slice(-junto.length)
    .map(({ accesorio, i }) => {
      const [x, y] = junto[i % junto.length];
      return { accesorio, x, y, alto: accesorio.lugar[2] * escala };
    })
    .toSorted((a, b) => a.y - b.y);
}

// El accesorio de un atributo que está más cerca, por la XP que le falta.
// `xp`: la XP de cada atributo. Devuelve { accesorio, atributo, nivel } o null.
export function proximoAccesorio(catalogo, { detalles }, xp) {
  const faltan = todosLosDetalles(catalogo)
    .filter((d) => d.tipo === 'accesorio' && d.atributo !== 'constancia' && !d.requiere && !detalles.includes(d.id))
    .map((accesorio) => ({ accesorio, falta: xpParaNivel(accesorio.nivel, 'atributo') - (xp[accesorio.atributo] ?? 0) }))
    .toSorted((a, b) => a.falta - b.falta);
  if (faltan.length === 0) return null;
  const { accesorio } = faltan[0];
  return { accesorio, atributo: accesorio.atributo, nivel: accesorio.nivel };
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

// Un solo pedido, en el orden de prioridad de config.js: primero el negocio. Lo que ya
// tuvo un inicio hoy pasa al final. Si el negocio no tiene nada anotado, el primer pedido
// es sacarlo de la cabeza (la captura); solo después se proponen misiones del catálogo.
// `contexto`: { eventos, opciones, foco, desde, hoy }; `desde` es el día en que el usuario
// empezó a usar la app.
export function pedidoDe(catalogo, contexto) {
  const { hoy, eventos = [] } = contexto;
  const { prioridad } = CONFIG.personaje;
  const atendidoHoy = (atributo) => ultimaVez(eventos, atributo) === hoy;
  const puesto = (atributo) => (prioridad.includes(atributo) ? prioridad.indexOf(atributo) : prioridad.length);
  const [primero] = prioridad;
  const pendientes = conPendientes(contexto);

  // Lo que se decidió anoche va primero, mientras ese espacio no se haya atendido hoy.
  const anoche = primeroDeHoy(contexto.cierre, contexto.opciones ?? [], hoy);
  if (anoche && !atendidoHoy(anoche.opcion.atributo)) {
    return {
      atributo: anoche.opcion.atributo,
      opcion: { ...anoche.opcion, primer_paso: anoche.primer_paso },
      texto: `Lo primero, como quedamos anoche: ${textoDelPrimero(anoche)}. 5 minutos.`,
    };
  }
  if (!pendientes.includes(primero) && !atendidoHoy(primero)) return proponer(catalogo, primero, hoy);
  const [elegido] = porAtencion(contexto, pendientes)
    .toSorted((a, b) => atendidoHoy(a.atributo) - atendidoHoy(b.atributo) || puesto(a.atributo) - puesto(b.atributo));
  if (!elegido) return null;
  const { atributo, opcion } = elegido;
  const frases = frasesDe(catalogo, atributo);
  const plantilla = delDia(opcion.esGolpe ? frases.pedir_golpe : frases.pedir, hoy);
  return { atributo, opcion, texto: llenar(plantilla, { mision: opcion.titulo, jefe: opcion.jefe?.titulo }) };
}

// Una misión fácil del catálogo, que se crea al aceptarla. Con `captura`, aceptar lleva a
// anotar lo pendiente en lugar de entrar a la mazmorra.
function proponer(catalogo, atributo, hoy) {
  const { texto, mision, captura = false } = delDia(frasesDe(catalogo, atributo).proponer, hoy);
  return { atributo, opcion: null, texto, mision, captura };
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

// ---- Saludo ----

// Saluda al abrir la app y al volver después de un buen rato fuera.
export const saludaAlVolver = (minutosFuera) => minutosFuera >= CONFIG.personaje.minutos_para_saludar;

// ---- Ánimo ----

// Un solo inicio lo pone contento. Nunca está bravo ni decepcionado.
export function animoDe(contexto, { ocupado = false, pide = false } = {}) {
  if (ocupado) return 'concentrado';
  if (ultimaVez(contexto.eventos) === contexto.hoy) return 'contento';
  if (diasSinInicio(contexto) >= CONFIG.personaje.dias_sin_inicio_total) return 'cansado';
  return pide ? 'pidiendo' : 'neutral';
}
