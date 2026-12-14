import { guardarMisiones } from '../datos/misiones.js';
import { leerPerfil } from '../datos/perfil.js';
import { textoAMisiones } from '../ia/sin-ia.js';
import { camposMision } from './campos.js';
import { avisar, el } from './ui.js';

export const titulo = 'Captura';

// Se conserva mientras la app siga abierta, por si el usuario sale sin guardar.
let texto = '';

const cuantas = (n) => (n === 1 ? '1 misión' : `${n} misiones`);

export async function mostrar({ hoy }) {
  const { atributos_foco } = await leerPerfil();
  const raiz = el('div', {});

  function escribir() {
    const area = el('textarea', {
      id: 'captura-texto',
      rows: '7',
      required: true,
      'data-enfoque': true,
      'aria-describedby': 'captura-ayuda',
      oninput: () => { texto = area.value; area.setCustomValidity(''); },
    });
    area.value = texto;

    raiz.replaceChildren(el('form', {
      class: 'grupo',
      onsubmit: (e) => {
        e.preventDefault();
        const borradores = textoAMisiones(texto, atributos_foco[0]);
        if (borradores.length > 0) {
          revisar(borradores);
        } else {
          area.setCustomValidity('Escribe al menos una cosa pendiente.');
          area.reportValidity();
        }
      },
    },
    el('h1', { tabindex: '-1' }, 'Captura'),
    el('div', { class: 'campo' },
      el('label', { for: 'captura-texto' }, '¿Qué tienes en la cabeza?'),
      area,
      el('p', { id: 'captura-ayuda', class: 'ayuda' }, 'Una cosa por línea.')),
    el('button', { class: 'boton boton-oro' }, 'Convertir en misiones')));
  }

  function revisar(borradores) {
    const tarjetas = new Map();
    const lista = el('ul', { class: 'tarjetas' });
    const guardar = el('button', { class: 'boton boton-oro' });
    const contar = () => { guardar.textContent = `Guardar ${cuantas(tarjetas.size)}`; };

    const quitar = (tarjeta) => {
      tarjetas.delete(tarjeta);
      tarjeta.remove();
      if (tarjetas.size === 0) escribir();
      else contar();
      raiz.querySelector('h1').focus();
    };

    for (const borrador of borradores) {
      const campos = camposMision(borrador);
      const tarjeta = el('li', { class: 'tarjeta' },
        campos.nodo,
        el('button', {
          type: 'button', class: 'enlace', 'aria-label': `Quitar ${borrador.titulo}`, onclick: () => quitar(tarjeta),
        }, 'Quitar'));
      tarjetas.set(tarjeta, campos);
      lista.append(tarjeta);
    }
    contar();

    raiz.replaceChildren(el('form', {
      class: 'grupo',
      onsubmit: async (e) => {
        e.preventDefault();
        guardar.disabled = true;
        try {
          const total = tarjetas.size;
          await guardarMisiones([...tarjetas.values()].map((c) => c.leer()), hoy);
          texto = '';
          avisar(total === 1 ? 'Misión guardada.' : `${cuantas(total)} guardadas.`);
          location.hash = '#hoy';
        } catch {
          guardar.disabled = false;
          avisar('No se pudo guardar. Inténtalo de nuevo.');
        }
      },
    },
    el('h1', { tabindex: '-1' }, 'Revisa y guarda'),
    el('p', { class: 'suave' }, 'Corrige solo lo que haga falta.'),
    lista,
    el('div', { class: 'acciones-fijas' },
      el('button', {
        type: 'button', class: 'boton', onclick: () => { escribir(); raiz.querySelector('textarea').focus(); },
      }, 'Volver'),
      guardar)));
    scrollTo(0, 0);
    raiz.querySelector('h1').focus();
  }

  escribir();
  return raiz;
}
