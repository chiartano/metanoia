// Personaje: en quién te estás convirtiendo. Su antes y después, por qué evitas, atributos,
// títulos, trofeos y los inicios de las últimas semanas.
import { minutosTotales } from '../datos/partida.js';
import { textoDeTotal } from './botin.js';
import { dibujarPieza } from './pieza.js';
import { todos } from '../datos/db.js';
import { leerInventario, leerMedidas, mostrarTitulo, recogerTitulos } from '../datos/inventario.js';
import { leerPerfil } from '../datos/perfil.js';
import { cambiarColor, cambiarPuesto, crecerPersonaje } from '../datos/personaje.js';
import { RAZONES } from '../ia/sin-ia.js';
import { CONFIG, encendido } from '../reglas/config.js';
import { calcularRacha, diasSeguidos } from '../reglas/racha.js';
import { diasEvitado } from '../reglas/jefes.js';
import { ATRIBUTOS, iniciosPorSemana } from '../reglas/misiones.js';
import { progreso } from '../reglas/niveles.js';
import { accesoriosDe, elPrimerDia, porQueEvito, proximoAccesorio, puestosDe, todosLosDetalles } from '../reglas/personaje.js';
import { metas, tituloPorId } from '../reglas/titulos.js';
import { hardcoreActivo, totales } from '../reglas/xp.js';
import { grupoOpciones, iconoAtributo, NOMBRE_ATRIBUTO } from './campos.js';
import { textosDelPersonaje } from './cuenta.js';
import { figura } from './figura.js';
import { cuantos } from './formato.js';
import { CAJA_VANO, contorno } from './puerta.js';
import { sello } from './sello.js';
import { avisar, el, icono, svg } from './ui.js';

export const titulo = 'Sala';

const marcador = (valor, texto) => el('div', {}, el('dt', {}, texto), el('dd', {}, String(valor)));
// Cada zona de la Sala: un nombre grande y su propio fondo, para no leerla como una lista.
const zona = (id, nombre, bajada, ...contenido) => el('section', { class: 'zona', 'aria-labelledby': id },
  el('header', { class: 'zona-cabeza' }, el('h2', { id }, nombre), bajada && el('p', { class: 'suave' }, bajada)),
  ...contenido);
const ICONO_REVISION = 'M5 20V10a7 7 0 0 1 14 0v10zM9 14h6M9 17h4';

const SEMANAS = 8;

const seccion = (id, nombre, ...contenido) => el('section', { class: 'grupo', 'aria-labelledby': id },
  el('h3', { id }, nombre), ...contenido);

// ---- Antes y después ----

// El primer día en la penumbra y el de hoy en la luz, al mismo tamaño.
function nicho(pie, dibujo, clase) {
  const { x, y, ancho, alto } = CAJA_VANO;
  const marco = el('div', { class: 'nicho-vano' },
    svg('svg', { viewBox: `${x} ${y} ${ancho} ${alto}`, 'aria-hidden': 'true' }, svg('path', { d: contorno() })), dibujo);
  return {
    nodo: el('figure', { class: `nicho ${clase}` }, marco, el('figcaption', {}, pie)),
    cambiar: (otro) => marco.querySelector('.figura').replaceWith(otro),
  };
}

async function antesYDespues(vista, alCambiarColor) {
  const { catalogo } = vista;
  let { personaje } = vista;
  const [antes, ahora] = await Promise.all([
    figura({ catalogo, personaje: elPrimerDia(personaje) }, 'neutral'),
    figura({ catalogo, personaje }, 'contento'),
  ]);
  const deHoy = nicho('Hoy', ahora, 'nicho-hoy');
  const { colores } = catalogo.ropa;
  const color = grupoOpciones('', colores.map((c) => [c.id, c.nombre, el('span', { class: 'muestra', style: `background: ${c.color}` })]),
    { valor: personaje.color_ropa, clase: 'solo-iconos' });
  const nombrar = () => { color.titulo.textContent = `Color de ropa: ${colores.find((c) => c.id === color.leer())?.nombre ?? 'elige uno'}`; };
  nombrar();
  color.nodo.addEventListener('change', async () => {
    const color_ropa = color.leer();
    nombrar();
    try {
      await cambiarColor(color_ropa);
      personaje = { ...personaje, color_ropa };
      const nueva = await figura({ catalogo, personaje }, 'contento');
      if (color.leer() === color_ropa) { deHoy.cambiar(nueva); alCambiarColor(personaje); }
    } catch {
      avisar('No se pudo guardar. Inténtalo de nuevo.');
    }
  });

  return {
    nichos: el('div', { class: 'nichos' }, nicho('Día 1', antes, 'nicho-antes').nodo, deHoy.nodo),
    color: color.nodo,
  };
}

// ---- Su cuarto ----

