// La ficha de un jefe: su vida, sus golpes, la apuesta y el testigo.
import { leer } from '../datos/db.js';
import { leerInventario } from '../datos/inventario.js';
import { apostarPorJefe, archivarJefe, PartidaEnCurso, recuperarJefe } from '../datos/jefes.js';
import { leerPerfil } from '../datos/perfil.js';
import { CONFIG } from '../reglas/config.js';
import { diasEvitado, estaEnfurecido, pagoDeApuesta, resolverApuesta } from '../reglas/jefes.js';
import { estaVivo, opcionDeJefe } from '../reglas/misiones.js';
import { campoTexto } from './campos.js';
import { cuantos, enDecimal, fechaLarga, tickets } from './formato.js';
import { sello } from './sello.js';
import { textoDeVida } from './tarjeta-jefe.js';
import { enlaceDeCompromiso, enlaceDeVictoria } from './testigo.js';
import { avisar, confirmar, el } from './ui.js';

export const titulo = 'Jefe';
export const seccion = 'jefes';

const alFallar = (error) =>
  avisar(error instanceof PartidaEnCurso ? error.message : 'No se pudo guardar. Inténtalo de nuevo.');

const listaDeGolpes = (golpes) => el('ol', { class: 'lista' }, ...golpes.map((g) =>
  el('li', { class: g.hecho_en ? 'golpe-fila golpe-hecho' : 'golpe-fila' },
    el('span', { class: 'fila-texto' },
      el('span', {}, g.titulo),
      g.hecho_en && el('span', { class: 'ayuda' }, `Dado el ${fechaLarga(g.hecho_en)}`)),
    el('span', { class: 'proximo-cuenta' }, `${g.hp} de vida`))));

const TEXTO_APUESTA = {
  pendiente: ({ tickets: n, hasta }) =>
    `Apostaste ${tickets(n)}. Si lo derrotas a más tardar el ${fechaLarga(hasta)}, recibes ${pagoDeApuesta(n)}.`,
  ganada: ({ tickets: n }) => `Apostaste ${tickets(n)} y recibiste ${pagoDeApuesta(n)}.`,
  perdida: ({ tickets: n, hasta }) =>
    `La apuesta era hasta el ${fechaLarga(hasta)} y la mazmorra se quedó con ${tickets(n)}. Los golpes pagan igual.`,
};

function formaDeApuesta(jefe, hoy, saldo, recargar) {
  if (!jefe.vence || jefe.vence < hoy) {
    return [
      el('p', { class: 'suave' }, 'Para apostar, ponle una fecha límite de hoy en adelante.'),
      el('a', { class: 'boton boton-enlace', href: `#jefe-editar/${jefe.id}` }, 'Poner fecha'),
    ];
  }
  if (saldo === 0) return [el('p', { class: 'suave' }, 'Necesitas al menos 1 ticket para apostar.')];

  const cantidad = campoTexto('Tickets que apuestas', {
    valor: '1', type: 'number', min: '1', max: String(saldo), step: '1', inputmode: 'numeric', obligatorio: true,
    enterkeyhint: 'done',
    ayuda: `Tienes ${saldo}. Si lo derrotas a más tardar el ${fechaLarga(jefe.vence)}, recibes ${CONFIG.jefes.pago_apuesta} por cada uno.`,
  });
  return [el('form', {
    class: 'grupo',
    onsubmit: async (e) => {
      e.preventDefault();
      const n = Number(cantidad.leer());
      const seguro = await confirmar({
        titulo: `¿Apostar ${tickets(n)}?`,
        texto: `Salen ya de tu saldo. Si «${jefe.titulo}» cae a más tardar el ${fechaLarga(jefe.vence)}, recibes ${pagoDeApuesta(n)}. Si no, los pierdes.`,
        accion: 'Apostar',
      });
      if (!seguro) return;
      try {
        await apostarPorJefe(jefe.id, n);
        avisar('Apuesta hecha.');
        recargar();
      } catch (error) {
        alFallar(error);
      }
    },
  }, cantidad.nodo, el('button', { class: 'boton' }, 'Apostar'))];
}

