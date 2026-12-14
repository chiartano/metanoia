// Un jefe en una lista, y la propuesta de convertir una misión en jefe.
import { descartarPropuesta } from '../datos/jefes.js';
import { CONFIG } from '../reglas/config.js';
import { estaEnfurecido, vidaRestante } from '../reglas/jefes.js';
import { diasPendiente, opcionDeJefe } from '../reglas/misiones.js';
import { cuantos, enDecimal } from './formato.js';
import { sello } from './sello.js';
import { avisar, el } from './ui.js';

export const textoDeVida = (jefe, hoy) =>
  `${vidaRestante(jefe)} de vida${estaEnfurecido(jefe, hoy) ? ', enfurecido' : ''}`;

export const tarjetaDeJefe = (jefe, hoy, destino) => el('a', { class: 'jefe', href: destino },
  sello(jefe.titulo, jefe.golpes),
  el('span', { class: 'jefe-texto' },
    el('span', { class: 'jefe-nombre' }, jefe.titulo),
    el('span', { class: 'jefe-vida' }, textoDeVida(jefe, hoy)),
    el('span', { class: 'ayuda' }, `Siguiente golpe: ${opcionDeJefe(jefe, hoy).titulo}`)));

// Por qué se propone, con datos y sin reproche.
function motivo(mision, hoy) {
  const dias = diasPendiente(mision.creada, hoy);
  const partes = [
    dias > 0 && `lleva ${cuantos(dias, 'día', 'días')} esperando`,
    mision.veces_pospuesta > 0 && `la cambiaste ${cuantos(mision.veces_pospuesta, 'vez', 'veces')}`,
  ].filter(Boolean).join(' y ');
  return partes[0].toUpperCase() + partes.slice(1);
}

export function propuestaDeJefe(mision, hoy, alDescartar) {
  const id = `propuesta-${mision.id}`;
  return el('section', { class: 'grupo', 'aria-labelledby': id },
    el('h2', { id }, `«${mision.titulo}» parece un jefe`),
    el('p', {}, `${motivo(mision, hoy)}. Divídela en golpes: cada uno paga ×${enDecimal(CONFIG.xp.factor_golpe)} y da un ticket.`),
    el('div', { class: 'botones' },
      el('button', {
        type: 'button',
        class: 'boton',
        onclick: async (e) => {
          const boton = e.currentTarget;
          boton.disabled = true;
          try {
            await descartarPropuesta(mision);
            alDescartar();
          } catch {
            boton.disabled = false;
            avisar('No se pudo guardar. Inténtalo de nuevo.');
          }
        },
      }, 'Dejarla así'),
      el('a', { class: 'boton boton-luz', href: `#jefe-nuevo/${mision.id}` }, 'Convertirla')));
}
