// La cuenta de lo ganado, igual para el botín y el rescate.
import { el } from './ui.js';

const PAGO = {
  inicio: 'Por empezar',
  sesion: 'Tiempo cumplido',
  mision: 'Misión terminada',
  golpe: 'Golpe al jefe',
  rescate: 'Misión de rescate',
  botin: 'Botín',
};
const nombrePago = (tipo) => PAGO[tipo] ?? `Regalo por llegar al nivel ${tipo.split('-')[1]}`;

const fila = (nombre, valor, clase) => el('div', { class: clase }, el('dt', {}, nombre), el('dd', {}, valor));

export function cuenta({ pagos, tickets = 0, fragmentos = 0, escudo = false }) {
  const total = pagos.reduce((suma, p) => suma + p.xp, 0);
  return el('dl', { class: 'cuenta' },
    ...pagos.map(({ tipo, xp }) => fila(nombrePago(tipo), `+${xp} XP`)),
    tickets > 0 && fila(tickets === 1 ? 'Ticket' : 'Tickets', `+${tickets}`),
    fragmentos > 0 && fila('Fragmento de título', `+${fragmentos}`),
    escudo && fila('Escudo para tu racha', '+1'),
    pagos.length > 1 && fila('Total', `+${total} XP`, 'cuenta-total'));
}
