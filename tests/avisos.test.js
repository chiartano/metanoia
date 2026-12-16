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
  assert.match(textosDelDia('Enviar cotización a: Ruiz').manana, /«Enviar cotización a: Ruiz»/);
  assert.match(textosDelDia(null).manana, /pendiente del negocio/);
  assert.match(textosDelDia(null).regreso, /No esperes al lunes/);
});
