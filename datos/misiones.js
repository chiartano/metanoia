// Guardar y leer misiones. Nada de lo que hay aquí da XP.
import { validarMision } from '../reglas/misiones.js';
import { guardar, leer, todos } from './db.js';

// Arma el registro completo a partir de lo que escribió el usuario.
export const nuevaMision = (borrador, hoy) => validarMision({
  id: crypto.randomUUID(),
  titulo: borrador.titulo,
  atributo: borrador.atributo,
  dificultad: borrador.dificultad,
  primer_paso: borrador.primer_paso ?? '',
  disparador: borrador.disparador ?? null,
  creada: hoy,
  vence: borrador.vence ?? null,
  estado: 'pendiente',
  veces_pospuesta: 0,
  jefe_id: null,
});

export async function guardarMisiones(borradores, hoy) {
  const misiones = borradores.map((b) => nuevaMision(b, hoy));
  await guardar({ misiones });
  return misiones;
}

export async function cambiarMision(id, cambios) {
  const mision = validarMision({ ...(await leer('misiones', id)), ...cambios });
  await guardar({ misiones: [mision] });
}

export const misionesPendientes = async () =>
  (await todos('misiones')).filter((m) => m.estado === 'pendiente');
