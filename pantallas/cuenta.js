// La cuenta de lo ganado, igual para el botín y el rescate.
import { tituloPorId } from '../reglas/titulos.js';
import { NOMBRE_ATRIBUTO } from './campos.js';
import { el } from './ui.js';

const PAGO = {
  inicio: 'Por empezar',
  sesion: 'Tiempo cumplido',
  mision: 'Misión terminada',
  golpe: 'Golpe al jefe',
  rescate: 'Misión de rescate',
  botin: 'Botín',
  cofre: 'Cofre',
  'botin-inicio': 'Botín que estaba en juego',
  'critico-inicio': 'Crítico que estaba en juego',
};
const nombrePago = (tipo) => PAGO[tipo] ?? `Regalo por llegar al nivel ${tipo.split('-')[1]}`;

const fila = (nombre, valor, clase) => el('div', { class: clase }, el('dt', {}, nombre), el('dd', {}, valor));

export function cuenta({ pagos, tickets = 0, apuesta = 0, fragmentos = 0, escudo = false }) {
  const total = pagos.reduce((suma, p) => suma + p.xp, 0);
  return el('dl', { class: 'cuenta' },
    ...pagos.map(({ tipo, xp }) => fila(nombrePago(tipo), `+${xp} XP`)),
    tickets > 0 && fila(tickets === 1 ? 'Ticket' : 'Tickets', `+${tickets}`),
    apuesta > 0 && fila('Tickets por tu apuesta', `+${apuesta}`),
    fragmentos > 0 && fila('Fragmento de título', `+${fragmentos}`),
    escudo && fila('Escudo para tu racha', '+1'),
    pagos.length > 1 && fila('Total', `+${total} XP`, 'cuenta-total'));
}

const NOMBRE_RAREZA = { hito: 'Título nuevo', raro: 'Título raro', legendario: 'Título legendario' };

// Lo que cambió en el personaje: { tipo: 'etapa' | 'detalle', … } de reglas/personaje.js.
// Con muchas cosas a la vez, como al estrenar los accesorios, solo se cuentan.
const MUCHOS = 3;
export function textosDelPersonaje(cambios) {
  const detalles = cambios.filter((c) => c.tipo === 'detalle').map((c) => c.detalle.nombre);
  const nuevos = detalles.length > MUCHOS
    ? `Tu personaje ganó ${detalles.length} cosas nuevas. Míralas en Personaje`
    : `Nuevo en tu personaje: ${detalles.join(', ')}`;
  return [
    ...cambios.filter((c) => c.tipo === 'etapa').map((c) => `Tu personaje llegó a la etapa ${c.etapa} de ${NOMBRE_ATRIBUTO[c.atributo]}`),
    ...(detalles.length > 0 ? [nuevos] : []),
  ];
}

// Lo que merece leerse antes que la cuenta: subir de nivel y los títulos nuevos (sus ids).
export const novedades = ({ nivel, titulos = [] }) => [
  nivel && el('p', { class: 'subida' }, `Subiste al nivel ${nivel}`),
  ...titulos.map(tituloPorId).map(({ nombre, rareza }) =>
    el('p', { class: 'subida' }, `${NOMBRE_RAREZA[rareza]}: ${nombre}`)),
];
