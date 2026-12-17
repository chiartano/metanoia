// El cierre de la noche: qué hiciste, qué quedó y qué va primero mañana.
// Lo primero de mañana se escribe como un paso concreto de 5 minutos, y eso es lo que
// trae el aviso de la mañana y lo primero que pide el zorro en el recibidor.
import { sumarDias } from './fecha.js';

// Pasos de 5 minutos: un verbo y algo físico. «…» espera el nombre del cliente o la obra.
export const PASOS = [
  'Abrir la cotización de … y anotar las medidas',
  'Abrir el chat de … y escribir la primera frase',
  'Llamar a … para confirmar la fecha',
  'Escribirle al proveedor para pedir el material de …',
  'Abrir el plano de … y poner las medidas generales',
  'Buscar el saldo de … y escribir el mensaje de cobro',
  'Poner la herramienta para … junto a la puerta',
];

export const nuevoCierre = ({ fecha, opcion, primer_paso, hechas = [], quedaron = [] }, ahora) => ({
  fecha,
  para: sumarDias(fecha, 1),
  opcion_id: opcion.id,
  titulo: opcion.titulo,
  atributo: opcion.atributo,
  primer_paso: primer_paso.trim(),
  hechas,
  quedaron,
  cerrado_en: ahora.toISOString(),
});

const normal = (texto) => texto.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

// Un paso concreto tiene al menos tres palabras, no deja «…» sin llenar y no es solo el
// nombre de la tarea. Devuelve null si sirve, o lo que le falta.
export function revisarPaso(paso, titulo = '') {
  const texto = paso.trim();
  if (texto.includes('…')) return 'Cambia «…» por el nombre del cliente o de la obra.';
  if (normal(texto).split(' ').filter(Boolean).length < 3) return 'Escríbelo como acción: un verbo y algo que se pueda tocar.';
  if (titulo && normal(texto) === normal(titulo)) return 'Ese es el nombre de la tarea. ¿Qué es lo primero que harías con las manos?';
  return null;
}

// Lo que se eligió anoche para hoy, si esa tarea sigue pendiente.
export function primeroDeHoy(cierre, opciones, hoy) {
  if (!cierre || cierre.para !== hoy) return null;
  const opcion = opciones.find((o) => o.id === cierre.opcion_id);
  return opcion ? { opcion, primer_paso: cierre.primer_paso } : null;
}

// Sin cierre: el primer paso de la tarea del negocio que lleva más tiempo pendiente.
export function primeroSinCierre(opciones) {
  const delNegocio = opciones.filter((o) => o.atributo === 'negocio')
    .toSorted((a, b) => (b.diasPendiente ?? 0) - (a.diasPendiente ?? 0));
  const [opcion] = delNegocio;
  return opcion ? { opcion, primer_paso: opcion.primer_paso || null } : null;
}

// Lo que dice el aviso: el paso, o el nombre de la tarea si no hay paso.
export const textoDelPrimero = (primero) => {
  if (!primero) return null;
  if (!primero.primer_paso) return `«${primero.opcion.titulo}»`;
  const paso = primero.primer_paso.replace(/[.\s]+$/, '');
  return paso.charAt(0).toLowerCase() + paso.slice(1);
};
