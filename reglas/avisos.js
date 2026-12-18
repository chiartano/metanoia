// Los avisos del zorro: qué llega cada día, con qué botones y qué hace cada respuesta.
// Funciones puras: las usan la app (datos/avisos.js) y el vigilante diario de GitHub
// (herramientas/vigilante.mjs).

export const DIAS_PROGRAMADOS = 3; // ntfy.sh guarda avisos programados hasta 3 días.
export const TOPE_DIARIO = 3;
export const SIN_RESPUESTA_PARA_BAJAR = 3; // Avisos seguidos sin respuesta: baja a 1 al día.
export const ESPERA_RESPUESTA = '71h'; // Una respuesta queda guardada en ntfy casi 3 días.

// Botones de cada aviso: [texto, respuesta, modo]. 'abrir' abre la app; 'anotar' solo
// deja la respuesta en ntfy, sin abrir nada. ntfy permite hasta 3 botones.
export const BOTONES = {
  manana: [['Voy', 'voy', 'abrir'], ['Hoy no puedo', 'no-puedo', 'anotar'], ['Me cuesta', 'cuesta', 'abrir']],
  seguimiento: [['Voy', 'voy', 'abrir'], ['2 minutos', 'dos', 'abrir']],
  noche: [['Cerrar el día', 'cerrar', 'abrir']],
  busqueda: [['Algo pequeño', 'pequeno', 'abrir']],
};

// Adónde lleva cada respuesta que abre la app. 'abrir' es tocar el aviso mismo.
const DESTINOS = { voy: '#mazmorra', cuesta: '#conversacion/cuesta', dos: '#rescate', pequeno: '#rescate', cerrar: '#noche' };
export const destinoDe = (aviso, respuesta) => DESTINOS[respuesta] ?? (tipoDe(aviso) === 'noche' ? '#noche' : '#hoy');

export const tipoDe = (aviso) => aviso.split('-')[0];
export const idDeAviso = (tipo, fecha) => `${tipo}-${fecha}`;

// El enlace de la app que registra la respuesta al abrirse: #respuesta/manana-2026-12-18.voy
export const rutaDeRespuesta = (aviso, respuesta) => `#respuesta/${aviso}.${respuesta}`;
export function leerRuta(id = '') {
  const punto = id.lastIndexOf('.');
  if (punto < 1) return null;
  return { aviso: id.slice(0, punto), respuesta: id.slice(punto + 1) };
}

// Los botones en el formato JSON de ntfy. `app`: dirección base de la app.
export function accionesDe(aviso, { app, servidor, tema }) {
  return (BOTONES[tipoDe(aviso)] ?? []).map(([label, respuesta, modo]) => (modo === 'abrir'
    ? { action: 'view', label, url: new URL(rutaDeRespuesta(aviso, respuesta), app).href, clear: true }
    : {
      action: 'http',
      label,
      url: `${servidor}/${temaDeRespuestas(tema)}`,
      method: 'POST',
      headers: { 'X-Delay': ESPERA_RESPUESTA },
      body: `${aviso}|${respuesta}`,
      clear: true,
    }));
}

export const temaDeRespuestas = (tema) => `${tema}-r`;

// Una línea del tema de respuestas («manana-2026-12-18|no-puedo») a registro.
export function respuestaDe({ id, time, message }) {
  const [aviso, respuesta] = String(message ?? '').split('|');
  if (!aviso || !respuesta || !BOTONES[tipoDe(aviso)]) return null;
  return { id: `ntfy:${id}`, aviso, respuesta, en: new Date(time * 1000).toISOString(), via: 'aviso' };
}

// ---- El plan de los próximos días ----

// `primeras`: lo que trae la mañana de cada día (hoy, mañana, pasado), o null.
// `fechas`: las fechas de esos días. `ganado`, `cerrado`: de hoy.
// `reducido`: tras varios avisos sin respuesta, un solo aviso al día.
// Devuelve { programar: [{ id, tipo, dia }], cancelar: [id] }. Nunca más de 3 por día.
export function planDeAvisos({ fechas, ganado = false, cerrado = false, reducido = false }) {
  const programar = [];
  const cancelar = ['regreso']; // El aviso de regreso de antes ahora es la búsqueda.
  fechas.slice(0, DIAS_PROGRAMADOS).forEach((fecha, dia) => {
    const ultimo = dia === DIAS_PROGRAMADOS - 1;
    // Si para pasado mañana no ha vuelto a abrir la app, el recordatorio se vuelve búsqueda.
    const recordatorio = ultimo ? 'busqueda' : 'seguimiento';
    const quiere = reducido
      ? [ultimo ? 'busqueda' : 'manana']
      : [
        !(dia === 0 && ganado) && 'manana',
        !(dia === 0 && ganado) && recordatorio,
        !(dia === 0 && cerrado) && 'noche',
      ].filter(Boolean);
    for (const tipo of ['manana', 'seguimiento', 'busqueda', 'noche']) {
      const id = idDeAviso(tipo, fecha);
      if (quiere.includes(tipo)) programar.push({ id, tipo, dia });
      else cancelar.push(id);
    }
  });
  return { programar, cancelar };
}

// `enviados`: [{ id, en: ms }] de lo programado; `respuestas`: [{ aviso }].
// Baja si los últimos avisos que ya llegaron no tuvieron ninguna respuesta.
export function debeBajar(enviados, respuestas, ahora) {
  const llegados = enviados.filter((e) => BOTONES[tipoDe(e.id)] && e.en <= ahora)
    .toSorted((a, b) => b.en - a.en)
    .slice(0, SIN_RESPUESTA_PARA_BAJAR);
  if (llegados.length < SIN_RESPUESTA_PARA_BAJAR) return false;
  const contestados = new Set(respuestas.map((r) => r.aviso));
  return llegados.every((e) => !contestados.has(e.id));
}

// El vigilante: si ya no queda ningún aviso por llegar, la app lleva días cerrada y hay
// que buscar al usuario. `mensajes`: lo que devuelve ntfy con poll=1&sched=1.
export const necesitaBusqueda = (mensajes, ahoraSegundos) =>
  !mensajes.some((m) => m.event === 'message' && m.time > ahoraSegundos);
