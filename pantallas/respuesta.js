// Llegada desde un aviso: anota la respuesta y lleva adonde corresponde.
// «Voy» abre el taller con el reloj corriendo; tocar el aviso abre el recibidor.
import { anotarRespuesta } from '../datos/avisos.js';
import { destinoDe, leerRuta } from '../reglas/avisos.js';
import { el } from './ui.js';

export const titulo = 'Respuesta';

export async function mostrar({ id }) {
  const ruta = leerRuta(id);
  if (ruta) await anotarRespuesta(ruta.aviso, ruta.respuesta).catch(() => {});
  location.replace(ruta ? destinoDe(ruta.aviso, ruta.respuesta) : '#hoy');
  return el('div');
}
