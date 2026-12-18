// El botín: una tirada a la vista y la cuenta de lo ganado. Lo que se muestra ya está
// guardado: cerrar la app a mitad de la animación no pierde nada.
import { leer, todos } from '../datos/db.js';
import { recogerTitulos } from '../datos/inventario.js';
import { cambiarMision, guardarMisiones } from '../datos/misiones.js';
import { botinPendiente, marcarBotinVisto, minutosTotales, partidaActual } from '../datos/partida.js';
import { crecerPersonaje } from '../datos/personaje.js';
import { CONFIG, encendido } from '../reglas/config.js';
import { comboDe } from '../reglas/partida.js';
import { diasSeguidos } from '../reglas/racha.js';
import { multiplicadorCombo } from '../reglas/xp.js';
import { arcoDelAzar } from './arco.js';
import { campoTexto } from './campos.js';
import { cuenta, novedades, textosDelPersonaje } from './cuenta.js';
import { figura } from './figura.js';
import { enDecimal } from './formato.js';
import { tablaDelBotin, textoDePremio } from './probabilidades.js';
import { sello } from './sello.js';
import { enlaceDeVictoria } from './testigo.js';
import { anunciar, avisar, cambiarMundo, el, sinMovimiento, vibrar } from './ui.js';

export const titulo = 'Salida';

const MS_TIRADA = 1500;
const VUELTAS = 12;

function encabezado({ momento, jefe, dia_ganado, dias_ganados }, sesion) {
  if (momento === 'inicio') {
    if (dia_ganado) {
      return ['Inicio logrado', dias_ganados === 1 ? 'Es tu primer día ganado.' : `Ganaste el día. Ya llevas ${dias_ganados}.`];
    }
    if (sesion.numero_inicio === 1) return ['Inicio logrado', 'Es tu primer inicio de hoy.'];
    return ['Inicio logrado', `Es tu inicio número ${sesion.numero_inicio} de hoy: combo ×${enDecimal(multiplicadorCombo(comboDe(sesion)))}.`];
  }
  if (jefe?.derrotado) return ['Jefe derrotado', jefe.titulo];
  if (jefe) return ['Golpe dado', jefe.titulo];
  return [sesion.resultado === 'hecho' ? 'Misión cumplida' : 'Avanzaste', sesion.tarea.titulo];
}

// Sin botín: se dice qué pasó, el personaje celebra y se vuelve al recibidor.
// «41 h 34 min», o «34 min» mientras no llegue a una hora.
export function textoDeTotal(minutos) {
  const horas = Math.floor(minutos / 60);
  return horas ? `${horas} h ${minutos % 60} min` : `${minutos} min`;
}

// «¿Qué sigue?»: tras «Avancé», es el próximo paso de esa misma tarea; si no, una tarea nueva.
function queSigue(sesion, hoy) {
  const sigueLaMisma = sesion.resultado === 'avance' && sesion.mision_id;
  const zona = el('div', { class: 'que-sigue' });
  const abrir = el('button', {
    type: 'button',
    class: 'boton',
    onclick: () => {
      const campo = campoTexto(sigueLaMisma ? 'Lo próximo en esta tarea' : '¿Qué sigue?', {
        obligatorio: true, enterkeyhint: 'done',
        placeholder: sigueLaMisma ? 'Ej.: llamar al proveedor' : 'Ej.: mandar la cotización',
      });
      const form = el('form', {
        onsubmit: async (e) => {
          e.preventDefault();
          const texto = campo.leer();
          if (!texto) return;
          const enviar = form.querySelector('button');
          enviar.disabled = true;
          try {
            if (sigueLaMisma) await cambiarMision(sesion.mision_id, { primer_paso: texto });
            else await guardarMisiones([{ titulo: texto, atributo: sesion.tarea.atributo, dificultad: 'facil' }], hoy);
            zona.replaceChildren(el('p', { class: 'suave' }, `Anotado: ${texto}.`));
          } catch {
            enviar.disabled = false;
            avisar('No se pudo guardar. Inténtalo de nuevo.');
          }
        },
      }, campo.nodo, el('button', { type: 'submit', class: 'boton' }, 'Guardar'));
      zona.replaceChildren(form);
      campo.entrada.focus();
    },
  }, '¿Qué sigue?');
  zona.append(abrir);
  return zona;
}