// Lo que no lleva puesto se queda aquí. Debajo se cambia lo que lleva en cada sitio.
async function suCuarto({ catalogo, personaje }, xp, nuevos) {
  const cuarto = await figura({ catalogo, personaje }, 'contento', { lugar: 'cuarto', nuevos });
  const tiene = accesoriosDe(catalogo, personaje);
  const proximo = proximoAccesorio(catalogo, personaje, xp);
  const cuenta = el('p', {}, tiene.length === 0
    ? 'Todavía no tiene nada. Lo que empiezas y cada día ganado le van dejando cosas.'
    : `Ya tiene ${cuantos(tiene.length, 'cosa', 'cosas')}. Cada sesión puede traerle otra.`);
  const lista = el('div', { class: 'pila' });
  let actual = personaje;
  function pintar() {
    const puestos = puestosDe(catalogo, actual);
    const sitios = Object.keys(catalogo.sitios).filter((sitio) => tiene.some((a) => a.sitio === sitio));
    lista.replaceChildren(...sitios.map((sitio) => {
      const suyos = tiene.filter((a) => a.sitio === sitio);
      const lleva = puestos.find((a) => a.sitio === sitio)?.id ?? '';
      const grupo = grupoOpciones(catalogo.sitios[sitio], [...suyos.map((a) => [a.id, a.nombre]), ['', 'Nada']], { valor: lleva, clase: 'columna' });
      grupo.nodo.addEventListener('change', async () => {
        try {
          actual = await cambiarPuesto(sitio, grupo.leer() || null);
          await cuarto.vestir(actual);
        } catch {
          avisar('No se pudo guardar. Inténtalo de nuevo.');
        }
      });
      return grupo.nodo;
    }));
  }
  pintar();
  return {
    nodos: [
      cuarto,
      cuenta,
      proximo && encendido('xp') && el('p', { class: 'ayuda' }, `Lo próximo: ${proximo.accesorio.nombre.toLowerCase()}, al llegar al nivel ${proximo.nivel} de ${NOMBRE_ATRIBUTO[proximo.atributo]}.`),
    ],
    puesto: tiene.some((a) => a.sitio) ? lista : null,
    // El color de la ropa se cambia más arriba.
    cambiarColor: (otro) => { actual = { ...actual, color_ropa: otro.color_ropa }; cuarto.vestir(actual); },
  };
}

// ---- Por qué evito ----

function tablaDeRazones({ atributos, razones, total }) {
  if (total === 0) {
    return [
      el('p', { class: 'suave' }, 'Aún no hemos hablado de esto. Cuando el zorro te pregunte qué te frena, aquí quedará tu respuesta.'),
      el('a', { class: 'pastilla', href: '#hoy/cuesta' }, 'Hablarlo ahora'),
    ];
  }
  const texto = (razon) => RAZONES.find((r) => r.id === razon)?.texto ?? razon;
  const [primera] = razones;
  const donde = atributos[primera.veces.indexOf(Math.max(...primera.veces))];
  return [
    el('p', {}, `Lo que más te frena: «${texto(primera.razon)}», sobre todo en ${NOMBRE_ATRIBUTO[donde]}.`),
    el('table', { class: 'razones' },
      el('thead', {}, el('tr', {},
        el('th', { scope: 'col' }, el('span', { class: 'visualmente-oculto' }, 'Razón')),
        ...atributos.map((a) => el('th', { scope: 'col' }, iconoAtributo(a), el('span', { class: 'visualmente-oculto' }, NOMBRE_ATRIBUTO[a]))))),
      el('tbody', {}, ...razones.map(({ razon, veces }) => el('tr', {},
        el('th', { scope: 'row' }, texto(razon)),
        ...veces.map((n) => el('td', { class: n === 0 ? 'ninguna' : null }, String(n))))))),
    el('p', { class: 'ayuda' }, `Veces que respondiste cada razón en las últimas ${CONFIG.personaje.semanas_de_razones} semanas.`),
  ];
}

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

// Cada sesión deja su planta, del tamaño que alcanzó. Se ven las más recientes.
const PLANTAS_EN_LA_REPISA = 12;
function repisa(sesiones) {
  const plantas = sesiones.filter((s) => s.fin && ['hecho', 'avance', 'abandono'].includes(s.resultado))
    .toSorted((a, b) => (a.fin < b.fin ? -1 : 1)).slice(-PLANTAS_EN_LA_REPISA);
  if (plantas.length === 0) return null;
  return seccion('p-repisa', 'Tu repisa',
    el('div', { class: 'repisa', role: 'img', 'aria-label': `${plantas.length} plantas, una por sesión` },
      ...plantas.map((s) => { const p = dibujarPieza(); p.poner(s.minutos); return p.nodo; })),
    el('p', { class: 'ayuda' }, 'Una planta por sesión. Las de 30 minutos o más florecen.'));
}

