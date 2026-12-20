import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tenir } from '../pantallas/tenir.js';

// Una camiseta azul oscuro de tres puntos (normal, sombra, luz) y un punto de piel.
const camiseta = () => Uint8ClampedArray.from([50, 52, 70, 255, 30, 31, 42, 255, 70, 73, 98, 255, 214, 140, 80, 255]);
const mascara = Uint8ClampedArray.from([255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255, 0, 0, 0, 255]);

test('lo que es camiseta pasa al color elegido', () => {
  const p = camiseta();
  tenir(p, mascara, '#f1ead0');
  assert.deepEqual([...p.slice(0, 4)], [241, 234, 208, 255]);
});

test('las sombras y las luces de la camiseta se conservan', () => {
  const p = camiseta();
  tenir(p, mascara, '#f1ead0');
  assert.ok(p[4] < 241 * 0.85, `sombra ${p[4]}`);
  assert.ok(p[8] > 241 * 1.0 || p[8] === 255, `luz ${p[8]}`);
});

test('la piel y lo transparente no cambian', () => {
  const p = camiseta();
  tenir(p, mascara, '#a3b657');
  assert.deepEqual([...p.slice(12)], [214, 140, 80, 255]);
  const vacio = Uint8ClampedArray.from([50, 52, 70, 0]);
  tenir(vacio, Uint8ClampedArray.from([255, 0, 0, 255]), '#a3b657');
  assert.deepEqual([...vacio], [50, 52, 70, 0]);
});

test('el borde de la máscara mezcla los dos colores', () => {
  const p = Uint8ClampedArray.from([50, 52, 70, 255, 50, 52, 70, 255]);
  tenir(p, Uint8ClampedArray.from([255, 0, 0, 255, 128, 0, 0, 255]), '#f1ead0');
  assert.ok(p[4] > 50 && p[4] < 241, `${p[4]}`);
});
