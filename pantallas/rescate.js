// Día malo: elegir algo de 2 minutos, hacerlo y ganar el día.
import { recogerTitulos } from '../datos/inventario.js';
import { abrirDia, opcionesParaEntrar, rescatarHoy } from '../datos/partida.js';
import { leerPerfil } from '../datos/perfil.js';
import { CONFIG, encendido } from '../reglas/config.js';
import { diaGanado, regresoActivo } from '../reglas/racha.js';
import { rescates } from '../reglas/rescate.js';
import { cuenta, novedades } from './cuenta.js';
import { cifraGrande } from './escena.js';
import { avisar, cambiarMundo, el, vibrar } from './ui.js';

export const titulo = 'Día malo';

export async function mostrar({ hoy }) {
  const raiz = el('div', { class: 'mazmorra' });
  const poner = (mundo, ...contenido) => {
    raiz.className = mundo === 'luz' ? 'botin' : 'mazmorra';
    raiz.replaceChildren(...contenido.filter(Boolean));
    cambiarMundo(raiz, mundo);
    scrollTo(0, 0);
    raiz.querySelector('h1').focus();
  };

  const [{ dias }, opciones, { atributos_foco }] = await Promise.all([abrirDia(), opcionesParaEntrar(hoy), leerPerfil()]);
  if (diaGanado(dias, hoy)) {
    location.replace('#hoy');
    return raiz;
  }
  const bono = regresoActivo(dias, hoy);
  elegir();
  return raiz;

  function elegir() {
    poner('muro',
      el('h1', { tabindex: '-1' }, 'Hoy cuenta'),
      el('p', { class: 'suave' }, 'Elige algo de 2 minutos y gana el día.'),
      el('div', { class: 'momentos' }, ...rescates(opciones, atributos_foco).map((rescate) =>
        el('button', { type: 'button', class: 'momento', onclick: () => hacer(rescate) },
          rescate.titulo,
          rescate.detalle && el('span', { class: 'ayuda' }, rescate.detalle)))),
      el('a', { class: 'enlace', href: '#hoy' }, 'Volver al recibidor'));
  }

  function hacer(rescate) {
    const hecho = el('button', {
      type: 'button',
      class: 'boton boton-luz boton-grande',
      onclick: async () => {
        hecho.disabled = true;
        try {
          const logro = await rescatarHoy(rescate);
          // Si falla, se anuncian después en Hoy: el día ya quedó ganado.
          celebrar({ ...logro, titulos: await recogerTitulos().catch(() => []) });
        } catch {
          hecho.disabled = false;
          avisar('No se pudo guardar. Inténtalo de nuevo.');
        }
      },
    }, 'Hecho');
    poner('madera',
      el('div', { class: 'rescate-tarea' },
        el('h1', { tabindex: '-1' }, rescate.titulo),
        rescate.detalle && el('p', {}, rescate.detalle),
        el('p', { class: 'suave' }, 'Sin reloj. Cuando termines, vuelve y toca Hecho.')),
      hecho,
      el('button', { type: 'button', class: 'enlace', onclick: elegir }, 'Elegir otra'));
  }

  function celebrar(logro) {
    vibrar([80, 60, 160]);
    poner('luz',
      el('h1', { tabindex: '-1' }, 'Ganaste el día'),
      cifraGrande(logro.dias_ganados, logro.dias_ganados === 1 ? 'día ganado' : 'días ganados'),
      el('div', { class: 'cobro' },
        ...(encendido('xp') ? [...novedades(logro), cuenta(logro)] : []),
        el('a', { class: 'boton boton-luz boton-grande', href: opciones.length > 0 ? '#mazmorra' : '#captura' }, 'Entrar'),
        bono && encendido('xp') && el('p', { class: 'ayuda' }, `Tu bono sigue activo: XP ×${CONFIG.multiplicadores.regreso} hoy.`),
        el('a', { class: 'enlace', href: '#hoy' }, 'Volver al recibidor')));
  }
}
