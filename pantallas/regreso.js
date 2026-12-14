// Regreso: recibe a quien vuelve después de 2 o más días, sin contarle los días perdidos.
import { todos } from '../datos/db.js';
import { abrirDia, opcionesParaEntrar } from '../datos/partida.js';
import { CONFIG } from '../reglas/config.js';
import { iniciosEvitados } from '../reglas/misiones.js';
import { regresoActivo } from '../reglas/racha.js';
import { cifraGrande, escena } from './escena.js';
import { el } from './ui.js';

export const titulo = 'Regreso';

export async function mostrar({ hoy }) {
  const { dias } = await abrirDia();
  if (!regresoActivo(dias, hoy)) {
    location.replace('#hoy');
    return el('div');
  }
  const [sesiones, opciones] = await Promise.all([todos('sesiones'), opcionesParaEntrar(hoy)]);
  return escena({
    inicios: iniciosEvitados(sesiones, hoy),
    arriba: [
      el('h1', { tabindex: '-1' }, 'Regresaste'),
      cifraGrande(`×${CONFIG.multiplicadores.regreso}`, 'de XP hoy: tu bono de regreso está activo'),
    ],
    destino: opciones.length > 0 ? '#mazmorra' : '#captura',
    accion: 'Entrar',
    pie: [el('a', { class: 'boton', href: '#rescate' }, 'O empieza con 2 minutos')],
  });
}
