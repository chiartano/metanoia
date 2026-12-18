import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ambienteDe, iniciosDeHoy, musgoDe } from '../reglas/ambiente.js';

const a = (h, m = 0) => new Date(2026, 11, 18, h, m);

test('la luz sigue la hora: madrugada, día y noche', () => {
  assert.equal(ambienteDe(a(5, 30)), 'madrugada');
  assert.equal(ambienteDe(a(4)), 'madrugada');
  assert.equal(ambienteDe(a(3, 59)), 'noche');
  assert.equal(ambienteDe(a(7)), 'dia');
  assert.equal(ambienteDe(a(18, 59)), 'dia');
  assert.equal(ambienteDe(a(19)), 'noche');
  assert.equal(ambienteDe(a(23)), 'noche');
});

test('la noche llega antes si el cierre está más temprano', () => {
  assert.equal(ambienteDe(a(18, 30), '18:00'), 'noche');
  assert.equal(ambienteDe(a(17, 59), '18:00'), 'dia');
  assert.equal(ambienteDe(a(19, 30), '21:00'), 'noche');
  assert.equal(ambienteDe(a(12), 'basura'), 'dia');
});

test('el musgo crece con lo pendiente del negocio y nada más', () => {
  const negocio = (d) => ({ atributo: 'negocio', diasPendiente: d });
  const sin = musgoDe([]);
  assert.ok(sin > 0);
  assert.equal(musgoDe([{ atributo: 'cuerpo', diasPendiente: 30 }]), sin);
  assert.ok(musgoDe([negocio(0)]) > sin);
  assert.ok(musgoDe([negocio(14)]) > musgoDe([negocio(0)]));
  assert.ok(musgoDe(Array.from({ length: 20 }, () => negocio(30))) <= 0.85);
});

test('cada inicio limpia musgo visible, sin bajar del mínimo', () => {
  const ops = [1, 2, 3].map((d) => ({ atributo: 'negocio', diasPendiente: d * 7 }));
  const antes = musgoDe(ops, 0);
  const despues = musgoDe(ops, 1);
  assert.ok(antes - despues > 0.1, `limpió ${antes - despues}`);
  assert.ok(musgoDe(ops, 2) < despues);
  assert.equal(musgoDe(ops, 50), musgoDe([], 0));
});

test('inicios de hoy: sesiones que contaron, o el día ganado sin sesión', () => {
  const hoy = '2026-12-18';
  const s = (fecha, resultado) => ({ fecha, resultado });
  assert.equal(iniciosDeHoy([s(hoy, 'avance'), s(hoy, 'hecho'), s(hoy, null), s('2026-12-17', 'hecho')], [], hoy), 2);
  assert.equal(iniciosDeHoy([], [{ fecha: hoy, ganado: true }], hoy), 1);
  assert.equal(iniciosDeHoy([], [], hoy), 0);
});
