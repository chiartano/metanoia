import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { sellar } from '../herramientas/sellar.js';

test('sw.js está sellado con los archivos actuales (si falla: npm run sellar)', () => {
  const actual = readFileSync(new URL('../sw.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(actual, sellar(actual));
});
