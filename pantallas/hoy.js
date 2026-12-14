import { leerPerfil } from '../datos/perfil.js';
import { el } from './ui.js';

export const titulo = 'Hoy';

export async function mostrar() {
  const { nombre } = await leerPerfil();
  return el('div', { class: 'hoy' },
    el('h1', { tabindex: '-1' }, nombre ? `Hoy cuenta, ${nombre}.` : 'Hoy cuenta.'),
    el('a', { class: 'umbral', href: '#mazmorra' }, 'Entrar'));
}
