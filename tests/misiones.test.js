import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nuevoJefe } from '../datos/jefes.js';
import { nuevaMision } from '../datos/misiones.js';
import { adivinarAtributo, textoAMisiones } from '../ia/sin-ia.js';
import {
  ATRIBUTOS, exigePlan, iniciosEvitados, jefePrincipal, lunesDe, opcionDeJefe, opcionDeMision, validarMision,
} from '../reglas/misiones.js';

const HOY = '2026-12-14'; // lunes
const borrador = (cambios = {}) => ({ titulo: 'Leer', atributo: 'mente', dificultad: 'media', ...cambios });
const PLAN = { cuando: 'termine de almorzar', entonces: 'abro el archivo', hora: '' };

test('cada línea es una misión media, sin viñetas ni líneas vacías', () => {
  const misiones = textoAMisiones('- llamar a mamá\n\n  2) pagar   la factura \n• leer\n   \n3 informes pendientes');
  assert.deepEqual(misiones.map((m) => m.titulo), ['Llamar a mamá', 'Pagar la factura', 'Leer', '3 informes pendientes']);
  assert.ok(misiones.every((m) => m.dificultad === 'media' && m.disparador === null));
  assert.deepEqual(textoAMisiones(' \n '), []);
});

test('el atributo sale de palabras clave, con o sin tildes', () => {
  const casos = {
    'Enviar la cotización al cliente': 'negocio', 'Ir al GIMNASIO': 'cuerpo', 'Estudiar inglés': 'mente',
    'Grabar el video': 'creacion', 'Llamar a mamá': 'vinculos', 'Ordenar el cuarto': 'calma',
    'Llamar al cliente por la factura': 'negocio',
  };
  for (const [texto, atributo] of Object.entries(casos)) assert.equal(adivinarAtributo(texto), atributo, texto);
});

test('palabras parecidas no confunden, y sin pistas se usa el atributo por defecto', () => {
  assert.equal(adivinarAtributo('Comprar papel', 'calma'), 'calma');
  assert.equal(adivinarAtributo('Hacer eso a tiempo primero', 'cuerpo'), 'cuerpo');
  assert.ok(ATRIBUTOS.includes(adivinarAtributo('xyz')));
});

test('una misión dura no se puede guardar sin su plan completo', () => {
  assert.equal(exigePlan('dura'), true);
  assert.equal(exigePlan('media'), false);
  for (const disparador of [null, { cuando: 'x', entonces: '' }, { cuando: '', entonces: 'x' }]) {
    assert.throws(() => nuevaMision(borrador({ dificultad: 'dura', disparador }), HOY), /plan/);
  }
  assert.equal(nuevaMision(borrador({ dificultad: 'dura', disparador: PLAN }), HOY).disparador, PLAN);
});

test('no se guardan misiones sin título, atributo o dificultad válidos', () => {
  for (const malo of [{ titulo: '' }, { atributo: 'fuerza' }, { dificultad: 'épica' }]) {
    assert.throws(() => validarMision(borrador(malo)));
  }
});

test('una misión nueva arranca pendiente, con la fecha de hoy y sin XP', () => {
  const mision = nuevaMision(borrador(), HOY);
  assert.deepEqual([mision.estado, mision.creada, mision.veces_pospuesta], ['pendiente', HOY, 0]);
  assert.ok(!Object.keys(mision).some((clave) => clave.includes('xp')));
});

test('el jefe nuevo reparte 100 de vida y ofrece su primer golpe sin hacer', () => {
  const jefe = nuevoJefe({ titulo: 'Declaración', atributo: 'negocio', golpes: ['A', 'B', 'C'].map((t) => ({ titulo: t })), disparador: PLAN }, HOY);
  assert.deepEqual(jefe.golpes.map((g) => g.hp), [34, 33, 33]);
  assert.equal(opcionDeJefe(jefe, '2026-12-17').titulo, 'A');
  assert.equal(opcionDeJefe(jefe, '2026-12-17').diasPendiente, 3);
  assert.equal(opcionDeJefe(jefe, '2026-12-17').esGolpe, true);
  jefe.golpes[0].hecho_en = HOY;
  assert.equal(opcionDeJefe(jefe, HOY).titulo, 'B');
  jefe.golpes.forEach((g) => { g.hecho_en = HOY; });
  assert.equal(opcionDeJefe(jefe, HOY), undefined);
});

test('los días pendientes nunca son negativos', () => {
  assert.equal(opcionDeMision({ ...borrador(), creada: '2026-12-20' }, HOY).diasPendiente, 0);
});

test('el jefe principal es el que vence antes, y los derrotados no cuentan', () => {
  const jefe = (id, vence, creado, derrotado_en = null) => ({ id, vence, creado, derrotado_en });
  assert.equal(jefePrincipal([]), null);
  assert.equal(jefePrincipal([jefe('a', null, '2026-01-01'), jefe('b', '2026-12-30', '2026-12-01')]).id, 'b');
  assert.equal(jefePrincipal([{ ...jefe('a', null, '2026-01-01'), archivado_en: HOY }]), null);
  assert.equal(jefePrincipal([jefe('a', null, '2026-02-01'), jefe('b', null, '2026-01-01')]).id, 'b');
  assert.equal(jefePrincipal([jefe('a', null, '2026-02-01'), jefe('b', null, '2026-01-01', HOY)]).id, 'a');
});

test('la semana va de lunes a domingo', () => {
  assert.equal(lunesDe('2026-12-14'), '2026-12-14');
  assert.equal(lunesDe('2026-12-20'), '2026-12-14');
  assert.equal(lunesDe('2026-12-21'), '2026-12-21');
});

test('los inicios de la semana solo cuentan tareas evitadas y sesiones que pasaron el minuto 5', () => {
  const sesion = (fecha, resultado, evitada = true) => ({ fecha, resultado, evitada });
  assert.equal(iniciosEvitados([
    sesion('2026-12-14', 'inicio'), sesion('2026-12-20', 'hecho'), sesion('2026-12-16', 'abandono'),
    sesion('2026-12-15', 'salida_libre'), sesion('2026-12-15', null), sesion('2026-12-15', 'hecho', false),
    sesion('2026-12-13', 'hecho'), sesion('2026-12-21', 'hecho'),
  ], '2026-12-17'), 3);
});
