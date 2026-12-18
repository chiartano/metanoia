// Guarda al personaje y las respuestas de la conversación de evitación.
// Las reglas están en reglas/personaje.js y lo que se ve, en personaje.json.
import { leerCierre } from './cierre.js';
import { sumarDias } from '../reglas/fecha.js';
import { encendido } from '../reglas/config.js';
import { piezasPorGanar, tirarPieza } from '../reglas/piezas.js';
import { crecer, nuevaEvitacion, personajeDe, ponerse, todosLosDetalles } from '../reglas/personaje.js';
import { calcularRacha } from '../reglas/racha.js';
import { guardar, leer, todos } from './db.js';
import { enFila } from './fila.js';
import { opcionesParaEntrar } from './partida.js';
import { leerPerfil } from './perfil.js';

let lectura;

function leerCatalogo() {
  lectura ??= fetch('datos/personaje.json')
    .then((respuesta) => {
      if (!respuesta.ok) throw new Error('No se pudo leer el catálogo del personaje.');
      return respuesta.json();
    })
    .catch((error) => { lectura = undefined; throw error; });
  return lectura;
}

// Lo que hace falta para dibujarlo: { catalogo, personaje }.
export async function leerPersonaje() {
  const [catalogo, guardado, { iniciado_en }] = await Promise.all([leerCatalogo(), leer('personaje', 'personaje'), leerPerfil()]);
  return { catalogo, personaje: personajeDe(guardado, { color: catalogo.ropa.colores[0].id, iniciado_en }) };
}

const cambiar = (cambios) => enFila(async () => {
  const { personaje } = await leerPersonaje();
  await guardar({ personaje: [{ ...personaje, ...cambios }] });
});

export const cambiarColor = (color_ropa) => cambiar({ color_ropa });

// Lo que lleva puesto en un sitio; `id` null lo deja vacío. Devuelve el personaje ya cambiado.
export const cambiarPuesto = (sitio, id) => enFila(async () => {
  const { catalogo, personaje } = await leerPersonaje();
  const nuevo = ponerse(catalogo, personaje, sitio, id);
  await guardar({ personaje: [nuevo] });
  return nuevo;
});

// La pregunta del día ya se hizo, aunque se quede sin respuesta.
export const anotarPregunta = (hoy) => cambiar({ conversacion_en: hoy });

// Una tirada por cada sesión que contó y por cada día ganado sin sesión.
// Las sesiones de antes de que existieran las piezas no tiran: se empieza desde hoy.
function repartirPiezas({ personaje: crecido, novedades }, catalogo, { sesiones, dias }) {
  let personaje = { ...crecido, piezas_desde: crecido.piezas_desde ?? new Date().toISOString(), piezas: crecido.piezas ?? [] };
  const nuevas = [...novedades];
  for (const pendiente of piezasPorGanar({ sesiones, dias, personaje })) {
    const faltan = todosLosDetalles(catalogo).filter((d) => d.tipo === 'accesorio' && !personaje.detalles.includes(d.id));
    const primeraDelDia = !personaje.piezas.some((p) => p.fecha === pendiente.fecha);
    const detalle = tirarPieza(faltan, { atributo: pendiente.atributo, primeraDelDia });
    personaje = {
      ...personaje,
      detalles: detalle ? [...personaje.detalles, detalle.id] : personaje.detalles,
      piezas: [...personaje.piezas, { fuente: pendiente.fuente, fecha: pendiente.fecha, id: detalle?.id ?? null }],
    };
    if (detalle) nuevas.push({ tipo: 'detalle', atributo: detalle.atributo, detalle });
  }
  return { personaje, novedades: nuevas };
}

// Lo pone al día con la XP. `novedades` sale una sola vez: quien llama debe mostrarlas.
export const crecerPersonaje = () => enFila(async () => {
  const [{ catalogo, personaje: antes }, eventos, jefes, dias, sesiones] = await Promise.all([
    leerPersonaje(), todos('eventos_xp'), todos('jefes'), todos('dias'), todos('sesiones'),
  ]);
  const derrotados = jefes.filter((j) => j.derrotado_en).map((j) => j.atributo);
  const { dias_ganados } = calcularRacha(dias);
  const crecido = crecer(antes, eventos, catalogo, { jefes: derrotados, dias_ganados, porNivel: encendido('xp') });
  const { personaje, novedades } = encendido('xp') ? crecido : repartirPiezas(crecido, catalogo, { sesiones, dias });
  if (JSON.stringify(personaje) !== JSON.stringify(antes)) await guardar({ personaje: [personaje] });
  return { catalogo, personaje, novedades };
});

// Lo que necesitan las reglas para saber qué pedir, qué preguntar y cómo se siente.
export async function leerSituacion(hoy) {
  const [eventos, opciones, perfil, cierre] = await Promise.all([
    todos('eventos_xp'), opcionesParaEntrar(hoy), leerPerfil(), leerCierre(sumarDias(hoy, -1)),
  ]);
  return { eventos, opciones, foco: perfil.atributos_foco, desde: perfil.iniciado_en, hoy, cierre };
}

export const responder = (conversacion, razon, hoy) => enFila(async () => {
  const evitacion = nuevaEvitacion(conversacion, razon, hoy);
  await guardar({ evitaciones: [evitacion] });
  return evitacion;
});
