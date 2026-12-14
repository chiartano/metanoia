// Lo que el usuario tiene: tickets, fragmentos y títulos. Los trofeos salen de los jefes.
import { CONFIG } from './config.js';

const INVENTARIO_VACIO = { id: 'inventario', tickets: 0, fragmentos: 0, titulos: [], titulo_activo: null };

export const inventarioDe = (guardado) => ({ ...INVENTARIO_VACIO, ...guardado });

export function validarTentacion(tentacion) {
  const { precio_maximo } = CONFIG.tentaciones;
  const { nombre, precio_tickets: precio } = tentacion;
  if (!nombre) throw new Error('La tentación necesita un nombre.');
  if (!Number.isInteger(precio) || precio < 1 || precio > precio_maximo) {
    throw new RangeError(`El precio va de 1 a ${precio_maximo} tickets.`);
  }
  return tentacion;
}

export const precioSugerido = () => CONFIG.tentaciones.precio_sugerido;
export const cabeOtraTentacion = (tentaciones) => tentaciones.length < CONFIG.tentaciones.maximo;

// Guarda el nombre y el precio de ese momento: cambiarlos después no altera lo canjeado.
export function canjear(tentacion, guardado, { id, fecha }) {
  const inventario = inventarioDe(guardado);
  const tickets = tentacion.precio_tickets;
  if (inventario.tickets < tickets) throw new RangeError('No alcanzan los tickets.');
  return {
    inventario: [{ ...inventario, tickets: inventario.tickets - tickets }],
    canjes: [{ id, tentacion_id: tentacion.id, nombre: tentacion.nombre, fecha, tickets }],
  };
}
