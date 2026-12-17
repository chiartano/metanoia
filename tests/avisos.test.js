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
    'Buenos días. Lo primero: abrir la cotización de Ruiz y anotar las medidas. 5 minutos.');
  assert.match(textosDelDia(null).manana, /pendiente del negocio/);
  assert.equal(textosDelDia(null).noche, 'Cerremos. ¿Qué va primero mañana?');
  assert.match(textosDelDia(null).regreso, /Te esperaba/);
});
