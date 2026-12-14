// Guardar y leer jefes. Las reglas están en reglas/jefes.js.
import { fechaDeJuego } from '../reglas/fecha.js';
import { apostar, dividir, propuestasDeJefe, validarJefe } from '../reglas/jefes.js';
import { guardar, leer, todos } from './db.js';
import { enFila } from './fila.js';
import { buscarEnCurso } from './partida.js';

const conId = ({ id = crypto.randomUUID(), titulo, tamano = 'normal' }) => ({ id, titulo, tamano });

// `creado` es desde cuándo se evita: una misión convertida conserva sus días.
export const nuevoJefe = ({ titulo, atributo, dificultad = 'dura', golpes, disparador, vence = null, creado }, hoy) => validarJefe({
  id: crypto.randomUUID(),
  titulo,
  atributo,
  dificultad,
  golpes: dividir(golpes.map(conId)),
  disparador,
  vence,
  creado: creado ?? hoy,
  derrotado_en: null,
  archivado_en: null,
  apuesta: null,
  testigo: null,
});

export class PartidaEnCurso extends Error {}

// Cambiar una tarea a mitad de partida dejaría el golpe o la misión sin dónde anotarse.
async function exigirLibre({ mision_id, jefe_id }) {
  const sesion = await buscarEnCurso();
  if (sesion && ((mision_id && sesion.mision_id === mision_id) || (jefe_id && sesion.jefe_id === jefe_id))) {
    throw new PartidaEnCurso('Termina primero la partida que tienes en curso.');
  }
}

// Con `misionId`, esa misión pasa a ser el jefe y deja la lista.
export const crearJefe = (datos, misionId) => enFila(async () => {
  const hoy = fechaDeJuego(new Date());
  const mision = misionId ? await leer('misiones', misionId) : null;
  if (mision) await exigirLibre({ mision_id: mision.id });
  const jefe = nuevoJefe({ ...datos, creado: mision?.creada }, hoy);
  await guardar({
    jefes: [jefe],
    ...(mision && { misiones: [{ ...mision, estado: 'archivada', jefe_id: jefe.id }] }),
  });
  return jefe.id;
});

export const cambiarJefe = (id, { golpes, ...cambios }) => enFila(async () => {
  await exigirLibre({ jefe_id: id });
  const jefe = await leer('jefes', id);
  await guardar({ jefes: [validarJefe({ ...jefe, ...cambios, golpes: dividir(golpes.map(conId), jefe.golpes) })] });
});

export const archivarJefe = (id) => enFila(async () => {
  await exigirLibre({ jefe_id: id });
  await guardar({ jefes: [{ ...(await leer('jefes', id)), archivado_en: fechaDeJuego(new Date()) }] });
});

export const recuperarJefe = (id) => enFila(async () => {
  await guardar({ jefes: [{ ...(await leer('jefes', id)), archivado_en: null }] });
});

export const apostarPorJefe = (id, tickets) => enFila(async () => {
  const [jefe, inventario] = await Promise.all([leer('jefes', id), leer('inventario', 'inventario')]);
  await guardar(apostar(jefe, tickets, inventario, fechaDeJuego(new Date())));
});

// No se guarda a quién: el contacto se elige en WhatsApp y la app no lo conoce.
export const marcarTestigo = (id) => enFila(async () => {
  await guardar({ jefes: [{ ...(await leer('jefes', id)), testigo: { avisado_en: fechaDeJuego(new Date()) } }] });
});

// ---- Propuestas ----

export const leerPropuestas = async (hoy) => propuestasDeJefe(await todos('misiones'), hoy);

export const descartarPropuesta = (mision) => guardar({ misiones: [{ ...mision, sin_proponer: true }] });