// «3 → 4 días seguidos»: el número de ayer se va y llega el de hoy.
function rachaQueSube(racha) {
  return el('p', { class: 'racha-sube', 'aria-label': `${racha} ${racha === 1 ? 'día seguido' : 'días seguidos'}` },
    el('span', { class: 'racha-cifra', 'aria-hidden': 'true' },
      racha > 1 && el('span', { class: 'racha-antes' }, String(racha - 1)),
      el('span', { class: 'racha-ahora' }, String(racha))),
    el('span', { 'aria-hidden': 'true' }, racha === 1 ? 'día seguido' : 'días seguidos'));
}

async function salida(sesion, recompensas, enCurso, hoy) {
  await marcarBotinVisto(sesion.id).catch(() => {});
  if (enCurso) {
    location.replace('#mazmorra');
    return el('div');
  }
  const [vista, total, dias] = await Promise.all([crecerPersonaje(), minutosTotales().catch(() => null), todos('dias')]);
  // El día se ganó en silencio en el minuto 5: aquí se celebra, aunque ya se haya visto.
  const gano = sesion.recompensas.some((r) => r.dia_ganado);
  const nombre = gano ? 'Día ganado' : sesion.resultado === 'hecho' ? 'Tarea hecha' : 'Avanzaste';
  const reemplazar = (e) => { e.preventDefault(); location.replace(e.currentTarget.hash); };
  const raiz = el('div', { class: 'botin' },
    el('h1', { tabindex: '-1' }, nombre),
    el('p', { class: 'suave' }, sesion.tarea.titulo),
    gano && rachaQueSube(diasSeguidos(dias, sesion.fecha).racha),
    total !== null && el('p', { class: 'tiempo-sumado' }, `+${sesion.minutos} min · ${textoDeTotal(total)}`),
    sesion.minutos > 0 && el('p', { class: 'suave repisa-aviso' }, 'Tu planta quedó en la repisa de la Sala.'),
    el('div', { class: 'salida-figura' }, await figura(vista, 'contento', {})),
    el('div', { class: 'cobro' },
      ...textosDelPersonaje(vista.novedades).map((texto) => el('p', {}, `${texto}.`)),
      queSigue(sesion, hoy),
      el('a', { class: 'boton boton-luz boton-grande', href: '#hoy', onclick: reemplazar }, 'Volver al recibidor'),
      el('a', { class: 'enlace', href: '#mazmorra', onclick: reemplazar }, 'Empezar otra tarea')));
  cambiarMundo(raiz, 'luz');
  vibrar(60);
  return raiz;
}

