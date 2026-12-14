// El testigo: una persona que sabe del compromiso. La app solo abre WhatsApp con el texto;
// a quién se envía lo elige el usuario allá, y aquí no se guarda.
import { marcarTestigo } from '../datos/jefes.js';
import { diasEvitado } from '../reglas/jefes.js';
import { cuantos, fechaLarga } from './formato.js';
import { el } from './ui.js';

const compromiso = ({ titulo, vence }) => [
  `Me comprometo a derrotar algo que llevo tiempo evitando: «${titulo}».`,
  vence && `Mi fecha es el ${fechaLarga(vence)}.`,
  'Pregúntame cómo voy.',
].filter(Boolean).join(' ');

function victoria(jefe) {
  const dias = diasEvitado(jefe);
  return dias > 0
    ? `Lo logré. Derroté «${jefe.titulo}» después de evitarlo ${cuantos(dias, 'día', 'días')}.`
    : `Lo logré. Derroté «${jefe.titulo}».`;
}

const enlace = (texto, atributos, rotulo) => el('a', {
  href: `https://wa.me/?text=${encodeURIComponent(texto)}`, target: '_blank', rel: 'noopener noreferrer', ...atributos,
}, rotulo);

export const enlaceDeCompromiso = (jefe, alEnviar) => enlace(compromiso(jefe), {
  class: 'boton boton-enlace',
  // Solo es un recordatorio: si no se guarda, el mensaje sale igual.
  onclick: () => { marcarTestigo(jefe.id).then(alEnviar).catch(() => {}); },
}, jefe.testigo ? 'Volver a enviarlo' : 'Enviar por WhatsApp');

export const enlaceDeVictoria = (jefe) =>
  enlace(victoria(jefe), { class: 'enlace' }, jefe.testigo ? 'Contarle a tu testigo' : 'Contárselo a alguien');
