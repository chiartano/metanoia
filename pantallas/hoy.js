import { fechaLocal, respuestasDe, traerRespuestas } from '../datos/avisos.js';
import { leerCierre, programarAvisos } from '../datos/cierre.js';
import { tareaEncogida } from '../reglas/encogimiento.js';
import { charla } from './charla.js';
import { leerCofres } from '../datos/cofre.js';
import { leer, todos } from '../datos/db.js';
import { leerInventario, leerTentaciones, recogerTitulos } from '../datos/inventario.js';
import { guardarMisiones, misionesPendientes } from '../datos/misiones.js';
import { abrirDia, botinPendiente, rescatarHoy } from '../datos/partida.js';
import { EN_LA_OBRA } from '../reglas/rescate.js';
import { leerPerfil } from '../datos/perfil.js';
import { crecerPersonaje, leerPersonaje, leerSituacion } from '../datos/personaje.js';
import { ambienteDe, iniciosDeHoy, musgoDe } from '../reglas/ambiente.js';
import { CONFIG, encendido } from '../reglas/config.js';
import { momentoDe } from '../reglas/fecha.js';
import { propuestasDeJefe } from '../reglas/jefes.js';
import { estaVivo, iniciosEvitados, jefePrincipal, opcionDeJefe, opcionDeMision } from '../reglas/misiones.js';
import { progreso, regaloDeNivel } from '../reglas/niveles.js';
import { animoDe, conversacionDe, pedidoDe, saludaAlVolver } from '../reglas/personaje.js';
import { diaGanado, diasSeguidos, diasSinGanar, diasParaEscudo, escudosRecientes, regresoActivo } from '../reglas/racha.js';
import { candidatas } from '../reglas/seleccion.js';
import { tituloPorId } from '../reglas/titulos.js';
import { totales } from '../reglas/xp.js';
import { iconoAtributo } from './campos.js';
import { cadaMinuto, textoDelCofre, textoDePiedad } from './cofre.js';
import { dibujarCofre } from './dibujo-cofre.js';
import { editarMision } from './editor.js';
import { textosDelPersonaje } from './cuenta.js';
import { cifraGrande, escena } from './escena.js';
import { figura } from './figura.js';
import { tickets } from './formato.js';
import { describir } from './misiones.js';
import { propuestaDeJefe, tarjetaDeJefe } from './tarjeta-jefe.js';
import { avisar, el, icono, vibrar } from './ui.js';

export const titulo = 'Recibidor';

const SUGERIDAS = 3;
// Una vez cada vez que se abre la app: el Regreso recibe y el personaje despierta.
let regresoVistoEn;
let despertoEn;
// Saluda al abrir la app y al volver después de un buen rato fuera.
let saludoPendiente = true;
let enLaPuerta = null;
let fueraDesde = null;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { fueraDesde = Date.now(); return; }
  if (fueraDesde === null || !saludaAlVolver((Date.now() - fueraDesde) / 60000)) return;
  if (enLaPuerta?.isConnected) enLaPuerta.saludar();
  else saludoPendiente = true;
});

function textoDeInicios(inicios) {
  if (inicios === 0) return 'Empieza algo que evitas y se abre más';
  return `${inicios === 1 ? 'vez' : 'veces'} empezaste lo que evitas esta semana`;
}

// Debajo de Entrar: cómo va el día. El rescate solo se ofrece mientras haga falta.
// Desde la hora de la noche, y mientras no se haya cerrado, aparece «Cerrar el día».
function estadoDelDia({ ganado, bono, ocupado, cofre, noche, meCuesta, domingo }, recargar) {
  const rescate = !ganado && !ocupado;
  return [
    ganado && !cofre && el('p', {}, 'Hoy ya es un día ganado'),
    bono && encendido('xp') && el('p', {}, `Bono de regreso: XP ×${CONFIG.multiplicadores.regreso} hoy`),
    (cofre || rescate || noche || meCuesta || domingo) && el('div', { class: 'escena-enlaces' },
      meCuesta,
      domingo && el('a', { href: '#revision' }, 'Revisión de la semana'),
      noche && el('a', { href: '#noche', class: 'cerrar-dia' }, 'Cerrar el día'),
      cofre && el('a', { href: '#cofre' }, 'Abrir tu cofre'),
      rescate && el('a', { href: '#rescate' }, '¿Día malo? 2 minutos'),
      rescate && botonDeObra(recargar)),
  ];
}

