// El cofre nocturno: cerrado todo el día, con su cuenta atrás, y abierto a su hora si el
// día fue ganado. Lo que sale se guarda antes de animarlo: cerrar la app no pierde nada.
import { abrirSiguienteCofre, leerCofres } from '../datos/cofre.js';
import { abrirDia } from '../datos/partida.js';
import { CONFIG } from '../reglas/config.js';
import { cuenta, novedades } from './cuenta.js';
import { dibujarCofre } from './dibujo-cofre.js';
import { cuantos, enDecimal, enHoras, fechaLarga, horaCorta } from './formato.js';
import { NOMBRE_COFRE, tablaDelCofre } from './probabilidades.js';
import { anunciar, avisar, cambiarMundo, el, sinMovimiento, vibrar } from './ui.js';

export const titulo = 'Cofre';

const MS_TEMBLOR = 900;
const MS_APERTURA = 600;

// Lo que dice el cofre de hoy, aquí y en la pantalla Hoy.
export function textoDelCofre({ estado, falta }, hora) {
  if (estado === 'abierto') return `El próximo se abre mañana a las ${horaCorta(hora)}`;
  if (estado === 'listo') return 'Listo para abrir';
  if (estado === 'esperando') return `Se abre en ${enHoras(falta)}`;
  return falta > 0 ? `Se abre en ${enHoras(falta)}, si ganas el día` : 'Gana el día y se abre';
}

export const textoDePiedad = (faltan) => (faltan === 1
  ? 'El próximo cofre es legendario, garantizado.'
  : `Legendario garantizado en ${faltan} cofres o menos.`);

// Repite `trabajo` cada minuto mientras la pantalla esté a la vista.
export function cadaMinuto(trabajo, senal) {
  const intervalo = setInterval(trabajo, 60_000);
  const alVolver = () => { if (document.visibilityState === 'visible') trabajo(); };
  document.addEventListener('visibilitychange', alVolver, { signal: senal });
  senal.addEventListener('abort', () => clearInterval(intervalo));
}

function nombreDe(cofre, hoy) {
  if (cofre.tipo === 'jefe') return `El cofre de «${cofre.jefe}»`;
  return cofre.fecha === hoy ? 'El cofre de esta noche' : `El cofre del ${fechaLarga(cofre.fecha)}`;
}

export async function mostrar({ hoy, senal, recargar }) {
  const raiz = el('div', { class: 'botin' });
  const poner = (mundo, ...contenido) => {
    raiz.replaceChildren(...contenido.filter(Boolean));
    cambiarMundo(raiz, mundo);
  };
  const probabilidades = () => el('details', {}, el('summary', {}, 'Probabilidades del cofre'), tablaDelCofre());

  await abrirDia(); // Una partida sin cobrar pudo haber ganado el día.
  const { listos, deHoy, hora, paraLegendario } = await leerCofres();
  if (listos.length > 0) presentar(listos);
  else esperar();
  return raiz;

  function esperar() {
    const cuando = el('p', { class: 'subida' }, textoDelCofre(deHoy, hora));
    poner('muro',
      el('h1', { tabindex: '-1' }, 'El cofre nocturno'),
      dibujarCofre(deHoy.estado).nodo,
      cuando,
      el('p', { class: 'suave' }, textoDePiedad(paraLegendario)),
      deHoy.estado === 'cerrado' && el('a', { class: 'boton boton-luz boton-grande', href: '#mazmorra' }, 'Entrar'),
      probabilidades());
    cadaMinuto(async () => {
      const ahora = await leerCofres();
      if (senal.aborted) return;
      if (ahora.listos.length > 0) recargar();
      else cuando.textContent = textoDelCofre(ahora.deHoy, ahora.hora);
    }, senal);
  }

  function presentar([cofre, ...otros]) {
    const dibujo = dibujarCofre('listo');
    const nombre = el('h1', { tabindex: '-1' }, nombreDe(cofre, hoy));
    const abrir = el('button', {
      type: 'button',
      class: 'boton boton-luz boton-grande',
      onclick: async () => {
        abrir.disabled = true;
        try {
          const logro = await abrirSiguienteCofre();
          if (logro) animar(logro, dibujo, otros);
          else recargar(); // Ya se había abierto en otra ventana.
        } catch {
          abrir.disabled = false;
          avisar('No se pudo abrir. Inténtalo de nuevo.');
        }
      },
    }, 'Abrir');
    poner('muro',
      nombre,
      dibujo.nodo,
      abrir,
      cofre.tipo === 'nocturno' && el('p', { class: 'suave' }, textoDePiedad(paraLegendario)),
      probabilidades());
    scrollTo(0, 0);
    nombre.focus();
  }

  function animar(logro, dibujo, otros) {
    if (sinMovimiento()) {
      revelar(logro, dibujo, otros);
      return;
    }
    poner('madera', el('h1', { tabindex: '-1' }, 'Se abre…'), dibujo.nodo);
    scrollTo(0, 0);
    dibujo.poner('temblando');
    vibrar([40, 60, 40, 60, 40, 60, 80]);
    setTimeout(() => {
      if (!senal.aborted) revelar(logro, dibujo, otros);
    }, MS_TEMBLOR);
  }

  function revelar(logro, dibujo, otros) {
    const umbral = CONFIG.cofre.rarezas[0].probabilidad;
    const nombre = el('h1', { tabindex: '-1' }, `Cofre ${NOMBRE_COFRE[logro.rareza].toLowerCase()}`);
    const cobro = el('div', { class: 'cobro' },
      logro.casi_legendario && el('p', { class: 'subida' }, 'Casi legendario'),
      logro.casi_legendario && el('p', { class: 'suave' },
        `Tu tirada fue ${enDecimal(logro.tirada)}. El legendario sale por debajo de ${umbral}.`),
      logro.por_piedad && el('p', { class: 'suave' }, 'La espera lo garantizó.'),
      ...novedades(logro),
      cuenta(logro),
      otros.length > 0
        ? el('button', { type: 'button', class: 'boton boton-luz boton-grande', onclick: () => recargar() },
          `Abrir otro (${cuantos(otros.length, 'queda', 'quedan')})`)
        : el('a', { class: 'boton boton-luz boton-grande', href: '#hoy' }, 'Volver a Hoy'),
      logro.tickets > 0 && el('a', { class: 'enlace', href: '#ajustes' }, 'Canjear tus tickets'));
    poner('luz', nombre, dibujo.nodo, cobro);
    dibujo.nodo.style.setProperty('--apertura', `${MS_APERTURA}ms`);
    dibujo.poner('abierto', logro.rareza);
    scrollTo(0, 0);
    nombre.focus();
    anunciar(`Cofre ${NOMBRE_COFRE[logro.rareza].toLowerCase()}.`);
    vibrar(logro.rareza === 'comun' ? 80 : [80, 50, 80, 50, 250]);
  }
}
