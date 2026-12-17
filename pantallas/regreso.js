// Regreso: recibe a quien vuelve después de 2 o más días, sin contarle los días perdidos.
// Si el personaje quiere preguntar qué lo frenó, lo hace aquí mismo.
import { todos } from '../datos/db.js';
import { abrirDia } from '../datos/partida.js';
import { leerPersonaje, leerSituacion } from '../datos/personaje.js';
import { CONFIG, encendido } from '../reglas/config.js';
import { iniciosEvitados } from '../reglas/misiones.js';
import { conversacionDe } from '../reglas/personaje.js';
import { regresoActivo } from '../reglas/racha.js';
import { conversar } from './conversacion.js';
import { cifraGrande, escena } from './escena.js';
import { figura } from './figura.js';
import { el } from './ui.js';

export const titulo = 'Regreso';

export async function mostrar({ hoy }) {
  const { dias } = await abrirDia();
  if (!regresoActivo(dias, hoy)) {
    location.replace('#hoy');
    return el('div');
  }
  const [sesiones, vista, situacion] = await Promise.all([todos('sesiones'), leerPersonaje(), leerSituacion(hoy)]);
  const bono = `×${CONFIG.multiplicadores.regreso}`;
  const conversacion = conversacionDe(situacion, vista.personaje);
  if (conversacion) {
    return conversar({
      vista,
      conversacion,
      hoy,
      cabecera: [el('div', { class: 'elegida' },
        el('h1', { tabindex: '-1' }, 'Regresaste'),
        encendido('xp') ? el('p', { class: 'bono' }, `Bono de regreso activo: XP ${bono} hoy.`) : el('p', { class: 'suave' }, 'Me alegra verte.'))],
    });
  }
  return escena({
    inicios: iniciosEvitados(sesiones, hoy),
    arriba: [
      el('h1', { tabindex: '-1' }, 'Regresaste'),
      encendido('xp') ? cifraGrande(bono, 'de XP hoy: tu bono de regreso está activo') : el('p', { class: 'suave' }, 'Te esperaba. Algo pequeño y ganamos el día.'),
    ],
    personaje: await figura(vista, 'contento', { lugar: 'puerta' }),
    destino: situacion.opciones.length > 0 ? '#mazmorra' : '#captura',
    accion: 'Entrar',
    pie: [el('a', { class: 'boton', href: '#rescate' }, 'O empieza con 2 minutos')],
  });
}
