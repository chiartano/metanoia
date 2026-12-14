import assert from 'node:assert/strict';
import { test } from 'node:test';
import { candidatas, elegirMision, pesoDe } from '../reglas/seleccion.js';
import { secuencia, semilla } from './azar-fijo.js';

const mision = (id, cambios = {}) => ({ id, dificultad: 'facil', atributo: 'mente', diasPendiente: 0, ...cambios });

test('peso = dificultad × evitación × golpe × foco', () => {
  assert.equal(pesoDe(mision('a')), 1);
  assert.equal(pesoDe(mision('a', { dificultad: 'media' })), 1.5);
  assert.equal(pesoDe(mision('a', { dificultad: 'dura' })), 2.5);
  assert.equal(pesoDe(mision('a', { diasPendiente: 10 })), 2);
  assert.equal(pesoDe(mision('a', { esGolpe: true })), 2);
  assert.equal(pesoDe(mision('a'), ['mente']), 1.2);
  assert.equal(pesoDe(mision('a', { dificultad: 'dura', diasPendiente: 30, esGolpe: true }), ['mente']), 18);
});

test('solo compiten las 5 de mayor peso', () => {
  const opciones = [3, 9, 1, 7, 5, 8, 2].map((dias) => mision(`d${dias}`, { diasPendiente: dias }));
  assert.deepEqual(candidatas(opciones).map((o) => o.id), ['d9', 'd8', 'd7', 'd5', 'd3']);
  assert.equal(opciones[0].id, 'd3', 'no altera la lista original');
});

test('el azar recorre las candidatas según su peso', () => {
  const opciones = [mision('a'), mision('b', { esGolpe: true })]; // pesos: b = 2, a = 1
  assert.equal(elegirMision(opciones, { azar: secuencia(0.66) }).id, 'b');
  assert.equal(elegirMision(opciones, { azar: secuencia(0.67) }).id, 'a');
  assert.equal(elegirMision(opciones, { azar: secuencia(0.999999) }).id, 'a');
});

test('en muchas partidas la proporción sigue los pesos', () => {
  const azar = semilla(3);
  const opciones = [mision('a'), mision('b', { esGolpe: true })];
  let b = 0;
  for (let i = 0; i < 30_000; i++) if (elegirMision(opciones, { azar }).id === 'b') b++;
  assert.ok(Math.abs(b / 30_000 - 2 / 3) < 0.01);
});

test('cambiar de misión no repite la rechazada, salvo que sea la única', () => {
  const opciones = [mision('a'), mision('b')];
  assert.equal(elegirMision(opciones, { rechazada: 'a', azar: secuencia(0) }).id, 'b');
  assert.equal(elegirMision([opciones[0]], { rechazada: 'a', azar: secuencia(0) }).id, 'a');
  assert.equal(elegirMision([]), null);
});
