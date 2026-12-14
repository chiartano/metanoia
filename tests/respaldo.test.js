import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NOMBRES } from '../datos/esquema.js';
import { crearRespaldo, leerRespaldo, nombreArchivo } from '../datos/respaldo.js';

const vacio = () => Object.fromEntries(NOMBRES.map((n) => [n, []]));
const comoTexto = (cambios) => JSON.stringify({ ...crearRespaldo(vacio()), ...cambios });

test('exportar y volver a leer conserva todos los registros', () => {
  const datos = vacio();
  datos.perfil.push({ id: 'perfil', nombre: 'Íñigo «ñ»' });
  datos.eventos_xp.push({ id: 'e1', fecha: '2026-12-14', xp_final: 30, multiplicadores: { combo: 1.1 } });
  datos.dias.push({ fecha: '2026-12-14', ganado: true });
  assert.deepEqual(leerRespaldo(JSON.stringify(crearRespaldo(datos))), datos);
});

test('rechaza archivos que no son un respaldo', () => {
  for (const texto of ['', '{', 'null', '[]', '42', '{}', '{"app":"otra","almacenes":{}}']) {
    assert.throws(() => leerRespaldo(texto), /METANOIA/, texto);
  }
});

test('rechaza un respaldo de una versión más nueva', () => {
  assert.throws(() => leerRespaldo(comoTexto({ formato: 99 })), /más nueva/);
});

test('rechaza un respaldo al que le falta una parte o trae registros sin clave', () => {
  const sinDias = vacio();
  delete sinDias.dias;
  assert.throws(() => leerRespaldo(comoTexto({ almacenes: sinDias })), /«dias»/);
  for (const malo of [null, {}, { id: '' }, { id: 7 }]) {
    assert.throws(() => leerRespaldo(comoTexto({ almacenes: { ...vacio(), misiones: [malo] } })), /«misiones»/);
  }
});

test('un respaldo anterior al personaje se puede importar; uno nuevo debe traerlo', () => {
  const viejo = vacio();
  delete viejo.personaje;
  delete viejo.evitaciones;
  viejo.dias.push({ fecha: '2026-12-01', ganado: true });
  assert.deepEqual(leerRespaldo(comoTexto({ formato: 1, almacenes: viejo })), { ...vacio(), dias: viejo.dias });
  assert.throws(() => leerRespaldo(comoTexto({ almacenes: viejo })), /«personaje»/);
});

test('el nombre del archivo usa la fecha local', () => {
  assert.equal(nombreArchivo(new Date(2026, 0, 5, 23, 59)), 'metanoia-2026-01-05.json');
});
