// Cantidades, horas y fechas en palabras.
export const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
export const tickets = (n) => cuantos(n, 'ticket', 'tickets');

export const enDecimal = (n) => n.toLocaleString('es-CO', { maximumFractionDigits: 2 });

// Se redondea hacia arriba: nunca dice que falta menos de lo que falta.
export function enHoras(ms) {
  const minutos = Math.ceil(ms / 60_000);
  const horas = Math.floor(minutos / 60);
  return [horas > 0 && `${horas}\u00a0h`, (minutos % 60 > 0 || horas === 0) && `${minutos % 60}\u00a0min`].filter(Boolean).join('\u00a0');
}

// 'HH:MM' a '9:00 p. m.'.
export const horaCorta = (hora) => new Date(`2000-01-01T${hora}`)
  .toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', hour12: true });

// 'AAAA-MM-DD' a '14 de diciembre'.
export const fechaLarga = (fecha) => new Date(fecha)
  .toLocaleDateString('es-CO', { day: 'numeric', month: 'long', timeZone: 'UTC' });
