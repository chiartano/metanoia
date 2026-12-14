// El botín: una tirada a la vista y la cuenta de lo ganado. Lo que se muestra ya está
// guardado: cerrar la app a mitad de la animación no pierde nada.
import { botinPendiente, marcarBotinVisto, partidaActual } from '../datos/partida.js';
import { CONFIG } from '../reglas/config.js';
import { multiplicadorCombo } from '../reglas/xp.js';
import { arcoDelAzar } from './arco.js';
import { sello } from './sello.js';
import { anunciar, cambiarMundo, el, sinMovimiento, vibrar } from './ui.js';

export const titulo = 'Botín';

const MS_TIRADA = 1500;
const VUELTAS = 12;

// Cada premio: la cifra grande y su unidad.
const PREMIO = {
  xp: (n) => [`+${n}`, 'XP'],
  ticket: (n) => [`+${n}`, n === 1 ? 'ticket' : 'tickets'],
  critico: () => ['×2', 'Golpe crítico'],
  fragmento: (n) => [`+${n}`, 'fragmento de título'],
};
const enTexto = ({ tipo, cantidad }) => PREMIO[tipo](cantidad);

const PAGO = { inicio: 'Por empezar', sesion: 'Tiempo cumplido', mision: 'Misión terminada', golpe: 'Golpe al jefe', botin: 'Botín' };
const nombrePago = (tipo) => PAGO[tipo] ?? `Regalo por llegar al nivel ${tipo.split('-')[1]}`;

const enDecimal = (n) => n.toLocaleString('es-CO', { maximumFractionDigits: 2 });

function encabezado({ momento, jefe, dia_ganado, dias_ganados }, sesion) {
  if (momento === 'inicio') {
    if (dia_ganado) {
      return ['Inicio logrado', dias_ganados === 1 ? 'Es tu primer día ganado.' : `Ganaste el día. Ya llevas ${dias_ganados}.`];
    }
    return ['Inicio logrado', `Es tu inicio número ${sesion.numero_inicio} de hoy: combo ×${enDecimal(multiplicadorCombo(sesion.numero_inicio))}.`];
  }
  if (jefe?.derrotado) return ['Jefe derrotado', jefe.titulo];
  if (jefe) return ['Golpe dado', jefe.titulo];
  return [sesion.resultado === 'hecho' ? 'Misión cumplida' : 'Avanzaste', sesion.tarea.titulo];
}

function tablaDeProbabilidades() {
  return el('details', { class: 'probabilidades' },
    el('summary', {}, 'Probabilidades del botín'),
    el('dl', { class: 'cuenta' }, ...CONFIG.botin.map((premio) => el('div', {},
      el('dt', {}, enTexto(premio).join(' ')),
      el('dd', {}, `${premio.probabilidad} %`)))));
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
  marcarBotinVisto(sesion.id).catch(() => {}); // Si falla, se vuelve a mostrar: no se pierde nada.

  function despues() {
    if (enCurso) {
      return [el('a', { class: 'boton boton-luz boton-grande', href: '#mazmorra', onclick: reemplazar }, 'Seguir con la misión')];
    }
    const siguiente = sesion.fecha === hoy ? sesion.numero_inicio + 1 : 1;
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
    const { premio, pagos, tickets, fragmentos, nivel, jefe } = recompensa;
    const [nombre, detalle] = encabezado(recompensa, sesion);
    const cifra = el('strong', {});
    const unidad = el('span', {});
    const escribir = ([a, b]) => { cifra.textContent = a; unidad.textContent = b; };
    const tirada = el('p', { class: 'tirada' }, cifra, ' ', unidad);

    const total = pagos.reduce((suma, p) => suma + p.xp, 0);
    const cuenta = el('div', { class: 'cobro', hidden: true },
      nivel && el('p', { class: 'subida' }, `Subiste al nivel ${nivel}`),
      jefe && el('div', { class: 'sello-grande' }, sello(jefe.titulo, jefe.golpes)),
      el('dl', { class: 'cuenta' },
        ...pagos.map(({ tipo, xp }) => el('div', {}, el('dt', {}, nombrePago(tipo)), el('dd', {}, `+${xp} XP`))),
        tickets > 0 && el('div', {}, el('dt', {}, tickets === 1 ? 'Ticket' : 'Tickets'), el('dd', {}, `+${tickets}`)),
        fragmentos > 0 && el('div', {}, el('dt', {}, 'Fragmento de título'), el('dd', {}, `+${fragmentos}`)),
        pagos.length > 1 && el('div', { class: 'cuenta-total' }, el('dt', {}, 'Total'), el('dd', {}, `+${total} XP`))),
      ...(i + 1 < recompensas.length
        ? [el('button', { type: 'button', class: 'boton boton-luz boton-grande', onclick: () => revelar(i + 1) }, 'Ver lo siguiente')]
        : despues()),
      tablaDeProbabilidades());

    raiz.replaceChildren(
      el('h1', { tabindex: '-1' }, nombre),
      el('p', { class: 'suave' }, detalle),
      arcoDelAzar(tirada),
      cuenta);
    cambiarMundo(raiz, 'luz');
    scrollTo(0, 0);
    raiz.querySelector('h1').focus();

    const caer = () => {
      if (senal.aborted) return;
      escribir(enTexto(premio));
      tirada.removeAttribute('aria-hidden');
      anunciar(`${enTexto(premio).join(' ')}.`);
      tirada.classList.add('cayo');
      cuenta.hidden = false;
      vibrar(premio.tipo === 'xp' ? 60 : [60, 50, 60, 50, 200]);
    };
    if (sinMovimiento()) {
      caer();
      return;
    }
    tirada.setAttribute('aria-hidden', 'true');
    for (let v = 0; v < VUELTAS; v++) {
      setTimeout(() => escribir(enTexto(CONFIG.botin[v % CONFIG.botin.length])), MS_TIRADA * (v / VUELTAS) ** 1.8);
    }
    setTimeout(caer, MS_TIRADA);
  }

  revelar(0);
  return raiz;
}