// Trabajo hecho lejos del celular: gana el día sin temporizador.
function botonDeObra(recargar) {
  const boton = el('button', {
    type: 'button',
    class: 'enlace obra',
    onclick: async () => {
      boton.disabled = true;
      try {
        await rescatarHoy(EN_LA_OBRA);
        vibrar(60);
        avisar('Anotado. Día ganado.');
        recargar();
      } catch {
        boton.disabled = false;
        avisar('No se pudo guardar. Inténtalo de nuevo.');
      }
    },
  }, 'Lo hice en la obra');
  return boton;
}

// Días seguidos de verdad. Si hoy aún no está ganado, se dice qué día sería.
export function textoDeRacha({ racha, hoyGanado }) {
  if (racha === 0) return 'Hoy empieza tu racha';
  const dias = `${racha} ${racha === 1 ? 'día seguido' : 'días seguidos'}`;
  return hoyGanado ? dias : `${dias}. Hoy va el ${racha + 1}`;
}

function textoDeEscudos({ dias_ganados, escudos }, usados) {
  const falta = diasParaEscudo(dias_ganados);
  const proximo = escudos === CONFIG.racha.escudos_maximo
    ? 'Tienes el máximo de escudos.'
    : `El próximo llega en ${falta} ${falta === 1 ? 'día ganado' : 'días ganados'}.`;
  if (usados === 0) return `Un escudo cuida tu racha si pierdes un día. ${proximo}`;
  return `${usados === 1 ? 'Un escudo protegió' : `${usados} escudos protegieron`} tu racha. ${proximo}`;
}

const barraDeNivel = (barra, titulo) => el('div', { class: 'nivel' },
  el('span', { class: 'nivel-nombre' }, `Nivel ${barra.nivel}`),
  el('span', { class: 'ayuda' }, `Faltan ${barra.falta} XP`),
  el('progress', { max: '1', value: String(barra.fraccion), 'aria-label': `Progreso hacia el nivel ${barra.nivel + 1}` }),
  titulo && el('span', { class: 'ayuda nivel-titulo' }, titulo.nombre));

const marcador = (valor, texto) => el('div', {}, el('dt', {}, texto), el('dd', {}, String(valor)));

// El cofre a la vista todo el día. Su cuenta atrás se actualiza sola.
function seccionCofre({ deHoy, hora, listos, paraLegendario }, senal, recargar) {
  const texto = (cofres) => (cofres.listos.length > 0 ? 'Listo para abrir' : textoDelCofre(cofres.deHoy, cofres.hora));
  const cuando = el('span', { class: 'cofre-cuando' }, texto({ deHoy, hora, listos }));
  cadaMinuto(async () => {
    const ahora = await leerCofres();
    if (senal.aborted) return;
    if (ahora.listos.length !== listos.length) recargar();
    else cuando.textContent = texto(ahora);
  }, senal);
  return el('a', { class: 'jefe', href: '#cofre' },
    dibujarCofre(listos.length > 0 ? 'listo' : deHoy.estado).nodo,
    el('span', { class: 'jefe-texto' }, cuando, el('span', { class: 'ayuda' }, textoDePiedad(paraLegendario))));
}

// Los tickets no dicen nada hasta que sirven para algo: la primera vez se pide en qué gastarlos.
function lineaDeTickets(saldo, tentaciones) {
  if (saldo === 0) return null;
  return el('a', { class: 'enlace', href: '#ajustes' },
    tentaciones.length === 0 ? `Tienes ${tickets(saldo)}. Elige en qué gastarlos` : `Canjear tus tickets (tienes ${saldo})`);
}

// Un solo pedido, dicho por el zorro: el texto arriba y la acción aparte, como un botón.
// Si no hay nada pendiente en ese atributo, la misión se crea al aceptarlo.
// `otras`: lo demás que se puede entrar hoy, para cambiar de tarea antes de entrar.
const ICONO_OTRA = 'M4 12a8 8 0 0 1 14-5.3M20 4v4h-4M20 12a8 8 0 0 1-14 5.3M4 20v-4h4';
export const destinoDe = (pedido) => (pedido.ruta ? pedido.ruta
  : pedido.opcion ? `#mazmorra/${pedido.opcion.id}`
  : pedido.captura ? `#captura/${pedido.atributo}` : null);
