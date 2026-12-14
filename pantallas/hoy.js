import { todos } from '../datos/db.js';
import { misionesPendientes } from '../datos/misiones.js';
import { leerPerfil } from '../datos/perfil.js';
import { CONFIG } from '../reglas/config.js';
import { estaEnfurecido, vidaRestante } from '../reglas/jefes.js';
import { iniciosEvitados, jefePrincipal, opcionDeJefe, opcionDeMision } from '../reglas/misiones.js';
import { progreso, regaloDeNivel } from '../reglas/niveles.js';
import { calcularRacha } from '../reglas/racha.js';
import { candidatas } from '../reglas/seleccion.js';
import { totales } from '../reglas/xp.js';
import { iconoAtributo, NOMBRE_ATRIBUTO, NOMBRE_DIFICULTAD } from './campos.js';
import { editarMision } from './editor.js';
import { el } from './ui.js';

export const titulo = 'Hoy';

const SUGERIDAS = 3;

function diasEnPalabras(dias) {
  if (dias === 0) return 'de hoy';
  return dias === 1 ? '1 día pendiente' : `${dias} días pendiente`;
}

function seccionNivel(xp) {
  const barra = progreso(xp);
  const siguiente = barra.nivel + 1;
  return el('section', { class: 'nivel', 'aria-label': 'Nivel' },
    el('p', { class: 'nivel-nombre' }, `Nivel ${barra.nivel}`),
    el('progress', { max: '1', value: String(barra.fraccion), 'aria-label': `Progreso hacia el nivel ${siguiente}` }),
    el('p', { class: 'ayuda' },
      `${barra.falta} XP para el nivel ${siguiente}. Al llegar ganas ${regaloDeNivel(siguiente)} XP más.`));
}

const marcador = (valor, texto) => el('div', {}, el('dt', {}, texto), el('dd', {}, String(valor)));

function seccionJefe(jefe, hoy) {
  const vida = vidaRestante(jefe);
  const golpe = opcionDeJefe(jefe, hoy);
  return el('section', { 'aria-labelledby': 'hoy-jefe' },
    el('h2', { id: 'hoy-jefe' }, 'Tu jefe'),
    el('a', { class: 'jefe', href: `#mazmorra/${golpe.id}` },
      el('span', { class: 'jefe-nombre' }, jefe.titulo),
      estaEnfurecido(jefe, hoy) && el('span', { class: 'enfurecido' }, 'Enfurecido'),
      el('progress', { class: 'vida', max: String(CONFIG.jefes.vida), value: String(vida), 'aria-label': 'Vida del jefe' }),
      el('span', { class: 'ayuda' }, `${vida} de vida. Siguiente golpe: ${golpe.titulo}`)));
}

function textoDeFila({ titulo: nombre, atributo, dificultad, diasPendiente }) {
  const detalle = [NOMBRE_ATRIBUTO[atributo], NOMBRE_DIFICULTAD[dificultad].toLowerCase(), diasEnPalabras(diasPendiente)];
  return el('span', { class: 'fila-texto' },
    el('span', {}, nombre),
    el('span', { class: 'ayuda' }, detalle.join(', ')));
}

export async function mostrar({ hoy, recargar }) {
  const [perfil, misiones, jefes, sesiones, dias, eventos] = await Promise.all([
    leerPerfil(), misionesPendientes(), todos('jefes'), todos('sesiones'), todos('dias'), todos('eventos_xp'),
  ]);
  const jefe = jefePrincipal(jefes);
  const opciones = misiones.map((m) => opcionDeMision(m, hoy));
  const sugeridas = candidatas(opciones, perfil.atributos_foco).slice(0, SUGERIDAS);
  const inicios = iniciosEvitados(sesiones, hoy);
  const { racha, escudos, dias_ganados } = calcularRacha(dias);
  const hayAlgo = Boolean(jefe) || misiones.length > 0;

  return el('div', { class: 'hoy' },
    el('h1', { tabindex: '-1', class: 'visualmente-oculto' }, 'Hoy'),
    seccionNivel(totales(eventos).general),
    el('p', { class: 'inicios' },
      el('strong', {}, String(inicios)),
      ' ',
      el('span', {}, inicios === 1 ? 'tarea evitada que empezaste esta semana' : 'tareas evitadas que empezaste esta semana')),
    el('a', { class: 'umbral', href: hayAlgo ? '#mazmorra' : '#captura' }, 'Entrar'),
    !hayAlgo && el('p', { class: 'suave centrado' }, 'Captura algo pendiente y entra a hacerlo.'),
    el('dl', { class: 'marcadores' },
      marcador(dias_ganados, 'Días ganados'), marcador(racha, 'Racha'), marcador(escudos, 'Escudos')),
    jefe && seccionJefe(jefe, hoy),
    sugeridas.length > 0 && el('section', { 'aria-labelledby': 'hoy-sugeridas' },
      el('h2', { id: 'hoy-sugeridas' }, 'Entra directo a una'),
      el('ul', { class: 'lista' }, ...sugeridas.map((o) =>
        el('li', {}, el('a', { class: 'fila', href: `#mazmorra/${o.id}` }, iconoAtributo(o.atributo), textoDeFila(o)))))),
    misiones.length > 0 && el('details', { class: 'todas' },
      el('summary', {}, `Editar misiones (${misiones.length})`),
      el('ul', { class: 'lista' }, ...misiones
        .toSorted((a, b) => a.creada.localeCompare(b.creada))
        .map((m) => el('li', {},
          el('button', { type: 'button', class: 'fila', onclick: () => editarMision(m, recargar) },
            iconoAtributo(m.atributo), textoDeFila(opcionDeMision(m, hoy))))))));
}
