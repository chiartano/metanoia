import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  apostar, convieneJefe, diasEvitado, dividir, esEvitada, estaDerrotado, estaEnfurecido, propuestasDeJefe, repartirVida, resolverApuesta,
  ticketsPorGolpe, ticketsPorInicio, validarJefe, vidaRestante,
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

test('la app propone convertir en jefe una tarea pospuesta 3 veces', () => {
  const mision = (id, cambios) => ({ id, estado: 'pendiente', dificultad: 'media', veces_pospuesta: 0, creada: '2026-12-13', ...cambios });
  const misiones = [
    mision('dos', { veces_pospuesta: 2 }), mision('tres', { veces_pospuesta: 3 }),
    mision('dura', { dificultad: 'dura', creada: '2026-12-09' }), mision('dura-nueva', { dificultad: 'dura' }),
    mision('hecha', { veces_pospuesta: 5, estado: 'hecha' }), mision('no', { veces_pospuesta: 5, sin_proponer: true }),
  ];
  assert.deepEqual(propuestasDeJefe(misiones, '2026-12-14').map((m) => m.id), ['dura', 'tres']);
});

test('los golpes reparten la vida por tamaño; con uno dado, solo cambian de nombre', () => {
  const golpe = (id, tamano = 'normal', titulo = id) => ({ id, titulo, tamano });
  assert.deepEqual(dividir([golpe('a'), golpe('b'), golpe('c')]).map((g) => g.hp), [34, 33, 33]);
  const nuevos = dividir([golpe('a', 'corto'), golpe('b'), golpe('c'), golpe('d', 'largo')]);
  assert.deepEqual(nuevos.map((g) => g.hp), [13, 25, 25, 37]);

  const empezado = nuevos.map((g, i) => ({ ...g, hecho_en: i === 0 ? '2026-12-14' : null }));
  const otra = dividir([golpe('a', 'largo'), golpe('b', 'largo', 'Otro'), golpe('c')], empezado);
  assert.deepEqual(otra.map((g) => [g.titulo, g.hp, g.hecho_en]),
    [['a', 13, '2026-12-14'], ['Otro', 25, null], ['c', 25, null], ['d', 37, null]]);
});

test('un jefe necesita su plan aunque sea fácil, y un nombre en cada golpe', () => {
  const jefe = {
    titulo: 'Tesis', atributo: 'mente', dificultad: 'facil', golpes: [{ titulo: 'Abrir' }],
    disparador: { cuando: 'llegue a casa', entonces: 'entro a la mazmorra' },
  };
  assert.equal(validarJefe(jefe), jefe);
  assert.throws(() => validarJefe({ ...jefe, disparador: null }), /plan/);
  assert.throws(() => validarJefe({ ...jefe, golpes: [{ titulo: '' }] }), /golpe/);
});

test('apostar descuenta los tickets y exige saldo, fecha y una sola apuesta', () => {
  const jefe = { id: 'j', vence: '2026-12-20', derrotado_en: null, apuesta: null };
  const inventario = { id: 'inventario', tickets: 5, fragmentos: 1, titulos: [], titulo_activo: null };
  const cambios = apostar(jefe, 4, inventario, '2026-12-14');
  assert.deepEqual(cambios.jefes[0].apuesta, { tickets: 4, hasta: '2026-12-20' });
  assert.deepEqual(cambios.inventario, [{ ...inventario, tickets: 1 }]);
  for (const malos of [0, -1, 1.5, 6, NaN]) assert.throws(() => apostar(jefe, malos, inventario, '2026-12-14'), RangeError);
  assert.throws(() => apostar({ ...jefe, vence: null }, 1, inventario, '2026-12-14'), /fecha/);
  assert.throws(() => apostar(jefe, 1, inventario, '2026-12-21'), /fecha/);
  assert.throws(() => apostar(cambios.jefes[0], 1, inventario, '2026-12-14'), /ya tiene/);
  assert.throws(() => apostar({ ...jefe, archivado_en: '2026-12-14' }, 1, inventario, '2026-12-14'), /en pie/);
});

test('el trofeo cuenta los días que se evitó', () => {
  assert.equal(diasEvitado({ creado: '2026-12-01', derrotado_en: '2026-12-14' }), 13);
});
