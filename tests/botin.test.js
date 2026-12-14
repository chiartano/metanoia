import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canjearFragmentos, cofreDeJefe, contadorPiedad, tirarBotin, tirarCofre } from '../reglas/botin.js';
import { CONFIG } from '../reglas/config.js';
import { secuencia, semilla } from './azar-fijo.js';

test('las tablas de probabilidad suman 100', () => {
  for (const tabla of [CONFIG.botin, CONFIG.cofre.rarezas]) {
    assert.equal(tabla.reduce((suma, fila) => suma + fila.probabilidad, 0), 100);
  }
});

test('botín: cada tramo de la tirada da su premio', () => {
  const casos = [
    [0, 'xp', 10], [0.599, 'xp', 10], [0.601, 'xp', 25], [0.849, 'xp', 25], [0.851, 'ticket', 1],
    [0.949, 'ticket', 1], [0.951, 'critico', 1], [0.989, 'critico', 1], [0.991, 'fragmento', 1], [0.99999, 'fragmento', 1],
  ];
  for (const [valor, tipo, cantidad] of casos) {
    assert.deepEqual(tirarBotin(secuencia(valor)), { tipo, cantidad }, `tirada ${valor}`);
  }
});

test('cofre: cada rareza con su contenido', () => {
  const cofre = (valor) => tirarCofre(0, secuencia(valor));
  assert.deepEqual(cofre(0.005), {
    tirada: 0.5, rareza: 'legendario', contenido: { xp: 800, tickets: 3, fragmentos: 0, titulos: 1 },
    por_piedad: false, casi_legendario: false,
  });
  assert.deepEqual(cofre(0.05).contenido, { xp: 300, tickets: 2, fragmentos: 1, titulos: 0 });
  assert.deepEqual(cofre(0.2).contenido, { xp: 120, tickets: 1, fragmentos: 0, titulos: 0 });
  assert.deepEqual(cofre(0.9).contenido, { xp: 50, tickets: 0, fragmentos: 0, titulos: 0 });
  assert.deepEqual([0.0799, 0.0801, 0.2999, 0.3001].map((v) => cofre(v).rareza), ['epico', 'raro', 'raro', 'comun']);
});

test('casi legendario: solo entre 1 y 2', () => {
  const casi = (valor) => tirarCofre(0, secuencia(valor)).casi_legendario;
  assert.deepEqual([0.0099, 0.01, 0.0199, 0.02].map(casi), [false, true, true, false]);
});

test('piedad: el cofre 60 sin legendario lo garantiza, y antes no', () => {
  assert.equal(tirarCofre(58, secuencia(0.9)).rareza, 'comun');
  const garantizado = tirarCofre(59, secuencia(0.015));
  assert.equal(garantizado.rareza, 'legendario');
  assert.equal(garantizado.por_piedad, true);
  assert.equal(garantizado.casi_legendario, false);
});

test('el contador de piedad empieza de nuevo tras un legendario e ignora los cofres de jefe', () => {
  const cofre = (dia, rareza, tipo = 'nocturno') => ({ fecha: `2026-12-${dia}`, rareza, tipo });
  assert.equal(contadorPiedad([]), 0);
  assert.equal(contadorPiedad([cofre('02', 'comun'), cofre('01', 'raro')]), 2);
  assert.equal(contadorPiedad([
    cofre('04', 'comun'), cofre('03', 'epico', 'jefe'), cofre('02', 'legendario'), cofre('01', 'comun'),
  ]), 1);
  assert.equal(contadorPiedad([cofre('02', 'legendario')]), 0);
});

test('nunca pasan 60 cofres nocturnos sin un legendario', () => {
  const azar = semilla(7);
  let sin = 0;
  let maximo = 0;
  for (let i = 0; i < 20_000; i++) {
    sin = tirarCofre(sin, azar).rareza === 'legendario' ? 0 : sin + 1;
    maximo = Math.max(maximo, sin);
  }
  assert.equal(maximo, 59);
});

test('en 200.000 tiradas las frecuencias se acercan a las publicadas', () => {
  const azar = semilla(42);
  const veces = {};
  for (let i = 0; i < 200_000; i++) {
    const { tipo, cantidad } = tirarBotin(azar);
    const { rareza } = tirarCofre(0, azar);
    for (const clave of [`${tipo}-${cantidad}`, rareza]) veces[clave] = (veces[clave] ?? 0) + 1;
  }
  const esperado = [
    ...CONFIG.botin.map((p) => [`${p.tipo}-${p.cantidad}`, p.probabilidad]),
    ...CONFIG.cofre.rarezas.map((r) => [r.rareza, r.probabilidad]),
  ];
  for (const [clave, probabilidad] of esperado) {
    const real = veces[clave] / 2000;
    assert.ok(Math.abs(real - probabilidad) < 0.4, `${clave}: ${real} % en vez de ${probabilidad} %`);
  }
});

test('el cofre de jefe es épico y 3 fragmentos dan 1 título', () => {
  assert.equal(cofreDeJefe().rareza, 'epico');
  assert.deepEqual(canjearFragmentos(2), { titulos: 0, fragmentos: 2 });
  assert.deepEqual(canjearFragmentos(7), { titulos: 2, fragmentos: 1 });
});
