// Las tentaciones: la dopamina rápida, con su precio en tickets ganados haciendo.
import { archivarTentacion, canjearTentacion, guardarTentacion, leerInventario, leerTentaciones } from '../datos/inventario.js';
import { CONFIG } from '../reglas/config.js';
import { cabeOtraTentacion, precioSugerido } from '../reglas/inventario.js';
import { campoTexto } from './campos.js';
import { cuantos, tickets } from './formato.js';
import { avisar, confirmar, el } from './ui.js';

const noSeGuardo = () => avisar('No se pudo guardar. Inténtalo de nuevo.');

function editar(tentacion, alCambiar) {
  const nombre = campoTexto('¿Qué te ganas?', {
    valor: tentacion?.nombre, ayuda: 'Con su medida. Por ejemplo: 1 hora de Dota.', obligatorio: true, maxlength: '60',
  });
  const precio = campoTexto('Precio en tickets', {
    valor: String(tentacion?.precio_tickets ?? precioSugerido()),
    type: 'number', min: '1', max: String(CONFIG.tentaciones.precio_maximo), step: '1', inputmode: 'numeric',
    enterkeyhint: 'done', obligatorio: true,
  });
  const cerrar = () => dialogo.close();
  const intentar = async (trabajo, aviso) => {
    try {
      await trabajo();
      cerrar();
      alCambiar();
      avisar(aviso);
    } catch {
      noSeGuardo();
    }
  };
  const dialogo = el('dialog', { 'aria-labelledby': 'tentacion-titulo' },
    el('h1', { id: 'tentacion-titulo' }, tentacion ? 'Editar tentación' : 'Nueva tentación'),
    el('form', {
      class: 'editor',
      onsubmit: (e) => {
        e.preventDefault();
        intentar(() => guardarTentacion({
          id: tentacion?.id, nombre: nombre.leer(), precio_tickets: Number(precio.leer()),
        }), 'Tentación guardada.');
      },
    },
    nombre.nodo,
    precio.nodo,
    el('div', { class: 'botones' },
      el('button', { type: 'button', class: 'boton', onclick: cerrar }, 'Cancelar'),
      el('button', { class: 'boton boton-luz' }, 'Guardar')),
    tentacion && el('button', {
      type: 'button', class: 'enlace', onclick: () => intentar(() => archivarTentacion(tentacion), 'Tentación quitada.'),
    }, 'Quitar tentación')));
  dialogo.addEventListener('close', () => dialogo.remove());
  document.body.append(dialogo);
  dialogo.showModal();
}

// La sección completa, lista para poner en Ajustes. Se vuelve a pintar sola.
export async function seccionTentaciones() {
  const nodo = el('section', { class: 'grupo', 'aria-labelledby': 'tentaciones-titulo' });

  async function canjear(tentacion) {
    const seguro = await confirmar({
      titulo: tentacion.nombre,
      texto: `Se descuentan ${tickets(tentacion.precio_tickets)} de tu saldo.`.replace('Se descuentan 1 ', 'Se descuenta 1 '),
      accion: 'Canjear',
    });
    if (!seguro) return;
    try {
      const quedan = await canjearTentacion(tentacion);
      await pintar();
      avisar(`Te la ganaste. ${quedan === 1 ? 'Te queda' : 'Te quedan'} ${tickets(quedan)}.`, { duracion: 6000 });
    } catch {
      noSeGuardo();
    }
  }

  function fila(tentacion, saldo) {
    const falta = tentacion.precio_tickets - saldo;
    return el('li', { class: 'tentacion' },
      el('button', { type: 'button', class: 'fila', onclick: () => editar(tentacion, pintar), 'aria-label': `Editar ${tentacion.nombre}` },
        el('span', { class: 'fila-texto' },
          el('span', {}, tentacion.nombre),
          el('span', { class: 'ayuda' }, falta > 0
            ? `${tickets(tentacion.precio_tickets)}, te ${falta === 1 ? 'falta' : 'faltan'} ${falta}`
            : tickets(tentacion.precio_tickets)))),
      el('button', {
        type: 'button', class: 'boton', disabled: falta > 0, onclick: () => canjear(tentacion), 'aria-label': `Canjear ${tentacion.nombre}`,
      }, 'Canjear'));
  }

  async function pintar() {
    const [{ tickets: saldo }, lista] = await Promise.all([leerInventario(), leerTentaciones()]);
    nodo.replaceChildren(
      el('h2', { id: 'tentaciones-titulo' }, 'Tentaciones'),
      el('p', {}, `Tienes ${tickets(saldo)}.`),
      lista.length > 0
        ? el('ul', { class: 'lista' }, ...lista.map((t) => fila(t, saldo)))
        : el('p', { class: 'suave' }, 'Escribe lo que te distrae y ponle precio. Los tickets se ganan empezando lo que evitas.'),
      ...(cabeOtraTentacion(lista)
        ? [el('button', { type: 'button', class: 'boton', onclick: () => editar(null, pintar) },
          lista.length > 0 ? 'Agregar otra' : 'Agregar una tentación')]
        : [el('p', { class: 'ayuda' }, `Puedes tener hasta ${cuantos(CONFIG.tentaciones.maximo, 'tentación', 'tentaciones')}.`)]));
  }

  await pintar();
  return nodo;
}
