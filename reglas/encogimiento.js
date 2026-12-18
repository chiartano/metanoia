// Detector de encogimiento: si una tarea lleva varios días seguidos con sesiones que se
// quedan en el mínimo (5 o 6 minutos), el zorro pregunta si está muy grande o poco clara.
import { CONFIG } from './config.js';
import { sumarDias } from './fecha.js';

const cuenta = (s) => s.fin && s.resultado && s.resultado !== 'salida_libre';

// Devuelve { mision_id, titulo, atributo } de la tarea encogida, o null.
// Cuenta hasta hoy o hasta ayer: lo de hoy todavía puede crecer.
export function tareaEncogida(sesiones, hoy) {
  const { dias, minutos_max } = CONFIG.encogimiento;
  const porTarea = new Map();
  for (const s of sesiones.filter((x) => x.mision_id && cuenta(x))) {
    const delDia = porTarea.get(s.mision_id) ?? new Map();
    delDia.set(s.fecha, Math.max(delDia.get(s.fecha) ?? 0, s.minutos));
    porTarea.set(s.mision_id, delDia);
  }
  for (const [mision_id, delDia] of porTarea) {
    for (const fin of [hoy, sumarDias(hoy, -1)]) {
      const seguidos = Array.from({ length: dias }, (_, i) => sumarDias(fin, -i));
      if (seguidos.every((f) => delDia.has(f) && delDia.get(f) <= minutos_max)) {
        const ultima = sesiones.filter((s) => s.mision_id === mision_id).at(-1);
        return { mision_id, titulo: ultima.tarea.titulo, atributo: ultima.tarea.atributo };
      }
    }
  }
  return null;
}

// Respuestas a «¿Esta tarea está muy grande o poco clara?».
export const RESPUESTAS_TAREA = [
  { id: 'grande', texto: 'Muy grande', pide: 'Escribe solo el pedacito más pequeño, de 5 minutos.' },
  { id: 'confusa', texto: 'Poco clara', pide: 'Escribe en una línea cómo se vería terminada.' },
  { id: 'bien', texto: 'Está bien así' },
];
