// Guardar y leer misiones y jefes. Nada de lo que hay aquí da XP.
import { repartirVida } from '../reglas/jefes.js';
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

export const nuevoJefe = ({ titulo, atributo, golpes, disparador }, hoy) => {
  const vida = repartirVida(golpes.map(() => 1));
  return {
    id: crypto.randomUUID(),
    titulo,
    atributo,
    dificultad: 'dura',
    golpes: golpes.map((t, i) => ({ id: crypto.randomUUID(), titulo: t, hp: vida[i], hecho_en: null })),
    disparador,
    vence: null,
    creado: hoy,
    derrotado_en: null,
    apuesta: null,
    testigo: null,
  };
};

export const guardarMisiones = (borradores, hoy) =>
  guardar({ misiones: borradores.map((b) => nuevaMision(b, hoy)) });

export async function cambiarMision(id, cambios) {
  const mision = validarMision({ ...(await leer('misiones', id)), ...cambios });
  await guardar({ misiones: [mision] });
}

export const misionesPendientes = async () =>
  (await todos('misiones')).filter((m) => m.estado === 'pendiente');
