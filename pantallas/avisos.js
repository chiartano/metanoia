// Ajustes de los avisos del personaje: activarlos, suscribirse en ntfy y elegir las horas.
import { activarAvisos, avisoDePrueba, desactivarAvisos, enlaceParaSuscribirse } from '../datos/avisos.js';
import { cambiarPerfil, leerPerfil } from '../datos/perfil.js';
import { avisar, el } from './ui.js';

const PLAY_STORE = 'https://play.google.com/store/apps/details?id=io.heckel.ntfy';

function campoHora(id, texto, valor, clave) {
  return el('div', { class: 'campo' },
    el('label', { for: id }, texto),
    el('input', {
      id,
      type: 'time',
      value: valor,
      required: true,
      onchange: async (e) => {
        if (!e.target.value) return;
        const { avisos } = await leerPerfil();
        await cambiarPerfil({ avisos: { ...avisos, [clave]: e.target.value } });
        avisar('Guardado. Se programa al volver a Hoy.');
      },
    }));
}

// Desde esta hora el recibidor ofrece «Cerrar el día», y llega el aviso de la noche.
const horaDeLaNoche = (avisos) => el('div', {},
  campoHora('aviso-noche', 'Cierre de la noche', avisos.noche ?? '20:00', 'noche'),
  el('p', { class: 'ayuda' }, 'Mejor antes de la hora en que sueles empezar a jugar o ver videos.'));

export function seccionAvisos({ avisos }, recargar) {
  const titulo = el('h2', { id: 'tus-avisos' }, 'Avisos del personaje');
  if (!avisos.tema) {
    return el('section', { class: 'grupo', 'aria-labelledby': 'tus-avisos' },
      titulo,
      el('p', { class: 'suave' },
        'El zorro te escribe por la mañana con lo primero que toca, vuelve a preguntar si no has empezado y te invita '
        + 'a cerrar el día en la noche. Nunca más de 3 avisos al día, con botones para contestar sin abrir la app. '
        + 'Si pasas dos días sin aparecer, te busca.'),
      horaDeLaNoche(avisos),
      el('button', {
        type: 'button',
        class: 'boton boton-luz',
        onclick: async () => {
          await activarAvisos();
          recargar();
        },
      }, 'Activar avisos'));
  }

  return el('section', { class: 'grupo', 'aria-labelledby': 'tus-avisos' },
    titulo,
    el('ol', { class: 'pasos' },
      el('li', {}, 'Instala la app gratuita ntfy. ', el('a', { href: PLAY_STORE, target: '_blank', rel: 'noopener' }, 'Abrir Play Store')),
      el('li', {}, 'Vuelve aquí y toca «Conectar con ntfy». Acepta la suscripción.'),
      el('li', {}, 'Toca «Enviar aviso de prueba». Si llega, ya quedó.')),
    el('a', { class: 'boton boton-luz boton-enlace', href: enlaceParaSuscribirse(avisos.tema) }, 'Conectar con ntfy'),
    el('button', {
      type: 'button',
      class: 'boton',
      onclick: async (e) => {
        const boton = e.currentTarget;
        boton.disabled = true;
        try {
          await avisoDePrueba();
          avisar('Enviado. Debe llegar en unos segundos.');
        } catch {
          avisar('No se pudo enviar. Revisa la conexión.');
        } finally {
          boton.disabled = false;
        }
      },
    }, 'Enviar aviso de prueba'),
    campoHora('aviso-manana', 'Mensaje de la mañana', avisos.manana, 'manana'),
    campoHora('aviso-seguimiento', 'Si no has empezado, vuelve a escribir a las', avisos.seguimiento, 'seguimiento'),
    horaDeLaNoche(avisos),
    el('p', { class: 'ayuda' },
      `Tu tema secreto en ntfy es ${avisos.tema}. Los avisos pasan por ntfy.sh y llevan el nombre de la tarea; `
      + 'nadie más los ve si no conoce ese nombre.'),
    el('p', { class: 'ayuda' },
      'Si quieres que el zorro te busque también cuando pasas más de 3 días sin abrir la app, guarda ese tema en GitHub '
      + 'como secreto con el nombre NTFY_TEMA. ',
      el('a', { href: 'https://github.com/chiartano/metanoia/settings/secrets/actions/new', target: '_blank', rel: 'noopener' }, 'Abrir GitHub')),
    el('button', {
      type: 'button',
      class: 'enlace',
      onclick: async () => {
        await desactivarAvisos();
        avisar('Avisos desactivados.');
        recargar();
      },
    }, 'Desactivar avisos'));
}
