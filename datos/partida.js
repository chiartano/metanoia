// Guarda la partida en curso, cobra lo ganado y lleva la cuenta de los días.
// Las reglas están en reglas/partida.js, reglas/rescate.js y reglas/racha.js.
import { fechaDeJuego } from '../reglas/fecha.js';
import { estaVivo, opcionDeJefe, opcionDeMision } from '../reglas/misiones.js';
import { cobrarInicio, enCurso, estadoDe, nuevaSesion, salir, terminar } from '../reglas/partida.js';
import { cerrarDias } from '../reglas/racha.js';
import { rescatar } from '../reglas/rescate.js';
import { guardar, leer, todos } from './db.js';
import { enFila } from './fila.js';
import { misionesPendientes } from './misiones.js';
import { leerPerfil } from './perfil.js';

// Todo lo que se puede jugar: misiones pendientes y el siguiente golpe de cada jefe.
export async function opcionesParaEntrar(hoy) {
  const [misiones, jefes] = await Promise.all([misionesPendientes(), todos('jefes')]);
  return [
    ...misiones.map((m) => ({ ...opcionDeMision(m, hoy), primer_paso: m.primer_paso, disparador: m.disparador })),
    ...jefes.filter(estaVivo)
      .map((j) => ({ ...opcionDeJefe(j, hoy), disparador: j.disparador, jefe: j })),
  ];
}

export const buscarEnCurso = async () => (await todos('sesiones')).find(enCurso) ?? null;

async function contextoDe(sesion) {
  const [eventos, dias, sesiones, inventario, perfil, jefe, mision] = await Promise.all([
    todos('eventos_xp'), todos('dias'), todos('sesiones'), leer('inventario', 'inventario'), leerPerfil(),
    sesion.jefe_id ? leer('jefes', sesion.jefe_id) : undefined,
    sesion.mision_id ? leer('misiones', sesion.mision_id) : undefined,
  ]);
  return { eventos, dias, sesiones, inventario, jefe, mision, hardcore: perfil.hardcore, azar: Math.random };
}

// Si ya pasaron los minutos libres, cobra el inicio antes de devolver la partida.
async function ponerAlDia(ahora) {
  const sesion = await buscarEnCurso();
  if (!sesion || sesion.resultado || estadoDe(sesion, ahora).fase === 'libre') return sesion;
  const cambios = cobrarInicio(sesion, await contextoDe(sesion), ahora);
  await guardar(cambios);
  return cambios.sesiones[0];
}

export const partidaActual = (ahora = new Date()) => enFila(() => ponerAlDia(ahora));

// Al abrir la app: cobra lo pendiente y cierra los días que terminaron, con sus escudos.
// El día de una partida por cobrar sigue abierto, porque todavía se puede ganar.
export const abrirDia = (ahora = new Date()) => enFila(async () => {
  const partida = await ponerAlDia(ahora);
  const [dias, { hardcore }] = await Promise.all([todos('dias'), leerPerfil()]);
  const abierto = partida && !partida.resultado ? partida.fecha : fechaDeJuego(ahora);
  const cerrados = cerrarDias(dias, abierto, hardcore.racha_cero);
  if (cerrados.length > 0) await guardar({ dias: cerrados });
  return { partida, dias: [...dias, ...cerrados] };
});

export const rescatarHoy = (rescate) => enFila(async () => {
  const [eventos, dias, { hardcore }] = await Promise.all([todos('eventos_xp'), todos('dias'), leerPerfil()]);
  const { cambios, logro } = rescatar(rescate, { eventos, dias, hardcore }, new Date());
  await guardar(cambios);
  return logro;
});

// Si ya había una partida en curso, se sigue con esa. `evitacion` es la respuesta de la
// conversación que llevó a entrar, para saber en qué terminó.
export const iniciarPartida = ({ opcion, emocion, minutos, evitacion }) => enFila(async () => {
  const abierta = await buscarEnCurso();
  if (abierta) return abierta;
  const sesion = nuevaSesion({ id: crypto.randomUUID(), opcion, emocion, minutos }, new Date());
  await guardar({
    sesiones: [sesion],
    ...(evitacion && { evitaciones: [{ ...evitacion, sesion_reintento_id: sesion.id }] }),
  });
  return sesion;
});

// `resultado`: 'hecho' o 'avance'.
// `ahora` es otra hora solo al cerrar una sesión olvidada: se cierra en el último toque.
export const terminarPartida = (resultado, ahora = new Date()) => enFila(async () => {
  const sesion = await ponerAlDia(ahora);
  if (!sesion) return;
  await guardar(terminar(sesion, resultado, await contextoDe(sesion), ahora));
});

export const confirmarQueSigue = () => enFila(async () => {
  const sesion = await buscarEnCurso();
  if (!sesion) return null;
  const sigue = { ...sesion, sigue_en: new Date().toISOString() };
  await guardar({ sesiones: [sigue] });
  return sigue;
});

// Pasar el cronómetro a cuenta atrás: desde aquí hay meta, aviso y vibración al cumplirla.
export const cambiarLimite = (minutos) => enFila(async () => {
  const sesion = await buscarEnCurso();
  if (!sesion) return null;
  const nueva = { ...sesion, minutos_plan: minutos, cronometro: false };
  await guardar({ sesiones: [nueva] });
  return nueva;
});

// La respuesta a «Me cuesta», para la revisión de los domingos.
export const anotarEmocion = (emocion) => enFila(async () => {
  const sesion = await buscarEnCurso();
  if (sesion) await guardar({ sesiones: [{ ...sesion, emocion }] });
});

// Todo el tiempo construido, en minutos. Solo sube.
export async function minutosTotales() {
  return (await todos('sesiones'))
    .filter((s) => s.fin && s.resultado && s.resultado !== 'salida_libre')
    .reduce((total, s) => total + s.minutos, 0);
}

export const salirDePartida = () => enFila(async () => {
  const ahora = new Date();
  const sesion = await ponerAlDia(ahora);
  if (!sesion) return null;
  const cerrada = salir(sesion, ahora);
  await guardar({ sesiones: [cerrada] });
  return cerrada;
});

// ---- Botín por mostrar ----

export async function botinPendiente() {
  const conBotin = (await todos('sesiones')).filter((s) => s.recompensas?.some((r) => !r.vista));
  const sesion = conBotin.toSorted((a, b) => (a.inicio < b.inicio ? 1 : -1))[0];
  return sesion ? { sesion, recompensas: sesion.recompensas.filter((r) => !r.vista) } : null;
}

export const marcarBotinVisto = (id) => enFila(async () => {
  const sesion = await leer('sesiones', id);
  await guardar({ sesiones: [{ ...sesion, recompensas: sesion.recompensas.map((r) => ({ ...r, vista: true })) }] });
});

// Solo cuenta como pospuesta la misión que la mazmorra eligió y el usuario cambió.
export async function posponer(opcion) {
  if (opcion.esGolpe) return;
  const mision = await leer('misiones', opcion.id);
  await guardar({ misiones: [{ ...mision, veces_pospuesta: mision.veces_pospuesta + 1 }] });
}