export async function mostrar({ hoy, senal }) {
  const raiz = el('div', { class: 'botin', 'data-mundo': 'luz' });
  const pendiente = await botinPendiente();
  if (!pendiente) {
    location.replace('#hoy');
    return raiz;
  }
  const { sesion, recompensas } = pendiente;
  const enCurso = await partidaActual();
  if (!encendido('botin')) return salida(sesion, recompensas, enCurso, hoy);
  const deHitos = await recogerTitulos().catch(() => []); // Si falla, se anuncian después en Hoy.
  const derrotado = sesion.jefe_id && await leer('jefes', sesion.jefe_id);
  const vista = await crecerPersonaje();
  // Celebra siempre. Sus gestos aprendidos salen al subir de nivel o al terminar algo de Cuerpo.
  const gesto = recompensas.some((r) => r.nivel) ? 'agacharse' : sesion.tarea.atributo === 'cuerpo' ? 'balancearse' : null;
  const celebra = await figura(vista, 'contento', { gesto });
  marcarBotinVisto(sesion.id).catch(() => {}); // Si falla, se vuelve a mostrar: no se pierde nada.

  function despues({ jefe }) {
    if (jefe?.derrotado) {
      return [
        el('a', { class: 'boton boton-luz boton-grande', href: '#cofre', onclick: reemplazar }, 'Abrir su cofre'),
        enlaceDeVictoria(derrotado),
        el('a', { class: 'enlace', href: '#hoy', onclick: reemplazar }, 'Volver a Hoy'),
      ];
    }
    if (enCurso) {
      return [el('a', { class: 'boton boton-luz boton-grande', href: '#mazmorra', onclick: reemplazar }, 'Seguir con la misión')];
    }
    const siguiente = sesion.fecha === hoy ? comboDe(sesion) + 1 : 1;
    const combo = multiplicadorCombo(siguiente);
    return [
      el('a', { class: 'boton boton-luz boton-grande', href: '#mazmorra', onclick: reemplazar }, 'Otra partida'),
      combo > 1 && el('p', { class: 'ayuda' }, `Empezar otra hoy paga ×${enDecimal(combo)}.`),
      el('a', { class: 'enlace', href: '#hoy', onclick: reemplazar }, 'Volver a Hoy'),
    ];
  }

  // Así el botón Atrás del teléfono no vuelve a un botín ya visto.
  function reemplazar(e) {
    e.preventDefault();
    location.replace(e.currentTarget.hash);
  }

  function revelar(i) {
    const recompensa = recompensas[i];
    const esUltima = i === recompensas.length - 1;
    const { premio, nivel, jefe } = recompensa;
    const [nombre, detalle] = encabezado(recompensa, sesion);
    const cifra = el('strong', {});
    const unidad = el('span', {});
    const escribir = ([a, b]) => { cifra.textContent = a; unidad.textContent = b; };
    const tirada = el('p', { class: 'tirada' }, cifra, ' ', unidad);

    const cobro = el('div', { class: 'cobro', hidden: true },
      ...novedades({ nivel, titulos: [...(recompensa.titulos ?? []), ...(esUltima ? deHitos : [])] }),
      ...(esUltima ? textosDelPersonaje(vista.novedades).map((texto) => el('p', {}, `${texto}.`)) : []),
      jefe && el('div', { class: jefe.derrotado ? 'sello-grande trofeo' : 'sello-grande' }, sello(jefe.titulo, jefe.golpes)),
      cuenta(recompensa),
      recompensa.en_juego && el('p', {}, 'Este botín queda en juego. Termina la misión para cobrarlo.'),
      ...(!esUltima
        ? [el('button', { type: 'button', class: 'boton boton-luz boton-grande', onclick: () => revelar(i + 1) }, 'Ver lo siguiente')]
        : despues(recompensa)),
      el('details', {}, el('summary', {}, 'Probabilidades del botín'), tablaDelBotin()));

    raiz.replaceChildren(
      el('h1', { tabindex: '-1' }, nombre),
      el('p', { class: 'suave' }, detalle),
      el('div', { class: 'botin-arco' }, arcoDelAzar(tirada), celebra),
      cobro);
    celebra.hidden = true;
    cambiarMundo(raiz, 'luz');
    scrollTo(0, 0);
    raiz.querySelector('h1').focus();

    const caer = () => {
      if (senal.aborted) return;
      escribir(textoDePremio(premio));
      tirada.removeAttribute('aria-hidden');
      anunciar(`${textoDePremio(premio).join(' ')}.`);
      tirada.classList.add('cayo');
      cobro.hidden = false;
      celebra.hidden = false; // Al aparecer, salta.
      vibrar(premio.tipo === 'xp' ? 60 : [60, 50, 60, 50, 200]);
    };
    if (sinMovimiento()) {
      caer();
      return;
    }
    tirada.setAttribute('aria-hidden', 'true');
    for (let v = 0; v < VUELTAS; v++) {
      setTimeout(() => escribir(textoDePremio(CONFIG.botin[v % CONFIG.botin.length])), MS_TIRADA * (v / VUELTAS) ** 1.8);
    }
    setTimeout(caer, MS_TIRADA);
  }

  revelar(0);
  return raiz;
}
