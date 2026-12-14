import { todos } from '../datos/db.js';
import { misionesPendientes } from '../datos/misiones.js';
import { botinPendiente, partidaActual } from '../datos/partida.js';
import { leerPerfil } from '../datos/perfil.js';
import { estaEnfurecido, vidaRestante } from '../reglas/jefes.js';
import { iniciosEvitados, jefePrincipal, opcionDeJefe, opcionDeMision } from '../reglas/misiones.js';
import { progreso, regaloDeNivel } from '../reglas/niveles.js';
import { calcularRacha, cerrarDias } from '../reglas/racha.js';
import { candidatas } from '../reglas/seleccion.js';
import { totales } from '../reglas/xp.js';
import { iconoAtributo } from './campos.js';
import { editarMision } from './editor.js';
import { describir } from './misiones.js';
import { dibujarPuerta } from './puerta.js';
import { sello } from './sello.js';
import { el, sinMovimiento } from './ui.js';

export const titulo = 'Hoy';

const SUGERIDAS = 3;
const MS_ENTRADA = 700;

function textoDeInicios(inicios) {
  if (inicios === 0) return 'Empieza algo que evitas y se abre más';
  return `${inicios === 1 ? 'vez' : 'veces'} empezaste lo que evitas esta semana`;
}

// Lo primero que se ve, y lo único que hay que decidir: entrar.
function escena({ inicios, barra, destino, accion }) {
  const puerta = dibujarPuerta(inicios);
  const nodo = el('section', { class: 'escena', 'aria-label': 'La puerta' },
    puerta.nodo,
    el('div', { class: 'nivel' },
      el('span', { class: 'nivel-nombre' }, `Nivel ${barra.nivel}`),
      el('span', { class: 'ayuda' }, `Faltan ${barra.falta} XP`),
      el('progress', { max: '1', value: String(barra.fraccion), 'aria-label': `Progreso hacia el nivel ${barra.nivel + 1}` })),
    el('p', { class: inicios > 0 ? 'inicios' : 'inicios sin-inicios' },
      el('strong', {}, String(inicios)),
      ' ',
      el('span', {}, textoDeInicios(inicios))),
    el('a', {
      class: 'entrar',
      href: destino,
      onclick: async (e) => {
        if (sinMovimiento()) return;
        e.preventDefault();
        nodo.classList.add('entrando');
        await puerta.abrir(MS_ENTRADA);
        location.hash = destino;
      },
    }, accion));
  return nodo;
}

const marcador = (valor, texto) => el('div', {}, el('dt', {}, texto), el('dd', {}, String(valor)));

function seccionJefe(jefe, hoy) {
  const golpe = opcionDeJefe(jefe, hoy);
  return el('a', { class: 'jefe', href: `#mazmorra/${golpe.id}` },
    sello(jefe.titulo, jefe.golpes),
    el('span', { class: 'jefe-texto' },
      el('span', { class: 'jefe-nombre' }, jefe.titulo),
      el('span', { class: 'jefe-vida' },
        `${vidaRestante(jefe)} de vida${estaEnfurecido(jefe, hoy) ? ', enfurecido' : ''}`),
      el('span', { class: 'ayuda' }, `Siguiente golpe: ${golpe.titulo}`)));
}

const textoDeFila = (opcion) => el('span', { class: 'fila-texto' },
  el('span', {}, opcion.titulo),
  el('span', { class: 'ayuda' }, describir(opcion)));

export async function mostrar({ hoy, recargar }) {
  // Primero se cobra lo que haya ganado una partida que siguió con la app cerrada.
  const partida = await partidaActual();
  const botin = await botinPendiente();
  const [perfil, misiones, jefes, sesiones, dias, eventos] = await Promise.all([
    leerPerfil(), misionesPendientes(), todos('jefes'), todos('sesiones'), todos('dias'), todos('eventos_xp'),
  ]);
  const jefe = jefePrincipal(jefes);
  const sugeridas = candidatas(misiones.map((m) => opcionDeMision(m, hoy)), perfil.atributos_foco).slice(0, SUGERIDAS);
  const { racha, escudos, dias_ganados } = calcularRacha([...dias, ...cerrarDias(dias, hoy, perfil.hardcore.racha_cero)]);
  const barra = progreso(totales(eventos).general);
  const hayAlgo = Boolean(jefe) || misiones.length > 0;

  return el('div', { class: 'hoy' },
    el('h1', { tabindex: '-1', class: 'visualmente-oculto' }, 'Hoy'),
    escena({
      inicios: iniciosEvitados(sesiones, hoy),
      barra,
      destino: hayAlgo || partida || botin ? '#mazmorra' : '#captura',
      accion: botin ? 'Cobrar' : partida ? 'Seguir' : 'Entrar',
    }),
    el('div', { class: 'hoy-resto' },
      jefe && el('section', { 'aria-labelledby': 'hoy-jefe' },
        el('h2', { id: 'hoy-jefe' }, 'Lo que más evitas'),
        seccionJefe(jefe, hoy)),
      sugeridas.length > 0 && el('section', { 'aria-labelledby': 'hoy-sugeridas' },
        el('h2', { id: 'hoy-sugeridas' }, 'O entra directo a una'),
        el('ul', { class: 'lista' }, ...sugeridas.map((o) =>
          el('li', {}, el('a', { class: 'fila', href: `#mazmorra/${o.id}` }, iconoAtributo(o.atributo), textoDeFila(o)))))),
      el('section', { 'aria-labelledby': 'hoy-camino' },
        el('h2', { id: 'hoy-camino' }, 'Tu camino'),
        el('dl', { class: 'marcadores' },
          marcador(dias_ganados, 'Días ganados'), marcador(racha, 'Racha'), marcador(escudos, 'Escudos')),
        el('p', { class: 'ayuda' }, `Al llegar al nivel ${barra.nivel + 1} recibes ${regaloDeNivel(barra.nivel + 1)} XP de regalo.`)),
      misiones.length > 0 && el('details', { class: 'todas' },
        el('summary', {}, `Editar misiones (${misiones.length})`),
        el('ul', { class: 'lista' }, ...misiones
          .toSorted((a, b) => a.creada.localeCompare(b.creada))
          .map((m) => el('li', {},
            el('button', { type: 'button', class: 'fila', onclick: () => editarMision(m, recargar) },
              iconoAtributo(m.atributo), textoDeFila(opcionDeMision(m, hoy)))))))));
}