function pedidoDelPersonaje(inicial, hoy, otras = [], alCambiar = () => {}) {
  const texto = el('p', { class: 'pedido-texto' });
  const acciones = el('div', { class: 'pedido-acciones' });
  const nodo = el('div', { class: 'habla pedido' }, texto, acciones);
  const cola = [...otras];
  function poner(pedido) {
    texto.textContent = pedido.texto;
    const ir = destinoDe(pedido);
    const vamos = ir
      ? el('a', { class: 'pedido-vamos', href: ir }, 'Vamos')
      : el('button', {
        type: 'button',
        class: 'pedido-vamos',
        onclick: async () => {
          vamos.disabled = true;
          try {
            const [nueva] = await guardarMisiones([{ titulo: pedido.mision, atributo: pedido.atributo, dificultad: 'facil' }], hoy);
            location.hash = `#mazmorra/${nueva.id}`;
          } catch {
            vamos.disabled = false;
            avisar('No se pudo guardar. Inténtalo de nuevo.');
          }
        },
      }, 'Vamos');
    const otra = cola.length > 0 && el('button', {
      type: 'button',
      class: 'pedido-otra',
      'aria-label': 'Proponer otra tarea',
      onclick: () => {
        const opcion = cola.shift();
        cola.push(pedido.opcion ?? null);
        while (cola.length && cola.at(-1) === null) cola.pop();
        const siguiente = { atributo: opcion.atributo, opcion, texto: `¿Y «${opcion.titulo}»? 5 minutos.` };
        poner(siguiente);
        alCambiar(siguiente);
      },
    }, icono(ICONO_OTRA), 'Otra');
    acciones.replaceChildren(...[otra, vamos].filter(Boolean));
  }
  poner(inicial);
  return nodo;
}

// La primera vez que se abre en el día, la hoja del día pasa: se nota que avanzó uno más.
const ULTIMO_DIA = 'metanoia-ultimo-dia';
const esDiaNuevo = (hoy) => { try { return localStorage.getItem(ULTIMO_DIA) !== hoy; } catch { return false; } };
const diaDeSemana = (fecha) => new Date(fecha).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', timeZone: 'UTC' });

function diaNuevo(hoy, { racha, hoyGanado }, diasGanados, retrato) {
  let antes = null;
  try { antes = localStorage.getItem(ULTIMO_DIA); localStorage.setItem(ULTIMO_DIA, hoy); } catch { return null; }
  if (antes === hoy) return null;
  const linea = hoyGanado ? `${racha} ${racha === 1 ? 'día seguido' : 'días seguidos'}.`
    : racha > 0 ? `Vienes de ${racha} ${racha === 1 ? 'día seguido' : 'días seguidos'}. Hoy puede ser el ${racha + 1}.`
    : 'Hoy empieza una racha nueva.';
  const hoja = el('div', {
    class: 'dia-nuevo',
    role: 'status',
    onclick: () => hoja.remove(),
  },
  retrato && el('div', { class: 'dia-nuevo-zorro' }, retrato),
  el('div', { class: 'dia-nuevo-hojas', 'aria-hidden': 'true' },
    antes && el('span', { class: 'dia-nuevo-antes' }, diaDeSemana(antes)),
    el('span', { class: 'dia-nuevo-hoy' }, diaDeSemana(hoy))),
  el('p', { class: 'dia-nuevo-titulo' }, 'Un día más'),
  el('p', { class: 'visualmente-oculto' }, diaDeSemana(hoy)),
  el('p', {}, linea),
  diasGanados > 0 && el('p', { class: 'ayuda' }, `${diasGanados} ${diasGanados === 1 ? 'día ganado' : 'días ganados'} en total. Esos no se pierden.`));
  setTimeout(() => hoja.classList.add('dia-nuevo-fin'), 3200);
  hoja.addEventListener('animationend', (e) => { if (e.animationName === 'dia-nuevo-sale') hoja.remove(); });
  return hoja;
}

// El musgo que se vio la última vez hoy, para que la limpieza se note al volver.
const MUSGO_VISTO = 'metanoia-musgo';
function musgoVisto(hoy, ahora) {
  let antes = null;
  try {
    const guardado = JSON.parse(localStorage.getItem(MUSGO_VISTO) ?? 'null');
    if (guardado?.fecha === hoy) antes = guardado.musgo;
    localStorage.setItem(MUSGO_VISTO, JSON.stringify({ fecha: hoy, musgo: ahora }));
  } catch { /* Sin almacenamiento, el musgo se ve sin animación. */ }
  return antes;
}

const textoDeFila = (opcion) => el('span', { class: 'fila-texto' },
  el('span', {}, opcion.titulo),
  el('span', { class: 'ayuda' }, describir(opcion)));

