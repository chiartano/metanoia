import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  convieneJefe, esEvitada, estaDerrotado, estaEnfurecido, repartirVida, resolverApuesta,
  ticketsPorGolpe, ticketsPorInicio, vidaRestante,
} from '../reglas/jefes.js';

test('una tarea es evitada desde el segundo día, y un golpe siempre', () => {
  assert.equal(esEvitada({ diasPendiente: 1 }), false);
  assert.equal(esEvitada({ diasPendiente: 2 }), true);
  assert.equal(esEvitada({ diasPendiente: 0, esGolpe: true }), true);
  assert.equal(ticketsPorInicio({ diasPendiente: 1 }), 0);
  assert.equal(ticketsPorInicio({ diasPendiente: 2 }), 1);
  assert.equal(ticketsPorGolpe(), 1);
});

test('se propone jefe al posponer 3 veces, o si es dura y lleva 5 días', () => {
  const tarea = (dificultad, veces_pospuesta) => ({ dificultad, veces_pospuesta });
  assert.equal(convieneJefe(tarea('facil', 3), 0), true);
  assert.equal(convieneJefe(tarea('facil', 2), 90), false);
  assert.equal(convieneJefe(tarea('dura', 0), 5), true);
  assert.equal(convieneJefe(tarea('dura', 0), 4), false);
});

test('la vida se reparte en enteros que suman 100', () => {
  assert.deepEqual(repartirVida([1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(repartirVida([1, 1, 1, 1]), [25, 25, 25, 25]);
  assert.deepEqual(repartirVida([10, 20, 70]), [10, 20, 70], 'si ya suman 100, no cambian');
  for (const tamanos of [[1, 1, 1, 1, 1, 1], [3, 7, 11, 13], [0.001, 1, 1], [1, 1, 1, 1, 1, 10_000]]) {
    const vida = repartirVida(tamanos);
    assert.equal(vida.reduce((a, b) => a + b), 100);
    assert.ok(vida.every((v) => Number.isInteger(v) && v >= 1), vida.join());
  }
});

test('un jefe tiene de 3 a 6 golpes con tamaño válido', () => {
  for (const malos of [[], [1, 1], [1, 1, 1, 1, 1, 1, 1], [1, 0, 1], [1, NaN, 1]]) {
    assert.throws(() => repartirVida(malos), RangeError);
  }
});

test('la vida restante y la derrota salen de los golpes', () => {
  const jefe = { golpes: [{ hp: 40, hecho_en: '2026-12-14' }, { hp: 35 }, { hp: 25, hecho_en: null }] };
  assert.equal(vidaRestante(jefe), 60);
  assert.equal(estaDerrotado(jefe), false);
  jefe.golpes.forEach((g) => { g.hecho_en = '2026-12-15'; });
  assert.equal(vidaRestante(jefe), 0);
  assert.equal(estaDerrotado(jefe), true);
  assert.equal(estaDerrotado({ golpes: [] }), false);
});

test('se enfurece a 7 días o menos de su fecha', () => {
  assert.equal(estaEnfurecido({ vence: '2026-12-22' }, '2026-12-14'), false);
  assert.equal(estaEnfurecido({ vence: '2026-12-21' }, '2026-12-14'), true);
  assert.equal(estaEnfurecido({ vence: '2026-12-01' }, '2026-12-14'), true);
  assert.equal(estaEnfurecido({ vence: null }, '2026-12-14'), false);
});

test('la apuesta paga el triple a tiempo y se pierde después de la fecha', () => {
  const apuesta = { tickets: 4, hasta: '2026-12-20' };
  assert.deepEqual(resolverApuesta(apuesta, null, '2026-12-20'), { estado: 'pendiente', tickets: 0 });
  assert.deepEqual(resolverApuesta(apuesta, '2026-12-20', '2026-12-20'), { estado: 'ganada', tickets: 12 });
  assert.deepEqual(resolverApuesta(apuesta, null, '2026-12-21'), { estado: 'perdida', tickets: 0 });
  assert.deepEqual(resolverApuesta(apuesta, '2026-12-21', '2026-12-21'), { estado: 'perdida', tickets: 0 });
});
