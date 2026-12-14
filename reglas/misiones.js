// Reglas sobre misiones y jefes como datos: plan obligatorio, opciones para entrar e inicios.
import { diasEntre, sumarDias } from './fecha.js';

export const ATRIBUTOS = ['negocio', 'cuerpo', 'mente', 'creacion', 'vinculos', 'calma'];
export const DIFICULTADES = ['facil', 'media', 'dura'];

// Toda misión dura exige su plan «Cuando ___, entonces ___».
export const exigePlan = (dificultad) => dificultad === 'dura';
export const tienePlan = ({ disparador }) => Boolean(disparador?.cuando && disparador?.entonces);

// Sirve para misiones y jefes: los dos tienen título, atributo, dificultad y plan.
export function validarTarea(tarea, { conPlan }) {
  if (!tarea.titulo) throw new Error('Falta el título.');
  if (!ATRIBUTOS.includes(tarea.atributo)) throw new Error('Falta el atributo.');
  if (!DIFICULTADES.includes(tarea.dificultad)) throw new Error('Falta la dificultad.');
  if (conPlan && !tienePlan(tarea)) throw new Error('Falta su plan.');
  return tarea;
}
export const validarMision = (mision) => validarTarea(mision, { conPlan: exigePlan(mision.dificultad) });

export const diasPendiente = (creada, hoy) => Math.max(0, diasEntre(creada, hoy));

export const opcionDeMision = (mision, hoy) => ({
  id: mision.id,
  titulo: mision.titulo,
  atributo: mision.atributo,
  dificultad: mision.dificultad,
  diasPendiente: diasPendiente(mision.creada, hoy),
  esGolpe: false,
});

// Los golpes van en orden: solo se puede entrar al primero sin hacer.
export function opcionDeJefe(jefe, hoy) {
  const golpe = jefe.golpes.find((g) => !g.hecho_en);
  return golpe && {
    id: golpe.id,
    titulo: golpe.titulo,
    atributo: jefe.atributo,
    dificultad: jefe.dificultad,
    diasPendiente: diasPendiente(jefe.creado, hoy),
    esGolpe: true,
    jefe_id: jefe.id,
  };
}

export const estaVivo = ({ derrotado_en, archivado_en }) => !derrotado_en && !archivado_en;

// De los jefes en pie, el que vence antes; sin fechas, el más antiguo.
export function jefePrincipal(jefes) {
  const orden = (j) => `${j.vence || '9999-99-99'} ${j.creado}`;
  return jefes.filter(estaVivo)
    .reduce((mejor, j) => (!mejor || orden(j) < orden(mejor) ? j : mejor), null);
}

// ---- Métrica única: inicios de tareas evitadas por semana (de lunes a domingo) ----

export function lunesDe(fecha) {
  const dia = new Date(fecha).getUTCDay(); // Domingo es 0.
  return sumarDias(fecha, -((dia + 6) % 7));
}

// Cada sesión guarda si la tarea era evitada en ese momento. Salir dentro de los
// minutos libres no cuenta como inicio.
const esInicioEvitado = (s) => s.evitada && Boolean(s.resultado) && s.resultado !== 'salida_libre';

export const totalIniciosEvitados = (sesiones) => sesiones.filter(esInicioEvitado).length;

// Las últimas `semanas`, de la más antigua a la actual: [{ desde, inicios }].
export function iniciosPorSemana(sesiones, hoy, semanas) {
  const actual = lunesDe(hoy);
  return Array.from({ length: semanas }, (_, i) => {
    const desde = sumarDias(actual, 7 * (i + 1 - semanas));
    const hasta = sumarDias(desde, 7);
    return { desde, inicios: totalIniciosEvitados(sesiones.filter((s) => s.fecha >= desde && s.fecha < hasta)) };
  });
}

export const iniciosEvitados = (sesiones, hoy) => iniciosPorSemana(sesiones, hoy, 1)[0].inicios;
