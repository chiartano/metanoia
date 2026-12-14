import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  aplicarDecrecientes, baseGolpe, baseInicio, baseMision, baseSesion, calcularXp, hardcoreActivo,
  multiplicadorCombo, multiplicadorEvitacion, multiplicadorRacha, previaDelDia, totales, xpFija,
} from '../reglas/xp.js';

const casi = (real, esperado) => assert.ok(Math.abs(real - esperado) < 1e-9, `${real} ≠ ${esperado}`);

test('XP base de cada acción', () => {
  assert.deepEqual(['facil', 'media', 'dura'].map(baseMision), [15, 30, 60]);
  assert.deepEqual(['facil', 'media', 'dura'].map(baseGolpe), [37.5, 75, 150]);
  assert.deepEqual([10, 25, 50].map(baseSesion), [16, 40, 80]);
  assert.throws(() => baseMision('imposible'), RangeError);
  assert.throws(() => baseSesion(7), RangeError);
});

test('el primer golpe del día solo paga en el primer inicio y entre las 4 y las 11', () => {
  assert.equal(baseInicio({ numeroInicio: 1, hora: 4 }), 50);
  assert.equal(baseInicio({ numeroInicio: 1, hora: 10 }), 50);
  assert.equal(baseInicio({ numeroInicio: 1, hora: 11 }), 30);
  assert.equal(baseInicio({ numeroInicio: 1, hora: 2 }), 30, 'la madrugada es del día anterior');
  assert.equal(baseInicio({ numeroInicio: 2, hora: 8 }), 30);
});

test('evitación: +0,1 por día con tope ×3', () => {
  casi(multiplicadorEvitacion(0), 1);
  casi(multiplicadorEvitacion(7), 1.7);
  casi(multiplicadorEvitacion(20), 3);
  casi(multiplicadorEvitacion(400), 3);
  casi(multiplicadorEvitacion(-3), 1);
});

test('combo: sube hasta el cuarto inicio', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(multiplicadorCombo), [1, 1, 1.1, 1.2, 1.3, 1.3]);
});

test('racha: +2 % por día, tope 30 % y 50 % con «racha a cero»', () => {
  casi(multiplicadorRacha(5), 1.1);
  casi(multiplicadorRacha(100), 1.3);
  casi(multiplicadorRacha(20, true), 1.4);
  casi(multiplicadorRacha(100, true), 1.5);
});

test('cada multiplicador actúa por separado sobre la misma base', () => {
  const xp = (opciones) => calcularXp({ base: 100, ...opciones }).xp_final;
  assert.equal(xp({}), 100);
  assert.equal(xp({ diasPendiente: 10 }), 200);
  assert.equal(xp({ numeroInicio: 2 }), 110);
  assert.equal(xp({ diasRacha: 10 }), 120);
  assert.equal(xp({ hardcore: { apuestas: true } }), 115);
  assert.equal(xp({ enfurecido: true }), 150);
  assert.equal(xp({ regreso: true }), 200);
  assert.equal(xp({ critico: true }), 200);
});

test('los multiplicadores se multiplican entre sí y se redondea al final', () => {
  const r = calcularXp({
    base: 30, diasPendiente: 5, numeroInicio: 3, diasRacha: 10,
    hardcore: { racha_cero: true }, enfurecido: true, regreso: true, critico: true,
  });
  // 30 × 1,5 × 1,2 × 1,2 × 1,15 × 1,5 × 2 × 2 = 447,12
  assert.equal(r.xp_final, 447);
  assert.deepEqual(Object.keys(r.multiplicadores),
    ['evitacion', 'combo', 'racha', 'hardcore', 'enfurecido', 'regreso', 'critico']);
});

test('hardcore está activo con un solo interruptor', () => {
  assert.equal(hardcoreActivo({ racha_cero: false, apuestas: false }), false);
  assert.equal(hardcoreActivo({ racha_cero: false, apuestas: true }), true);
  assert.equal(hardcoreActivo(), false);
});

test('rendimientos decrecientes: 150 al 100 %, 150 al 50 % y el resto al 20 %', () => {
  assert.equal(aplicarDecrecientes(150, 0), 150);
  assert.equal(aplicarDecrecientes(300, 0), 225);
  assert.equal(aplicarDecrecientes(400, 0), 245);
  assert.equal(aplicarDecrecientes(100, 100), 75, 'cruza el primer límite');
  assert.equal(aplicarDecrecientes(100, 500), 20);
});

test('partir la XP en muchas acciones cuenta igual que ganarla de una vez', () => {
  let previa = 0;
  let suma = 0;
  while (previa < 399) {
    suma += aplicarDecrecientes(7, previa);
    previa += 7;
  }
  assert.equal(suma, aplicarDecrecientes(previa, 0));
});

test('los totales salen del registro; la XP fija solo suma al nivel general', () => {
  const eventos = [
    { fecha: '2026-12-14', atributo: 'mente', ...calcularXp({ base: 200 }) },
    { fecha: '2026-12-14', ...xpFija(800) },
    { fecha: '2026-12-14', atributo: 'cuerpo', ...calcularXp({ base: 10 }) },
    { fecha: '2026-12-13', atributo: 'mente', ...calcularXp({ base: 40 }) },
  ];
  assert.equal(previaDelDia(eventos, 'mente', '2026-12-14'), 200, 'usa la XP sin reducir');
  assert.deepEqual(totales(eventos), { general: 175 + 800 + 10 + 40, atributos: { mente: 215, cuerpo: 10 } });
  assert.deepEqual(totales([]), { general: 0, atributos: {} });
});
