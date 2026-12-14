import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tenir } from '../pantallas/tenir.js';

const CLAVE = '#00b140';
const tenido = (punto, color = '#f1ead0') => {
  const pixeles = Uint8ClampedArray.from(punto);
  tenir(pixeles, CLAVE, color);
  return [...pixeles];
};

test('el verde de la camiseta pasa a ser el color elegido', () => {
  assert.deepEqual(tenido([0, 177, 64, 255]), [241, 234, 208, 255]);
  assert.deepEqual(tenido([0, 177, 64, 120], '#4b4a55'), [75, 74, 85, 120], 'conserva la transparencia del borde');
});

test('las sombras de la camiseta siguen siendo sombras', () => {
  const [r, g, b] = tenido([0, 140, 51, 255]);
  assert.ok(Math.abs(r - 241 * 0.79) < 3 && Math.abs(g - 234 * 0.79) < 3 && Math.abs(b - 208 * 0.79) < 3, `${r} ${g} ${b}`);
});

test('la piel, el pelo, el pantalón y lo transparente no cambian', () => {
  for (const punto of [[217, 189, 184, 255], [59, 12, 49, 255], [93, 90, 107, 255], [251, 247, 228, 255], [0, 0, 0, 0], [0, 177, 64, 0]]) {
    assert.deepEqual(tenido(punto), punto);
  }
});