function datosDelJefe(jefe, hoy) {
  if (jefe.archivado_en) return [el('p', { class: 'suave' }, 'Archivado.')];
  if (jefe.derrotado_en) {
    const dias = diasEvitado(jefe);
    return [
      el('p', { class: 'subida' }, `Derrotado el ${fechaLarga(jefe.derrotado_en)}`),
      dias > 0 && el('p', { class: 'suave' }, `Lo evitaste ${cuantos(dias, 'día', 'días')}.`),
    ];
  }
  const furia = estaEnfurecido(jefe, hoy) ? ` Enfurecido, sus golpes pagan ×${enDecimal(CONFIG.multiplicadores.enfurecido)}.` : '';
  return [
    el('p', { class: 'jefe-vida' }, textoDeVida(jefe, hoy)),
    jefe.vence && el('p', { class: 'suave' }, `Fecha límite: ${fechaLarga(jefe.vence)}.${furia}`),
    el('p', { class: 'suave' }, `Tu plan: cuando ${jefe.disparador.cuando}, ${jefe.disparador.entonces}.`),
  ];
}

export async function mostrar({ id = '', hoy, recargar }) {
  const [jefe, { hardcore }, { tickets: saldo }] = await Promise.all([leer('jefes', id), leerPerfil(), leerInventario()]);
  if (!jefe) {
    location.replace('#jefes');
    return el('div');
  }
  const vivo = estaVivo(jefe);

  async function archivar() {
    try {
      await archivarJefe(jefe.id);
      location.hash = '#jefes';
      avisar('Jefe archivado.', {
        duracion: 8000,
        accion: 'Deshacer',
        alTocar: () => recuperarJefe(jefe.id).then(() => { location.hash = `#jefe/${jefe.id}`; }).catch(alFallar),
      });
    } catch (error) {
      alFallar(error);
    }
  }

  const apuesta = jefe.apuesta
    ? [el('p', {}, TEXTO_APUESTA[resolverApuesta(jefe.apuesta, jefe.derrotado_en, hoy).estado](jefe.apuesta))]
    : vivo && hardcore.apuestas && formaDeApuesta(jefe, hoy, saldo, recargar);

  return el('div', { class: 'ficha' },
    el('div', { class: jefe.derrotado_en ? 'ficha-sello trofeo' : 'ficha-sello' }, sello(jefe.titulo, jefe.golpes)),
    el('div', { class: 'elegida' }, el('h1', { tabindex: '-1' }, jefe.titulo), ...datosDelJefe(jefe, hoy).filter(Boolean)),
    vivo && el('a', {
      class: 'boton boton-luz boton-grande boton-enlace', href: `#mazmorra/${opcionDeJefe(jefe, hoy).id}`,
    }, 'Dar el siguiente golpe'),
    el('section', { 'aria-labelledby': 'jefe-golpes' },
      el('h2', { id: 'jefe-golpes' }, 'Golpes'), listaDeGolpes(jefe.golpes)),
    apuesta && el('section', { class: 'grupo', 'aria-labelledby': 'jefe-apuesta' },
      el('h2', { id: 'jefe-apuesta' }, 'Apuesta'), ...apuesta),
    !jefe.archivado_en && el('section', { class: 'grupo', 'aria-labelledby': 'jefe-testigo' },
      el('h2', { id: 'jefe-testigo' }, 'Testigo'),
      ...(vivo ? [
        el('p', { class: 'suave' }, jefe.testigo
          ? `Abriste tu compromiso en WhatsApp el ${fechaLarga(jefe.testigo.avisado_en)}.`
          : 'Cuéntaselo a alguien. Se abre WhatsApp con el mensaje escrito y tú eliges a quién.'),
        enlaceDeCompromiso(jefe, recargar),
      ] : [enlaceDeVictoria(jefe)])),
    vivo && el('div', { class: 'acciones' },
      el('a', { class: 'boton boton-enlace', href: `#jefe-editar/${jefe.id}` }, 'Editar jefe'),
      el('button', { type: 'button', class: 'enlace', onclick: archivar }, 'Archivar jefe')));
}
