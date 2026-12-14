import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nivelDeXp, progreso, regaloDeNivel, regalosAlSubir, xpParaNivel } from '../reglas/niveles.js';

test('la curva general coincide con la tabla de la especificación', () => {
  const tabla = { 1: 0, 2: 150, 5: 1583, 10: 6285, 20: 22386, 30: 45938, 50: 112053 };
  for (const [nivel, xp] of Object.entries(tabla)) assert.equal(xpParaNivel(Number(nivel)), xp, `nivel ${nivel}`);
});

test('la curva de atributos es 100 × (L − 1)^1,6', () => {
  assert.equal(xpParaNivel(2, 'atributo'), 100);
  assert.equal(xpParaNivel(3, 'atributo'), 303);
});

test('se sube de nivel justo al llegar, ni un punto antes', () => {
  for (const curva of ['general', 'atributo']) {
    for (let nivel = 2; nivel <= 60; nivel++) {
      assert.equal(nivelDeXp(xpParaNivel(nivel, curva), curva), nivel);
      assert.equal(nivelDeXp(xpParaNivel(nivel, curva) - 1, curva), nivel - 1);
    }
  }
  assert.equal(nivelDeXp(0), 1);
});

test('la barra de nivel indica cuánto falta', () => {
  assert.deepEqual(progreso(75), { nivel: 1, desde: 0, hasta: 150, falta: 75, fraccion: 0.5 });
});

test('cada nivel nuevo arranca con un 10 % de la barra', () => {
  const [regalo, ...mas] = regalosAlSubir(140, 10);
  assert.deepEqual([regalo.nivel, mas.length], [2, 0]);
  assert.equal(regalo.xp, regaloDeNivel(2));
  assert.ok(Math.abs(progreso(150 + regalo.xp).fraccion - 0.1) < 0.005);
});

test('sin subir de nivel no hay regalo', () => {
  assert.deepEqual(regalosAlSubir(0, 149), []);
  assert.deepEqual(regalosAlSubir(150, 10), []);
});

test('subir varios niveles de golpe da un regalo por cada uno', () => {
  assert.deepEqual(regalosAlSubir(0, 1600).map((r) => r.nivel), [2, 3, 4, 5]);
});

test('un regalo que completa otro nivel también se premia', () => {
  const justoAntesDel3 = xpParaNivel(3) - 1;
  assert.deepEqual(regalosAlSubir(0, justoAntesDel3).map((r) => r.nivel), [2, 3]);
});
