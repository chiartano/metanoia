import assert from 'node:assert/strict';
import { test } from 'node:test';
import { piezasPorGanar, tirarPieza } from '../reglas/piezas.js';
import { revisionDeSemana } from '../reglas/revision.js';

const DESDE = '2026-12-18T10:00:00.000Z';
const sesion = (id, fin, resultado = 'avance', atributo = 'negocio', minutos = 7) => ({
  id, fin, resultado, minutos, fecha: fin.slice(0, 10), mision_id: 'm1', tarea: { titulo: 'Plano de Gómez', atributo },
});

test('una pieza por sesión que contó, desde que existen las piezas', () => {
  const personaje = { piezas_desde: DESDE, piezas: [] };
  const sesiones = [
    sesion('vieja', '2026-12-17T15:00:00.000Z'),
    sesion('a', '2026-12-18T15:00:00.000Z'),
    sesion('b', '2026-12-18T16:00:00.000Z', 'salida_libre'),
    sesion('c', '2026-12-18T17:00:00.000Z', 'hecho'),
  ];
  assert.deepEqual(piezasPorGanar({ sesiones, dias: [], personaje }).map((p) => p.fuente), ['sesion:a', 'sesion:c']);
  const yaTiene = { ...personaje, piezas: [{ fuente: 'sesion:a', fecha: '2026-12-18', id: 'x' }] };
  assert.deepEqual(piezasPorGanar({ sesiones, dias: [], personaje: yaTiene }).map((p) => p.fuente), ['sesion:c']);
});

test('un día ganado sin sesión (rescate u obra) también deja pieza', () => {
  const personaje = { piezas_desde: DESDE, piezas: [] };
  const dias = [{ fecha: '2026-12-19', ganado: true }, { fecha: '2026-12-17', ganado: true }, { fecha: '2026-12-20', ganado: false }];
  assert.deepEqual(piezasPorGanar({ sesiones: [], dias, personaje }).map((p) => p.fuente), ['dia:2026-12-19']);
  const conSesion = [sesion('a', '2026-12-19T15:00:00.000Z')];
  assert.deepEqual(piezasPorGanar({ sesiones: conSesion, dias, personaje }).map((p) => p.fuente), ['sesion:a'], 'si hubo sesión, esa es la pieza del día');
});

test('la tirada no es predecible, prefiere el cuarto en la primera del día y no repite', () => {
  const faltan = [
    { id: 'pin', atributo: 'constancia', sitio: 'pin' },
    { id: 'taza', atributo: 'negocio', lugar: [1, 2, 3] },
    { id: 'pesa', atributo: 'cuerpo', lugar: [1, 2, 3] },
    { id: 'lapiz', atributo: 'negocio', sitio: 'oreja' },
  ];
  for (let i = 0; i < 50; i++) assert.ok(tirarPieza(faltan, { atributo: 'negocio', primeraDelDia: true }).lugar);
  const salieron = new Set(Array.from({ length: 200 }, () => tirarPieza(faltan, { atributo: 'negocio', primeraDelDia: false }).id));
  assert.ok(salieron.size >= 3, `salieron ${[...salieron]}`);
  assert.equal(tirarPieza([], { atributo: 'negocio' }), null);
});

test('la revisión de los domingos: días ganados, negocio y razones', () => {
  const hoy = '2026-12-20'; // domingo
  const r = revisionDeSemana({
    dias: [{ fecha: '2026-12-14', ganado: true }, { fecha: '2026-12-16', ganado: true }, { fecha: '2026-12-13', ganado: true }],
    sesiones: [
      sesion('a', '2026-12-14T15:00:00.000Z', 'avance', 'negocio', 12),
      sesion('b', '2026-12-16T15:00:00.000Z', 'hecho', 'negocio', 20),
      sesion('c', '2026-12-16T18:00:00.000Z', 'hecho', 'calma', 6),
      sesion('d', '2026-12-12T15:00:00.000Z', 'hecho', 'negocio', 50),
    ],
    misiones: [{ id: 'z', titulo: 'Cobrar a Ruiz', atributo: 'negocio', estado: 'hecha', hecha_en: '2026-12-18' }],
    evitaciones: [
      { fecha: '2026-12-15', razon: 'miedo' }, { fecha: '2026-12-17', razon: 'miedo' },
      { fecha: '2026-12-18', razon: 'aburre' }, { fecha: '2026-12-19', razon: 'bien' },
    ],
  }, hoy);
  assert.equal(r.desde, '2026-12-14');
  assert.equal(r.dias_ganados, 2);
  assert.equal(r.minutos, 38);
  assert.deepEqual(r.negocio, [
    { titulo: 'Plano de Gómez', minutos: 32, veces: 2, hecha: true },
    { titulo: 'Cobrar a Ruiz', minutos: 0, veces: 0, hecha: true },
  ]);
  assert.deepEqual(r.razones, [{ razon: 'miedo', veces: 2 }, { razon: 'aburre', veces: 1 }]);
  assert.equal(r.razones_de_la_semana, true);
});
