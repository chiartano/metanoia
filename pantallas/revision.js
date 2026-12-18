// La revisión de los domingos. Se abre desde el recibidor los domingos y desde la Sala.
import { todos } from '../datos/db.js';
import { leerPersonaje } from '../datos/personaje.js';
import { RAZONES } from '../ia/sin-ia.js';
import { RESPUESTAS_TAREA } from '../reglas/encogimiento.js';
import { revisionDeSemana } from '../reglas/revision.js';
import { textoDeTotal } from './botin.js';
import { dice, figura } from './figura.js';
import { fechaLarga } from './formato.js';
import { el } from './ui.js';

export const titulo = 'Revisión';

const LETRAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const textoDeRazon = (id) => [...RAZONES, ...RESPUESTAS_TAREA].find((r) => r.id === id)?.texto ?? id;

export async function mostrar({ hoy }) {
  const [dias, sesiones, misiones, evitaciones, vista] = await Promise.all([
    todos('dias'), todos('sesiones'), todos('misiones'), todos('evitaciones'), leerPersonaje(),
  ]);
  const r = revisionDeSemana({ dias, sesiones, misiones, evitaciones }, hoy);
  const retrato = await figura(vista, 'contento', { busto: true });
  const saludo = r.dias_ganados === 0
    ? 'Esta semana no ganamos días. No pasa nada: el lunes empieza otra.'
    : `Esta semana ganamos ${r.dias_ganados} ${r.dias_ganados === 1 ? 'día' : 'días'}.`;

  return el('div', { class: 'revision' },
    el('h1', { tabindex: '-1' }, 'Revisión de la semana'),
    el('p', { class: 'suave' }, `Del ${fechaLarga(r.desde)} al ${fechaLarga(r.hasta)}`),
    dice(retrato, saludo, 'h2'),

    el('section', { class: 'grupo', 'aria-labelledby': 'r-dias' },
      el('h2', { id: 'r-dias' }, 'Días ganados'),
      el('ol', { class: 'semana-dias' }, ...r.semana.map((d, i) => el('li', {
        class: d.ganado ? 'ganado' : d.futuro ? 'futuro' : '',
        'aria-label': `${fechaLarga(d.fecha)}: ${d.ganado ? 'ganado' : d.futuro ? 'todavía no llega' : 'sin ganar'}`,
      }, LETRAS[i]))),
      el('p', {}, `${r.dias_ganados} de 7 · ${textoDeTotal(r.minutos)} construidos`)),

    el('section', { class: 'grupo', 'aria-labelledby': 'r-negocio' },
      el('h2', { id: 'r-negocio' }, 'Lo que avanzó del negocio'),
      r.negocio.length === 0
        ? el('p', { class: 'suave' }, 'Esta semana no hubo sesiones del negocio.')
        : el('ul', { class: 'lista revision-negocio' }, ...r.negocio.map((n) => el('li', {},
          el('span', {}, n.titulo),
          el('span', { class: 'ayuda' }, [
            n.hecha && 'Terminada',
            n.veces > 0 && `${n.veces} ${n.veces === 1 ? 'sesión' : 'sesiones'}, ${textoDeTotal(n.minutos)}`,
          ].filter(Boolean).join(' · ')))))),

    el('section', { class: 'grupo', 'aria-labelledby': 'r-razones' },
      el('h2', { id: 'r-razones' }, 'Lo que más te frenó'),
      ...(r.razones.length === 0
        ? [el('p', { class: 'suave' }, 'Todavía no hay respuestas. Cuando el zorro te pregunte qué te frena, aquí se cuentan.')]
        : [
          !r.razones_de_la_semana && el('p', { class: 'ayuda' }, 'Esta semana no hubo respuestas; estas son de las últimas 4 semanas.'),
          el('ol', { class: 'lista' }, ...r.razones.map((x) => el('li', {}, `${textoDeRazon(x.razon)}: ${x.veces} ${x.veces === 1 ? 'vez' : 'veces'}`))),
        ])),

    el('a', { class: 'boton boton-luz boton-enlace', href: '#hoy' }, 'Volver al recibidor'));
}
