// Lista de jefes en pie, con lo que la app propone convertir en jefe.
import { todos } from '../datos/db.js';
import { leerPropuestas } from '../datos/jefes.js';
import { estaVivo } from '../reglas/misiones.js';
import { propuestaDeJefe, tarjetaDeJefe } from './tarjeta-jefe.js';
import { el } from './ui.js';

export const titulo = 'Jefes';

export async function mostrar({ hoy, recargar }) {
  const [jefes, propuestas] = await Promise.all([todos('jefes'), leerPropuestas(hoy)]);
  const enPie = jefes.filter(estaVivo).toSorted((a, b) => (a.creado < b.creado ? -1 : 1));
  const derrotados = jefes.filter((j) => j.derrotado_en).length;

  return el('div', {},
    el('h1', { tabindex: '-1' }, 'Jefes'),
    el('div', { class: 'pila' },
      enPie.length > 0
        ? el('ul', { class: 'lista jefes' }, ...enPie.map((j) => el('li', {}, tarjetaDeJefe(j, hoy, `#jefe/${j.id}`))))
        : el('p', { class: 'suave' }, 'No tienes jefes en pie. Un jefe es algo grande que evitas, dividido en golpes.'),
      ...propuestas.map((m) => propuestaDeJefe(m, hoy, recargar)),
      el('div', { class: 'acciones' },
        el('a', { class: 'boton boton-enlace', href: '#jefe-nuevo' }, 'Nuevo jefe'),
        derrotados > 0 && el('a', { class: 'enlace', href: '#personaje' }, `Sala de trofeos (${derrotados})`))));
}
