import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diasEntre, fechaDeJuego, sumarDias } from '../reglas/fecha.js';
import { calcularRacha, cerrarDias, regresoActivo } from '../reglas/racha.js';

const ganados = (desde, cantidad) =>
  Array.from({ length: cantidad }, (_, i) => ({ fecha: sumarDias(desde, i), ganado: true }));

test('el día del juego cambia a las 4 a. m.', () => {
  assert.equal(fechaDeJuego(new Date(2026, 11, 15, 3, 59)), '2026-12-14');
  assert.equal(fechaDeJuego(new Date(2026, 11, 15, 4, 0)), '2026-12-15');
  assert.equal(fechaDeJuego(new Date(2027, 0, 1, 1, 0)), '2026-12-31');
});

test('las cuentas de días cruzan meses y años bisiestos', () => {
  assert.equal(diasEntre('2026-12-30', '2027-01-02'), 3);
  assert.equal(diasEntre('2028-02-28', '2028-03-01'), 2);
  assert.equal(sumarDias('2026-12-31', 1), '2027-01-01');
});

test('la racha cuenta días ganados seguidos', () => {
  assert.deepEqual(calcularRacha([]), { racha: 0, escudos: 0, dias_ganados: 0 });
  assert.deepEqual(calcularRacha(ganados('2026-12-01', 5)), { racha: 5, escudos: 0, dias_ganados: 5 });
});

test('un escudo por cada 7 días ganados, máximo 2', () => {
  const escudos = (n) => calcularRacha(ganados('2026-01-01', n)).escudos;
  assert.deepEqual([6, 7, 13, 14, 21, 70].map(escudos), [0, 1, 1, 2, 2, 2]);
});

test('el escudo se usa solo y conserva la racha', () => {
  const dias = ganados('2026-12-01', 7);
  const cerrados = cerrarDias(dias, '2026-12-09');
  assert.deepEqual(cerrados, [
    { fecha: '2026-12-08', ganado: false, rescate: false, escudo_usado: true, racha_cero: false },
  ]);
  assert.deepEqual(calcularRacha([...dias, ...cerrados]), { racha: 7, escudos: 0, dias_ganados: 7 });
});

test('sin escudo la racha baja a la mitad, hacia abajo', () => {
  const dias = ganados('2026-12-01', 5);
  const tras = (hoy) => calcularRacha([...dias, ...cerrarDias(dias, hoy)]);
  assert.deepEqual(tras('2026-12-07'), { racha: 2, escudos: 0, dias_ganados: 5 });
  assert.equal(tras('2026-12-08').racha, 1);
  assert.equal(tras('2026-12-09').racha, 0);
});

test('con «racha a cero» baja a 0, pero el escudo también protege', () => {
  const cinco = ganados('2026-12-01', 5);
  assert.equal(calcularRacha([...cinco, ...cerrarDias(cinco, '2026-12-07', true)]).racha, 0);
  const siete = ganados('2026-12-01', 7);
  assert.equal(calcularRacha([...siete, ...cerrarDias(siete, '2026-12-09', true)]).racha, 7);
});

test('cambiar «racha a cero» después no reescribe los días ya cerrados', () => {
  const dias = ganados('2026-12-01', 4);
  const conMitad = [...dias, ...cerrarDias(dias, '2026-12-06', false)];
  assert.deepEqual(cerrarDias(conMitad, '2026-12-06', true), []);
  assert.equal(calcularRacha(conMitad).racha, 2);
});

test('hoy no se cierra hasta que termina', () => {
  const dias = ganados('2026-12-01', 3);
  assert.deepEqual(cerrarDias(dias, '2026-12-03'), []);
  assert.deepEqual(cerrarDias(dias, '2026-12-04'), []);
  assert.deepEqual(cerrarDias([], '2026-12-04'), []);
});

test('los días ganados nunca bajan', () => {
  const dias = ganados('2026-12-01', 10);
  assert.equal(calcularRacha([...dias, ...cerrarDias(dias, '2027-02-01')]).dias_ganados, 10);
});

test('el regreso se activa tras 2 días sin ganar y dura el día en que se vuelve', () => {
  const dias = ganados('2026-12-01', 3);
  assert.equal(regresoActivo([], '2026-12-04'), false);
  assert.equal(regresoActivo(dias, '2026-12-04'), false);
  assert.equal(regresoActivo(dias, '2026-12-05'), false);
  assert.equal(regresoActivo(dias, '2026-12-06'), true);
  const conRegreso = [...dias, ...cerrarDias(dias, '2026-12-06'), { fecha: '2026-12-06', ganado: true }];
  assert.equal(regresoActivo(conRegreso, '2026-12-06'), true, 'sigue activo el resto del día');
  assert.equal(regresoActivo(conRegreso, '2026-12-07'), false);
});

// ---- La racha que se ve: días seguidos de verdad ----
import { diasSeguidos } from '../reglas/racha.js';

test('la racha que se ve cuenta solo días ganados seguidos, sin escudos', () => {
  const ganado = (fecha) => ({ fecha, ganado: true });
  const dias = [ganado('2026-12-12'), ganado('2026-12-13'), ganado('2026-12-14'),
    { fecha: '2026-12-15', ganado: false, escudo_usado: true }];
  assert.deepEqual(diasSeguidos(dias, '2026-12-15'), { racha: 3, hoyGanado: false }, 'hoy sigue en juego');
  assert.deepEqual(diasSeguidos(dias, '2026-12-17'), { racha: 0, hoyGanado: false }, 'ayer y antier sin entrar: cero');
  assert.deepEqual(diasSeguidos([...dias, ganado('2026-12-17')], '2026-12-17'), { racha: 1, hoyGanado: true });
  assert.deepEqual(diasSeguidos([ganado('2026-12-14'), ganado('2026-12-15')], '2026-12-15'), { racha: 2, hoyGanado: true });
});
