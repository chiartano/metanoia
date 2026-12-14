import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cabeOtraTentacion, canjear, inventarioDe, validarTentacion } from '../reglas/inventario.js';
import { iniciosPorSemana, totalIniciosEvitados } from '../reglas/misiones.js';
import { metas, sumarPremios, tituloPorId, titulosPorHitos } from '../reglas/titulos.js';

const NADA = { inicios: 0, dias_ganados: 0, jefes: 0, nivel: 1 };

test('los títulos de hitos llegan al cumplir la meta y no se repiten', () => {
  assert.deepEqual(titulosPorHitos(NADA, []), []);
  const [id] = titulosPorHitos({ ...NADA, dias_ganados: 7 }, []);
  assert.equal(tituloPorId(id).nombre, 'En pie');
  assert.deepEqual(titulosPorHitos({ ...NADA, dias_ganados: 29 }, [id]), []);
  assert.equal(titulosPorHitos({ inicios: 999, dias_ganados: 999, jefes: 999, nivel: 999 }, []).length, metas().length);
});

test('ningún título comparte id', () => {
  let inventario = inventarioDe();
  inventario = sumarPremios(inventario, { fragmentos: 300, titulos: 50 }, () => 0).inventario;
  const ids = [...metas().map((m) => m.id), ...inventario.titulos];
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => tituloPorId(id)?.nombre));
});

test('3 fragmentos se convierten solos en un título raro', () => {
  const dos = sumarPremios(inventarioDe(), { fragmentos: 2 });
  assert.deepEqual([dos.inventario.fragmentos, dos.titulos], [2, []]);
  const tres = sumarPremios(dos.inventario, { fragmentos: 1 }, () => 0);
  assert.deepEqual([tres.inventario.fragmentos, tres.titulos.length], [0, 1]);
  assert.equal(tituloPorId(tres.titulos[0]).rareza, 'raro');
  assert.equal(tres.inventario.titulo_activo, tres.titulos[0], 'el primero se muestra solo');
  const otro = sumarPremios(tres.inventario, { fragmentos: 3 }, () => 0);
  assert.notEqual(otro.titulos[0], tres.titulos[0]);
  assert.equal(otro.inventario.titulo_activo, tres.titulos[0], 'no cambia el que el usuario muestra');
});

test('cuando ya no quedan títulos raros, los fragmentos se conservan', () => {
  const { inventario } = sumarPremios(inventarioDe(), { fragmentos: 300 }, () => 0);
  assert.equal(sumarPremios(inventario, { fragmentos: 3 }, () => 0).inventario.fragmentos, inventario.fragmentos + 3);
});

test('canjear una tentación descuenta sus tickets y deja registro', () => {
  const dota = validarTentacion({ id: 't1', nombre: '1 hora de Dota', precio_tickets: 2 });
  const guardado = { ...inventarioDe(), tickets: 3, titulos: ['x'] };
  const { inventario, canjes } = canjear(dota, guardado, { id: 'c1', fecha: '2026-12-14' });
  assert.deepEqual(inventario, [{ ...guardado, tickets: 1 }]);
  assert.deepEqual(canjes, [{ id: 'c1', tentacion_id: 't1', nombre: '1 hora de Dota', fecha: '2026-12-14', tickets: 2 }]);
  assert.throws(() => canjear(dota, inventario[0], { id: 'c2', fecha: '2026-12-14' }), /No alcanzan/);
});

test('una tentación necesita nombre y un precio entero', () => {
  for (const precio of [0, -1, 1.5, 100, NaN]) {
    assert.throws(() => validarTentacion({ nombre: 'Dota', precio_tickets: precio }), RangeError);
  }
  assert.throws(() => validarTentacion({ nombre: '', precio_tickets: 1 }), /nombre/);
  assert.equal(cabeOtraTentacion([1, 2]), true);
  assert.equal(cabeOtraTentacion([1, 2, 3]), false);
});

test('inicios de las últimas semanas, de la más antigua a la actual', () => {
  const s = (fecha, resultado = 'inicio', evitada = true) => ({ fecha, resultado, evitada });
  const sesiones = [s('2026-12-14'), s('2026-12-13'), s('2026-12-07'), s('2026-12-08', 'salida_libre'),
    s('2026-12-08', 'hecho', false), s('2026-12-08', null), s('2026-01-01')];
  assert.deepEqual(iniciosPorSemana(sesiones, '2026-12-16', 3), [
    { desde: '2026-11-30', inicios: 0 }, { desde: '2026-12-07', inicios: 2 }, { desde: '2026-12-14', inicios: 1 },
  ]);
  assert.equal(totalIniciosEvitados(sesiones), 4);
});
