import { leerCofres } from '../datos/cofre.js';
import { todos } from '../datos/db.js';
import { leerInventario, leerTentaciones, recogerTitulos } from '../datos/inventario.js';
import { misionesPendientes } from '../datos/misiones.js';
import { abrirDia, botinPendiente } from '../datos/partida.js';
import { leerPerfil } from '../datos/perfil.js';
import { CONFIG } from '../reglas/config.js';
import { estaEnfurecido, vidaRestante } from '../reglas/jefes.js';
import { iniciosEvitados, jefePrincipal, opcionDeJefe, opcionDeMision } from '../reglas/misiones.js';
import { progreso, regaloDeNivel } from '../reglas/niveles.js';
import { calcularRacha, diaGanado, diasParaEscudo, escudosRecientes, regresoActivo } from '../reglas/racha.js';
import { candidatas } from '../reglas/seleccion.js';
import { tituloPorId } from '../reglas/titulos.js';
import { totales } from '../reglas/xp.js';
import { iconoAtributo } from './campos.js';
import { cadaMinuto, textoDelCofre, textoDePiedad } from './cofre.js';
import { dibujarCofre } from './dibujo-cofre.js';
import { editarMision } from './editor.js';
import { cifraGrande, escena } from './escena.js';
import { tickets } from './formato.js';
import { describir } from './misiones.js';
import { sello } from './sello.js';
import { avisar, el } from './ui.js';

export const titulo = 'Hoy';

const SUGERIDAS = 3;
let regresoVistoEn; // El Regreso recibe una vez cada vez que se abre la app.

function textoDeInicios(inicios) {
  if (inicios === 0) return 'Empieza algo que evitas y se abre más';
  return `${inicios === 1 ? 'vez' : 'veces'} empezaste lo que evitas esta semana`;
}

// Debajo de Entrar: cómo va el día. El rescate solo se ofrece mientras haga falta.
function estadoDelDia({ ganado, bono, ocupado, cofre }) {
  return [
    ganado && !cofre && el('p', {}, 'Hoy ya es un día ganado'),
    cofre && el('a', { href: '#cofre' }, 'Tienes un cofre listo para abrir'),
    bono && el('p', {}, `Bono de regreso: XP ×${CONFIG.multiplicadores.regreso} hoy`),
    !ganado && !ocupado && el('a', { href: '#rescate' }, '¿Día malo? Bastan 2 minutos'),
  ];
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

const textoDeFila = (opcion) => el('span', { class: 'fila-texto' },
  el('span', {}, opcion.titulo),
  el('span', { class: 'ayuda' }, describir(opcion)));

export async function mostrar({ hoy, senal, recargar }) {
  // Primero se cobra lo que haya ganado una partida que siguió con la app cerrada.
  const { partida, dias } = await abrirDia();
  const botin = await botinPendiente();
  const ganado = diaGanado(dias, hoy);
  const bono = regresoActivo(dias, hoy);
  const ocupado = Boolean(partida || botin);
  if (bono && !ganado && !ocupado && regresoVistoEn !== hoy) {
    regresoVistoEn = hoy;
    location.replace('#regreso');
    return el('div');
  }
  const nuevos = (await recogerTitulos()).map((id) => tituloPorId(id).nombre);
  if (nuevos.length > 0) avisar(`${nuevos.length === 1 ? 'Título nuevo' : 'Títulos nuevos'}: ${nuevos.join(', ')}.`);
  const [perfil, misiones, jefes, sesiones, eventos, cofres, inventario, tentaciones] = await Promise.all([
    leerPerfil(), misionesPendientes(), todos('jefes'), todos('sesiones'), todos('eventos_xp'),
    leerCofres(), leerInventario(), leerTentaciones(),
  ]);
  const jefe = jefePrincipal(jefes);
  const sugeridas = candidatas(misiones.map((m) => opcionDeMision(m, hoy)), perfil.atributos_foco).slice(0, SUGERIDAS);
  const camino = calcularRacha(dias);
  const barra = progreso(totales(eventos).general);
  const inicios = iniciosEvitados(sesiones, hoy);
  const hayAlgo = Boolean(jefe) || misiones.length > 0;

  return el('div', { class: 'hoy' },
    el('h1', { tabindex: '-1', class: 'visualmente-oculto' }, 'Hoy'),
    escena({
      inicios,
      arriba: [barraDeNivel(barra, tituloPorId(inventario.titulo_activo)), cifraGrande(inicios, textoDeInicios(inicios), inicios > 0 ? '' : 'sin-inicios')],
      pie: estadoDelDia({ ganado, bono, ocupado, cofre: cofres.listos.length > 0 }),
      destino: hayAlgo || ocupado ? '#mazmorra' : '#captura',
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
      el('section', { 'aria-labelledby': 'hoy-cofre' },
        el('h2', { id: 'hoy-cofre' }, 'Cofre nocturno'),
        seccionCofre(cofres, senal, recargar)),
      el('section', { 'aria-labelledby': 'hoy-camino' },
        el('h2', { id: 'hoy-camino' }, 'Tu camino'),
        el('dl', { class: 'marcadores' },
          marcador(camino.dias_ganados, 'Días ganados'), marcador(camino.racha, 'Racha'), marcador(camino.escudos, 'Escudos')),
        el('p', { class: 'ayuda' }, textoDeEscudos(camino, escudosRecientes(dias, hoy))),
        el('p', { class: 'ayuda' }, `Al llegar al nivel ${barra.nivel + 1} recibes ${regaloDeNivel(barra.nivel + 1)} XP de regalo.`),
        lineaDeTickets(inventario.tickets, tentaciones)),
      misiones.length > 0 && el('details', { class: 'todas' },
        el('summary', {}, `Editar misiones (${misiones.length})`),
        el('ul', { class: 'lista' }, ...misiones
          .toSorted((a, b) => a.creada.localeCompare(b.creada))
          .map((m) => el('li', {},
            el('button', { type: 'button', class: 'fila', onclick: () => editarMision(m, recargar) },
              iconoAtributo(m.atributo), textoDeFila(opcionDeMision(m, hoy)))))))));
}
