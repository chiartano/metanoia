import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tareaEncogida } from '../reglas/encogimiento.js';
import { diasSinGanar } from '../reglas/racha.js';

const HOY = '2026-12-18';
const sesion = (fecha, minutos, mision_id = 'm1', resultado = 'avance') => ({
  mision_id, fecha, minutos, resultado, fin: `${fecha}T12:00:00Z`, tarea: { titulo: 'Plano de Gómez', atributo: 'negocio' },
});

test('tres días seguidos de sesiones de 5 o 6 minutos hacen que el zorro pregunte por la tarea', () => {
  const cortas = [sesion('2026-12-15', 5), sesion('2026-12-16', 6), sesion('2026-12-17', 5)];
  assert.deepEqual(tareaEncogida(cortas, HOY), { mision_id: 'm1', titulo: 'Plano de Gómez', atributo: 'negocio' });
  assert.ok(tareaEncogida([...cortas.slice(1), sesion(HOY, 6)], HOY), 'también contando hoy');
});

test('no pregunta si un día fue más largo, si faltó un día o si son tareas distintas', () => {
  assert.equal(tareaEncogida([sesion('2026-12-15', 5), sesion('2026-12-16', 14), sesion('2026-12-17', 5)], HOY), null);
  assert.equal(tareaEncogida([sesion('2026-12-14', 5), sesion('2026-12-16', 5), sesion('2026-12-17', 5)], HOY), null);
  assert.equal(tareaEncogida([sesion('2026-12-15', 5, 'a'), sesion('2026-12-16', 5, 'b'), sesion('2026-12-17', 5, 'a')], HOY), null);
  assert.equal(tareaEncogida([sesion('2026-12-15', 2, 'm1', 'salida_libre'), sesion('2026-12-16', 5), sesion('2026-12-17', 5)], HOY), null,
    'salir antes del minuto 5 no cuenta como sesión');
});

test('días sin ganar desde el último ganado', () => {
  assert.equal(diasSinGanar([{ fecha: '2026-12-15', ganado: true }], HOY), 2);
  assert.equal(diasSinGanar([{ fecha: '2026-12-17', ganado: true }], HOY), 0);
  assert.equal(diasSinGanar([], HOY), 0);
});