export async function mostrar({ hoy }) {
  if (encendido('titulos')) await recogerTitulos();
  const [perfil, eventos, sesiones, jefes, inventario, medidas, evitaciones, vista] = await Promise.all([
    leerPerfil(), todos('eventos_xp'), todos('sesiones'), todos('jefes'), leerInventario(), leerMedidas(),
    todos('evitaciones'), crecerPersonaje(),
  ]);
  const dias = await todos('dias');
  const camino = { ...calcularRacha(dias), racha: diasSeguidos(dias, hoy).racha };
  for (const texto of textosDelPersonaje(vista.novedades)) avisar(`${texto}.`);
  const cuarto = await suCuarto(vista, totales(eventos).atributos, vista.novedades.map((n) => n.detalle?.id).filter(Boolean));
  const { atributos } = totales(eventos);
  const foco = perfil.atributos_foco;
  const enOrden = [...ATRIBUTOS.filter((a) => foco.includes(a)), ...ATRIBUTOS.filter((a) => !foco.includes(a))];
  const faltan = CONFIG.cofre.fragmentos_por_titulo;

  const antesDespues = await antesYDespues(vista, cuarto.cambiarColor);
  const activo = el('p', { class: 'titulo-activo' });
  const mostrarActivo = (id) => {
    activo.textContent = tituloPorId(id)?.nombre ?? '';
    activo.hidden = !activo.textContent;
  };
  mostrarActivo(inventario.titulo_activo);

  return el('div', {},
    el('a', { class: 'enlace sala-ajustes', href: '#ajustes' }, 'Ajustes'),
    el('h1', { tabindex: '-1' }, perfil.nombre || 'Tu personaje'),
    encendido('titulos') && activo,
    encendido('xp') && el('p', { class: 'suave' }, `Nivel ${medidas.nivel}`),
    hardcoreActivo(perfil.hardcore) && el('p', { class: 'insignia' }, 'Modo Hardcore'),
    el('div', { class: 'pila' },
      zona('z-progreso', 'Tu progreso', null,
        el('dl', { class: 'marcadores' },
          marcador(camino.dias_ganados, camino.dias_ganados === 1 ? 'Día ganado' : 'Días ganados'),
          marcador(camino.racha, camino.racha === 1 ? 'Día seguido' : 'Días seguidos'),
          marcador(textoDeTotal(await minutosTotales()), 'Tiempo construido')),
        el('a', { class: 'tarjeta-revision', href: '#revision' },
          icono(ICONO_REVISION),
          el('span', { class: 'fila-texto' },
            el('strong', {}, 'Revisión de la semana'),
            el('span', { class: 'ayuda' }, 'Lo que ganaste y lo que te frenó')),
          el('span', { class: 'tarjeta-flecha', 'aria-hidden': 'true' }, '→')),
        repisa(sesiones)),
      zona('z-personaje', 'Tu personaje y su cuarto', null,
        seccion('p-cambio', 'Antes y después', antesDespues.nichos,
          el('details', { class: 'vestidor' }, el('summary', {}, 'Vestidor: ropa y accesorios'),
            antesDespues.color, cuarto.puesto && el('div', { class: 'pila-corta' }, el('p', { class: 'suave' }, 'Lo que lleva puesto'), cuarto.puesto))),
        seccion('p-cuarto', 'Su cuarto', ...cuarto.nodos)),
      zona('z-evito', 'Lo que evitas', 'Cuándo te acercas a ello, y qué te frena.',
        seccion('p-semanas', 'Empezaste lo que evitas',
          puertasPorSemana(iniciosPorSemana(sesiones, hoy, SEMANAS)),
          el('p', { class: 'ayuda' }, 'Inicios por semana, de lunes a domingo. La última puerta es esta semana.')),
        seccion('p-razones', 'Por qué evito', ...tablaDeRazones(porQueEvito(evitaciones, hoy)))),
      encendido('xp') && seccion('p-atributos', 'Atributos', el('ul', { class: 'lista atributos' }, ...enOrden.map((a) => filaAtributo(a, atributos[a] ?? 0)))),
      encendido('jefes') && seccion('p-trofeos', 'Sala de trofeos', salaDeTrofeos(jefes)),
      encendido('titulos') && seccion('p-titulos', 'Títulos',
        inventario.titulos.length > 0 && elegirTitulo(inventario, mostrarActivo),
        el('ul', { class: 'lista' },
          ...proximos(medidas, inventario.titulos),
          el('li', { class: 'proximo' },
            el('span', { class: 'fila-texto' },
              el('span', {}, 'Un título raro'),
              el('span', { class: 'ayuda' }, 'Con fragmentos del botín y de los cofres')),
            el('span', { class: 'proximo-cuenta' }, `${inventario.fragmentos} de ${faltan}`))))));
}
