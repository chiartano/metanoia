// Guardar y leer el cierre de la noche.
import { nuevoCierre, primeroDeHoy, primeroSinCierre, textoDelPrimero } from '../reglas/cierre.js';
import { sumarDias } from '../reglas/fecha.js';
import { validarMision } from '../reglas/misiones.js';
import { guardar, leer } from './db.js';
import { programarDias, traerRespuestas } from './avisos.js';
import { enFila } from './fila.js';
import { opcionesParaEntrar } from './partida.js';

export const leerCierre = (fecha) => leer('cierres', fecha).then((c) => c ?? null);

// Lo que va primero en un día: lo que se eligió la noche anterior o, sin cierre, la tarea
// del negocio que lleva más tiempo pendiente. `opciones`: lo que se puede entrar ese día.
export async function primeroDelDia(fecha, opciones) {
  return primeroDeHoy(await leerCierre(sumarDias(fecha, -1)), opciones, fecha) ?? primeroSinCierre(opciones);
}

// `hechas`: ids de tareas que se marcaron como hechas en la noche.
// El paso de mañana queda también como primer paso de esa tarea, para verlo en el taller.
export const cerrarDia = ({ hoy, opcion, primer_paso, hechas = [], quedaron = [] }) => enFila(async () => {
  const cierre = nuevoCierre({ fecha: hoy, opcion, primer_paso, hechas, quedaron }, new Date());
  const misiones = [];
  // Lo elegido para mañana no puede quedar como hecho esta noche.
  for (const id of hechas.filter((h) => h !== opcion.id)) {
    const mision = await leer('misiones', id);
    if (mision?.estado === 'pendiente') misiones.push(validarMision({ ...mision, estado: 'hecha', hecha_en: hoy }));
  }
  const elegida = opcion.esGolpe ? null : await leer('misiones', opcion.id);
  if (elegida) misiones.push(validarMision({ ...elegida, primer_paso: cierre.primer_paso }));
  await guardar({ cierres: [cierre], ...(misiones.length > 0 && { misiones }) });
  return cierre;
});

// Deja programados los avisos de hoy, mañana y pasado con lo que trae cada mañana.
// Antes trae las respuestas que llegaron por los botones, para saber si hay que bajar.
export async function programarAvisos(hoy, { ganado, opciones = null }) {
  const lista = opciones ?? await opcionesParaEntrar(hoy);
  const esta = await leerCierre(hoy);
  const sinCierre = textoDelPrimero(primeroSinCierre(lista));
  await traerRespuestas();
  await programarDias({
    primeras: [
      textoDelPrimero(await primeroDelDia(hoy, lista)),
      esta ? textoDelPrimero({ opcion: { titulo: esta.titulo }, primer_paso: esta.primer_paso }) : sinCierre,
      sinCierre,
    ],
    ganado,
    cerrado: Boolean(esta),
  });
}