// La conversación que el usuario cerró con «Ahora no» no vuelve a abrirse sola ese día.
let charlaCerradaEn = null;

export async function mostrar({ id, hoy, senal, recargar }) {
  // Primero se cobra lo que haya ganado una partida que siguió con la app cerrada.
  const { partida, dias } = await abrirDia();
  const botin = await botinPendiente();
  const ganado = diaGanado(dias, hoy);
  const bono = regresoActivo(dias, hoy);
  const ocupado = Boolean(partida || botin);
  const situacion = await leerSituacion(hoy);
  // Volver tras días de ausencia es entrar por la misma puerta: solo cambia el saludo.
  if (encendido('regreso') && !ganado && !ocupado) {
    if (bono && regresoVistoEn !== hoy) {
      regresoVistoEn = hoy;
      location.replace('#regreso');
      return el('div');
    }
    if (conversacionDe(situacion, (await leerPersonaje()).personaje)) {
      location.replace('#conversacion');
      return el('div');
    }
  }
  const vista = await crecerPersonaje();
  for (const texto of textosDelPersonaje(vista.novedades)) avisar(`${texto}.`, { duracion: 6000 });
  const nuevos = encendido('titulos') ? (await recogerTitulos()).map((id) => tituloPorId(id).nombre) : [];
  if (nuevos.length > 0) avisar(`${nuevos.length === 1 ? 'Título nuevo' : 'Títulos nuevos'}: ${nuevos.join(', ')}.`);
  const [perfil, misiones, jefes, sesiones, eventos, cofres, inventario, tentaciones] = await Promise.all([
    leerPerfil(), misionesPendientes(), todos('jefes'), todos('sesiones'), todos('eventos_xp'),
    leerCofres(), leerInventario(), leerTentaciones(),
  ]);
  const jefe = jefePrincipal(jefes);
  const [propuesta] = encendido('jefes') ? propuestasDeJefe(misiones, hoy) : [];
  // Con los jefes apagados, el paso pendiente de cada uno entra como una tarea más.
  const pasos = encendido('jefes') ? [] : jefes.filter(estaVivo).map((j) => opcionDeJefe(j, hoy)).filter(Boolean);
  const directas = candidatas([...misiones.map((m) => opcionDeMision(m, hoy)), ...pasos], perfil.atributos_foco).slice(0, SUGERIDAS);
  // «Hoy no puedo» en el aviso de la mañana: el zorro ofrece 2 minutos, sin reproche.
  // Las respuestas dadas sin abrir la app se traen de ntfy, sin esperar más de un momento.
  if (!ganado && !ocupado) await Promise.race([traerRespuestas(), new Promise((listo) => setTimeout(listo, 1500))]);
  const noPuede = !ganado && !ocupado
    && (await respuestasDe(`manana-${fechaLocal(new Date())}`)).some((r) => r.respuesta === 'no-puedo');
  const pedido = ocupado ? null
    : noPuede ? { texto: 'Está bien, sin reproche. ¿2 minutos y ganamos el día?', ruta: '#rescate' }
    : pedidoDe(vista.catalogo, situacion);
  if (pedido && bono && !ganado) pedido.texto = `Te esperaba. ${pedido.texto}`;
  const personaje = await figura(vista, animoDe(situacion, { ocupado, pide: Boolean(pedido) }), {
    lugar: 'puerta',
    gesto: despertoEn === hoy ? 'caminar' : 'estirarse',
    nuevos: vista.novedades.map((n) => n.detalle?.id).filter(Boolean),
  });
  despertoEn = hoy;
  enLaPuerta = personaje;
  if (saludoPendiente) { saludoPendiente = false; personaje.saludar(); }
  const seguidos = diasSeguidos(dias, hoy);
  const barra = progreso(totales(eventos).general);
  // La puerta refleja lo de hoy: los inicios la abren y limpian el musgo de lo pendiente.
  const inicios = iniciosDeHoy(sesiones, dias, hoy);
  const musgo = musgoDe(situacion.opciones, inicios);
  const musgoAntes = musgoVisto(hoy, musgo);
  const hayAlgo = Boolean(jefe) || misiones.length > 0;
  // Lo que trae el aviso de la mañana: lo decidido en la noche, o lo más viejo del negocio.
  programarAvisos(hoy, { ganado, opciones: situacion.opciones }).catch(() => {});
  const noche = !ocupado && !(await leerCierre(hoy)) && new Date() >= momentoDe(hoy, perfil.avisos.noche ?? '20:00');

  // ---- La conversación sobre qué frena, en el lugar del pedido ----
  const otras = pedido && !pedido.ruta ? situacion.opciones.filter((o) => o.id !== pedido.opcion?.id).slice(0, 5) : [];
  let laEscena = null;
  const pedidoNodo = pedido && pedidoDelPersonaje(pedido, hoy, otras, (nuevo) => laEscena?.cambiarDestino(destinoDe(nuevo)));
  const hueco = el('div', { class: 'hueco-pedido' }, pedidoNodo);
  const deQue = pedido?.opcion ?? situacion.opciones.find((o) => o.atributo === 'negocio') ?? situacion.opciones[0] ?? null;
  const abrirCharla = (modo, opcion = deQue, dias = 0) => hueco.replaceChildren(charla({
    opcion, modo, hoy, dias,
    alCerrar: () => { charlaCerradaEn = hoy; hueco.replaceChildren(...[pedidoNodo].filter(Boolean)); },
  }));
  if (!ocupado && charlaCerradaEn !== hoy) {
    const encogida = !ganado && tareaEncogida(sesiones, hoy);
    const opcionEncogida = encogida && situacion.opciones.find((o) => o.id === encogida.mision_id);
    const yaHablamos = async (clave) => Boolean(await leer('evitaciones', `${clave}:${hoy}`));
    if (id === 'cuesta') abrirCharla('cuesta');
    else if (opcionEncogida && !(await yaHablamos('encogida'))) abrirCharla('encogida', opcionEncogida);
    else if (!ganado && bono && !(await yaHablamos('evitacion'))) abrirCharla('regreso', deQue, diasSinGanar(dias, hoy));
  }
  const meCuesta = !ocupado && deQue && el('button', { type: 'button', class: 'enlace me-cuesta', onclick: () => abrirCharla('cuesta') }, 'Me cuesta');

  const retratoDelDia = esDiaNuevo(hoy) ? await figura(vista, 'contento', { busto: true }).catch(() => null) : null;
  return el('div', { class: 'hoy' },
    diaNuevo(hoy, seguidos, dias.filter((d) => d.ganado).length, retratoDelDia),
    el('h1', { tabindex: '-1', class: 'visualmente-oculto' }, 'Recibidor'),
    laEscena = escena({
      inicios,
      musgo,
      musgoAntes,
      ambiente: ambienteDe(new Date(), perfil.avisos.noche),
      arriba: [
        encendido('xp') && barraDeNivel(barra, tituloPorId(inventario.titulo_activo)),
        el('a', { class: 'racha', href: '#personaje' }, textoDeRacha(seguidos)),
      ],
      personaje,
      pedido: hueco,
      pie: estadoDelDia({ ganado, bono, ocupado, cofre: encendido('cofre') && cofres.listos.length > 0, noche, meCuesta, domingo: new Date(hoy).getUTCDay() === 0 }, recargar),
      // Entrar lleva a lo que pide el zorro, no a la búsqueda.
      destino: ocupado ? '#mazmorra'
        : pedido?.ruta ? pedido.ruta
        : pedido?.opcion ? `#mazmorra/${pedido.opcion.id}`
        : pedido?.captura ? `#captura/${pedido.atributo}`
        : hayAlgo ? '#mazmorra' : '#captura',
      accion: botin && encendido('botin') ? 'Cobrar' : partida || botin ? 'Seguir' : 'Entrar',
    }),
    el('div', { class: 'hoy-resto' },
      propuesta && !ocupado && propuestaDeJefe(propuesta, hoy, recargar),
      jefe && encendido('jefes') && el('section', { 'aria-labelledby': 'hoy-jefe' },
        el('h2', { id: 'hoy-jefe' }, 'Lo que más evitas'),
        tarjetaDeJefe(jefe, hoy, `#mazmorra/${opcionDeJefe(jefe, hoy).id}`)),
      encendido('cofre') && el('section', { 'aria-labelledby': 'hoy-cofre' },
        el('h2', { id: 'hoy-cofre' }, 'Cofre nocturno'),
        seccionCofre(cofres, senal, recargar)),
      encendido('xp') && el('section', { 'aria-labelledby': 'hoy-camino' },
        el('h2', { id: 'hoy-camino' }, 'Tu camino'),
        el('p', { class: 'ayuda' }, `Al llegar al nivel ${barra.nivel + 1} recibes ${regaloDeNivel(barra.nivel + 1)} XP de regalo.`),
        encendido('tickets') && lineaDeTickets(inventario.tickets, tentaciones))));
}
