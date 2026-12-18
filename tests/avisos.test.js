import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crearTema, enlaceParaSuscribirse, textosDelDia } from '../datos/avisos.js';

test('el tema es secreto, largo y válido para ntfy', () => {
  const tema = crearTema();
  assert.match(tema, /^metanoia-[a-z2-9]{18}$/);
  assert.notEqual(tema, crearTema());
  assert.equal(enlaceParaSuscribirse('t1'), 'ntfy://ntfy.sh/t1?display=METANOIA');
});

test('el personaje nombra lo primero del día, o pide anotar lo pendiente', () => {
  assert.equal(textosDelDia('abrir la cotización de Ruiz y anotar las medidas').manana,
    'Buenos días. Lo primero: abrir la cotización de Ruiz y anotar las medidas. Solo el primer gesto.');
  assert.match(textosDelDia(null).manana, /pendiente del negocio/);
  assert.equal(textosDelDia(null).noche, 'Cerremos. ¿Qué va primero mañana?');
  assert.equal(textosDelDia(null).busqueda, 'Te esperaba. Algo pequeño y ganamos el día.');
});

// ---- Hito 5: avisos del zorro ----
import {
  accionesDe, debeBajar, destinoDe, leerRuta, necesitaBusqueda, planDeAvisos, respuestaDe, TOPE_DIARIO,
} from '../reglas/avisos.js';

const FECHAS = ['2026-12-18', '2026-12-19', '2026-12-20'];
const porDia = (plan) => FECHAS.map((_, dia) => plan.programar.filter((a) => a.dia === dia).map((a) => a.tipo));

test('nunca más de 3 avisos al día, pase lo que pase', () => {
  for (const ganado of [false, true]) for (const cerrado of [false, true]) for (const reducido of [false, true]) {
    for (const tipos of porDia(planDeAvisos({ fechas: FECHAS, ganado, cerrado, reducido }))) {
      assert.ok(tipos.length <= TOPE_DIARIO, JSON.stringify({ ganado, cerrado, reducido, tipos }));
    }
  }
});

test('un día normal: mañana, recordatorio y noche; pasado mañana el recordatorio es la búsqueda', () => {
  assert.deepEqual(porDia(planDeAvisos({ fechas: FECHAS })), [
    ['manana', 'seguimiento', 'noche'], ['manana', 'seguimiento', 'noche'], ['manana', 'busqueda', 'noche'],
  ]);
});

test('con el día ganado o cerrado se cancela lo que ya no hace falta', () => {
  const plan = planDeAvisos({ fechas: FECHAS, ganado: true, cerrado: true });
  assert.deepEqual(porDia(plan)[0], []);
  for (const id of ['seguimiento-2026-12-18', 'noche-2026-12-18', 'busqueda-2026-12-18', 'regreso']) assert.ok(plan.cancelar.includes(id), id);
});

test('tras 3 avisos seguidos sin respuesta, un solo aviso al día', () => {
  assert.deepEqual(porDia(planDeAvisos({ fechas: FECHAS, reducido: true })), [['manana'], ['manana'], ['busqueda']]);
  const enviados = [1, 2, 3].map((n) => ({ id: `manana-2026-12-1${n}`, en: n }));
  assert.equal(debeBajar(enviados, [], 10), true);
  assert.equal(debeBajar(enviados, [{ aviso: 'manana-2026-12-12' }], 10), false, 'contestar cualquiera vuelve a lo normal');
  assert.equal(debeBajar(enviados.slice(1), [], 10), false, 'con menos de 3 no se baja');
  assert.equal(debeBajar(enviados, [], 2), false, 'los que no han llegado no cuentan');
  assert.equal(debeBajar([...enviados, { id: 'fin-abc', en: 4 }], [], 10), true, 'el aviso del temporizador no cuenta');
});

test('los botones: Voy abre el taller y Hoy no puedo se anota sin abrir la app', () => {
  const [voy, noPuedo, cuesta] = accionesDe('manana-2026-12-18', { app: 'https://x.github.io/metanoia/', servidor: 'https://ntfy.sh', tema: 't' });
  assert.equal(voy.action, 'view');
  assert.equal(voy.url, 'https://x.github.io/metanoia/#respuesta/manana-2026-12-18.voy');
  assert.equal(destinoDe('manana-2026-12-18', 'voy'), '#mazmorra');
  assert.deepEqual(leerRuta('manana-2026-12-18.voy'), { aviso: 'manana-2026-12-18', respuesta: 'voy' });
  assert.equal(noPuedo.action, 'http');
  assert.equal(noPuedo.url, 'https://ntfy.sh/t-r');
  assert.equal(noPuedo.body, 'manana-2026-12-18|no-puedo');
  assert.equal(destinoDe('manana-2026-12-18', 'cuesta'), '#hoy/cuesta');
  assert.equal(cuesta.label, 'Me cuesta');
  assert.equal(destinoDe('noche-2026-12-18', 'abrir'), '#noche');
  assert.equal(destinoDe('manana-2026-12-18', 'abrir'), '#hoy');
});

test('una respuesta guardada en ntfy se lee aunque la app no se haya abierto', () => {
  assert.deepEqual(respuestaDe({ id: 'abc', time: 1797571800, message: 'manana-2026-12-18|no-puedo' }),
    { id: 'ntfy:abc', aviso: 'manana-2026-12-18', respuesta: 'no-puedo', en: new Date(1797571800000).toISOString(), via: 'aviso' });
  assert.equal(respuestaDe({ id: 'x', time: 1, message: 'cualquier cosa' }), null);
});

test('el vigilante busca solo cuando ya no queda ningún aviso por llegar', () => {
  assert.equal(necesitaBusqueda([{ event: 'message', time: 200 }], 100), false);
  assert.equal(necesitaBusqueda([{ event: 'message', time: 50 }, { event: 'open', time: 300 }], 100), true);
  assert.equal(necesitaBusqueda([], 100), true);
});
