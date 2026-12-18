// La revisión de los domingos: días ganados de la semana, lo que avanzó del negocio y las
// razones de evitación más repetidas. Solo cuenta; no compara con metas.
import { sumarDias } from './fecha.js';
import { lunesDe } from './misiones.js';

const CUENTAN = new Set(['hecho', 'avance', 'abandono']);
const SEMANAS_DE_RAZONES = 4; // Si la semana no tuvo respuestas, se miran las últimas 4.

export function revisionDeSemana({ dias, sesiones, misiones, evitaciones }, hoy) {
  const desde = lunesDe(hoy);
  const hasta = sumarDias(desde, 6);
  const enSemana = (fecha) => fecha >= desde && fecha <= hasta;
  const ganados = new Set(dias.filter((d) => d.ganado).map((d) => d.fecha));
  const semana = Array.from({ length: 7 }, (_, i) => {
    const fecha = sumarDias(desde, i);
    return { fecha, ganado: ganados.has(fecha), futuro: fecha > hoy };
  });

  const suyas = sesiones.filter((s) => s.fin && CUENTAN.has(s.resultado) && enSemana(s.fecha));
  const delNegocio = new Map();
  for (const s of suyas.filter((x) => x.tarea.atributo === 'negocio')) {
    const clave = s.mision_id ?? s.tarea.titulo;
    const antes = delNegocio.get(clave) ?? { titulo: s.tarea.titulo, minutos: 0, veces: 0, hecha: false };
    delNegocio.set(clave, { ...antes, minutos: antes.minutos + s.minutos, veces: antes.veces + 1, hecha: antes.hecha || s.resultado === 'hecho' });
  }
  const hechasAparte = misiones
    .filter((m) => m.atributo === 'negocio' && m.estado === 'hecha' && m.hecha_en && enSemana(m.hecha_en) && !delNegocio.has(m.id))
    .map((m) => ({ titulo: m.titulo, minutos: 0, veces: 0, hecha: true }));

  const contar = (lista) => [...lista.reduce((cuenta, e) => cuenta.set(e.razon, (cuenta.get(e.razon) ?? 0) + 1), new Map())]
    .map(([razon, veces]) => ({ razon, veces }))
    .toSorted((a, b) => b.veces - a.veces)
    .slice(0, 3);
  const conRazon = evitaciones.filter((e) => e.razon && e.razon !== 'bien');
  let razones = contar(conRazon.filter((e) => enSemana(e.fecha)));
  const deEstaSemana = razones.length > 0;
  if (!deEstaSemana) razones = contar(conRazon.filter((e) => e.fecha >= sumarDias(desde, -7 * (SEMANAS_DE_RAZONES - 1)) && e.fecha <= hasta));

  return {
    desde,
    hasta,
    semana,
    dias_ganados: semana.filter((d) => d.ganado).length,
    minutos: suyas.reduce((total, s) => total + s.minutos, 0),
    negocio: [...delNegocio.values(), ...hechasAparte].toSorted((a, b) => b.minutos - a.minutos),
    razones,
    razones_de_la_semana: deEstaSemana,
  };
}
