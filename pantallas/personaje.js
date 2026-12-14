// Personaje: en quién te estás convirtiendo. Atributos, títulos, trofeos y los inicios de
// las últimas semanas.
import { todos } from '../datos/db.js';
import { leerInventario, leerMedidas, mostrarTitulo, recogerTitulos } from '../datos/inventario.js';
import { leerPerfil } from '../datos/perfil.js';
import { CONFIG } from '../reglas/config.js';
import { diasEvitado } from '../reglas/jefes.js';
import { ATRIBUTOS, iniciosPorSemana } from '../reglas/misiones.js';
import { progreso } from '../reglas/niveles.js';
import { metas, tituloPorId } from '../reglas/titulos.js';
import { hardcoreActivo, totales } from '../reglas/xp.js';
import { grupoOpciones, iconoAtributo, NOMBRE_ATRIBUTO } from './campos.js';
import { cuantos } from './formato.js';
import { CAJA_VANO, contorno } from './puerta.js';
import { sello } from './sello.js';
import { avisar, el, svg } from './ui.js';

export const titulo = 'Personaje';

const SEMANAS = 8;

const seccion = (id, nombre, ...contenido) => el('section', { class: 'grupo', 'aria-labelledby': id },
  el('h2', { id }, nombre), ...contenido);

// ---- Atributos ----

function filaAtributo(atributo, xp) {
  const { nivel, falta, fraccion } = progreso(xp, 'atributo');
  const nombre = NOMBRE_ATRIBUTO[atributo];
  return el('li', { class: 'atributo' },
    iconoAtributo(atributo),
    el('span', { class: 'atributo-nombre' }, nombre),
    el('span', {}, `Nivel ${nivel}`),
    el('progress', { max: '1', value: String(fraccion), 'aria-label': `${nombre}: faltan ${falta} XP para el nivel ${nivel + 1}` }));
}

// ---- Inicios por semana ----

// Ocho puertas: cada una se llena de luz según los inicios de su semana.
function puertasPorSemana(semanas) {
  const { x, y, ancho, alto, suelo, techo } = CAJA_VANO;
  const maximo = Math.max(1, ...semanas.map((s) => s.inicios));
  const corta = (fecha) => `${Number(fecha.slice(8))}/${Number(fecha.slice(5, 7))}`;
  return el('ol', { class: 'semanas' }, ...semanas.map(({ desde, inicios }, i) => {
    const altura = (suelo - techo) * (inicios / maximo);
    const recorte = `semana-${i}`;
    const esta = i === semanas.length - 1;
    return el('li', { class: esta ? 'semana semana-actual' : 'semana' },
      el('strong', {}, String(inicios)),
      svg('svg', { viewBox: `${x} ${y} ${ancho} ${alto}`, 'aria-hidden': 'true' },
        svg('defs', {}, svg('clipPath', { id: recorte }, svg('path', { d: contorno() }))),
        svg('path', { d: contorno(), class: 'semana-vano' }),
        svg('rect', { x, y: suelo - altura, width: ancho, height: altura, class: 'semana-luz', 'clip-path': `url(#${recorte})` })),
      el('span', {}, el('span', { class: 'visualmente-oculto' }, 'inicios en la semana del '), corta(desde)));
  }));
}

// ---- Títulos ----

const MEDIDA = {
  inicios: (n) => cuantos(n, 'inicio de algo evitado', 'inicios de algo evitado'),
  dias_ganados: (n) => cuantos(n, 'día ganado', 'días ganados'),
  jefes: (n) => cuantos(n, 'jefe derrotado', 'jefes derrotados'),
  nivel: (n) => `nivel ${n}`,
};

// El próximo de cada camino, con lo que falta a la vista.
function proximos(medidas, propios) {
  const vistos = new Set();
  return metas().filter(({ id, medida }) => {
    if (propios.includes(id) || vistos.has(medida)) return false;
    vistos.add(medida);
    return true;
  }).map(({ nombre, medida, meta }) => el('li', { class: 'proximo' },
    el('span', { class: 'fila-texto' },
      el('span', {}, nombre),
      el('span', { class: 'ayuda' }, `Al llegar a ${MEDIDA[medida](meta)}`)),
    el('span', { class: 'proximo-cuenta' }, `${medidas[medida]} de ${meta}`)));
}

