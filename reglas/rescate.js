// La misión de rescate: algo de 2 minutos que gana un día malo.
// Paga poco, no tiene tirada de botín y solo existe mientras el día no esté ganado.
import { fechaDeJuego } from './fecha.js';
import { esEvitada } from './jefes.js';
import { eventosDeRegalo } from './niveles.js';
import { calcularRacha, ganarDia, regresoActivo } from './racha.js';
import { candidatas } from './seleccion.js';
import { baseRescate, calcularXp, previaDelDia } from './xp.js';

// Trabajo hecho lejos del celular: medir, instalar, visitar una obra. Gana el día sin temporizador.
export const EN_LA_OBRA = { id: 'obra', titulo: 'Lo hice en la obra', atributo: 'negocio' };

const FIJOS = [
  { id: 'escritorio', titulo: 'Ordena tu escritorio', atributo: 'calma' },
  { id: 'mensaje', titulo: 'Responde un mensaje pendiente', atributo: 'vinculos' },
  { id: 'caminar', titulo: 'Camina 5 minutos', atributo: 'cuerpo' },
];

// Si hay algo que se evita, también se puede rescatar el día tocándolo apenas.
export function rescates(opciones, foco = []) {
  const [evitada] = candidatas(opciones.filter(esEvitada), foco);
  if (!evitada) return FIJOS;
  return [...FIJOS, {
    id: 'evitada',
    titulo: 'Abre lo que evitas y escribe una línea',
    detalle: evitada.titulo,
    atributo: evitada.atributo,
  }];
}

// `contexto`: { eventos, dias, hardcore }. Devuelve los cambios por almacén y lo que se
// muestra. El id fijo del evento impide cobrar dos rescates el mismo día.
export function rescatar({ id: origen, atributo }, { eventos, dias, hardcore }, ahora) {
  const fecha = fechaDeJuego(ahora);
  const dia = ganarDia(dias, fecha, { rachaCero: hardcore?.racha_cero, rescate: true });
  if (!dia.logro.dia_ganado) throw new Error('Este día ya está ganado.');

  const id = `rescate:${fecha}`;
  const rescate = {
    id,
    fecha,
    tipo: 'rescate',
    origen: origen ?? null, // Cuál rescate fue; «obra» es trabajo hecho lejos del celular.
    atributo,
    ...calcularXp({
      base: baseRescate(),
      diasRacha: calcularRacha(dia.dias).racha,
      hardcore,
      regreso: regresoActivo(dia.dias, fecha),
      previaHoy: previaDelDia(eventos, atributo, fecha),
    }),
  };
  const { nivel, regalos } = eventosDeRegalo(eventos, [rescate], { id, fecha });
  const eventos_xp = [rescate, ...regalos];
  return {
    cambios: { eventos_xp, dias: dia.cambios },
    logro: { ...dia.logro, nivel, pagos: eventos_xp.map(({ tipo, xp_contada }) => ({ tipo, xp: xp_contada })) },
  };
}