function elegirTitulo({ titulos, titulo_activo }, alElegir) {
  const opciones = [...titulos.map(tituloPorId).filter(Boolean).map((t) => [t.id, t.nombre]), ['', 'Ninguno']];
  const grupo = grupoOpciones('El que se muestra', opciones, { valor: titulo_activo ?? '', clase: 'columna' });
  grupo.nodo.addEventListener('change', async () => {
    try {
      await mostrarTitulo(grupo.leer());
      alElegir(grupo.leer());
    } catch {
      avisar('No se pudo guardar. Inténtalo de nuevo.');
    }
  });
  return grupo.nodo;
}

// ---- Sala de trofeos ----

const textoEvitado = (dias) => (dias === 0 ? 'Cayó el mismo día' : `Lo evitaste ${cuantos(dias, 'día', 'días')}`);

function salaDeTrofeos(jefes) {
  const derrotados = jefes.filter((j) => j.derrotado_en).toSorted((a, b) => (a.derrotado_en < b.derrotado_en ? 1 : -1));
  if (derrotados.length === 0) {
    return el('p', { class: 'suave' }, 'Cada jefe que derrotes queda aquí, con los días que lo evitaste.');
  }
  return el('ul', { class: 'trofeos' }, ...derrotados.map((jefe) =>
    el('li', {}, el('a', { class: 'trofeo', href: `#jefe/${jefe.id}` },
      sello(jefe.titulo, jefe.golpes),
      el('span', { class: 'trofeo-nombre' }, jefe.titulo),
      el('span', { class: 'ayuda' }, textoEvitado(diasEvitado(jefe)))))));
}

export async function mostrar({ hoy }) {
  await recogerTitulos();
  const [perfil, eventos, sesiones, jefes, inventario, medidas] = await Promise.all([
    leerPerfil(), todos('eventos_xp'), todos('sesiones'), todos('jefes'), leerInventario(), leerMedidas(),
  ]);
  const { atributos } = totales(eventos);
  const foco = perfil.atributos_foco;
  const enOrden = [...ATRIBUTOS.filter((a) => foco.includes(a)), ...ATRIBUTOS.filter((a) => !foco.includes(a))];
  const faltan = CONFIG.cofre.fragmentos_por_titulo;

  const activo = el('p', { class: 'titulo-activo' });
  const mostrarActivo = (id) => {
    activo.textContent = tituloPorId(id)?.nombre ?? '';
    activo.hidden = !activo.textContent;
  };
  mostrarActivo(inventario.titulo_activo);

  return el('div', {},
    el('h1', { tabindex: '-1' }, perfil.nombre || 'Tu personaje'),
    activo,
    el('p', { class: 'suave' }, `Nivel ${medidas.nivel}`),
    hardcoreActivo(perfil.hardcore) && el('p', { class: 'insignia' }, 'Modo Hardcore'),
    el('div', { class: 'pila' },
      seccion('p-semanas', 'Empezaste lo que evitas',
        puertasPorSemana(iniciosPorSemana(sesiones, hoy, SEMANAS)),
        el('p', { class: 'ayuda' }, 'Inicios por semana, de lunes a domingo. La última puerta es esta semana.')),
      seccion('p-atributos', 'Atributos', el('ul', { class: 'lista atributos' }, ...enOrden.map((a) => filaAtributo(a, atributos[a] ?? 0)))),
      seccion('p-trofeos', 'Sala de trofeos', salaDeTrofeos(jefes)),
      seccion('p-titulos', 'Títulos',
        inventario.titulos.length > 0 && elegirTitulo(inventario, mostrarActivo),
        el('ul', { class: 'lista' },
          ...proximos(medidas, inventario.titulos),
          el('li', { class: 'proximo' },
            el('span', { class: 'fila-texto' },
              el('span', {}, 'Un título raro'),
              el('span', { class: 'ayuda' }, 'Con fragmentos del botín y de los cofres')),
            el('span', { class: 'proximo-cuenta' }, `${inventario.fragmentos} de ${faltan}`))))));
}
