import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nuevoCierre, PASOS, primeroDeHoy, primeroSinCierre, revisarPaso, textoDelPrimero } from '../reglas/cierre.js';
import { pedidoDe } from '../reglas/personaje.js';

const CATALOGO = JSON.parse(readFileSync(new URL('../datos/personaje.json', import.meta.url), 'utf8'));
const HOY = '2026-12-14';
const RUIZ = { id: 'm1', titulo: 'Enviar cotización a Ruiz', atributo: 'negocio', dificultad: 'media', diasPendiente: 2, esGolpe: false };
const VIEJA = { id: 'm2', titulo: 'Cobrar el saldo a Gómez', atributo: 'negocio', dificultad: 'facil', diasPendiente: 9, esGolpe: false, primer_paso: 'Busca el valor pendiente.' };
const CUARTO = { id: 'm3', titulo: 'Despejar el escritorio', atributo: 'calma', dificultad: 'facil', diasPendiente: 20, esGolpe: false };
const PASO = 'Abrir la cotización de Ruiz y anotar las medidas';
const anoche = nuevoCierre({ fecha: '2026-12-13', opcion: RUIZ, primer_paso: `  ${PASO} ` }, new Date(2026, 11, 13, 20));

test('el cierre de la noche es para el día siguiente', () => {
  assert.equal(anoche.para, HOY);
  assert.equal(anoche.opcion_id, 'm1');
  assert.equal(anoche.primer_paso, PASO);
});

test('el paso de mañana debe ser concreto', () => {
  assert.equal(revisarPaso(PASO, RUIZ.titulo), null);
  assert.match(revisarPaso('La cotización', RUIZ.titulo), /verbo/);
  assert.match(revisarPaso('Enviar cotización a Ruiz.', RUIZ.titulo), /nombre de la tarea/);
  assert.match(revisarPaso(PASOS[0], RUIZ.titulo), /«…»/);
  for (const plantilla of PASOS) assert.ok(plantilla.includes('…'), plantilla);
});

test('lo elegido anoche es lo primero de hoy, si sigue pendiente', () => {
  assert.equal(primeroDeHoy(anoche, [VIEJA, RUIZ], HOY).opcion, RUIZ);
  assert.equal(primeroDeHoy(anoche, [VIEJA], HOY), null, 'ya no está pendiente');
  assert.equal(primeroDeHoy(anoche, [RUIZ], '2026-12-15'), null, 'era para otro día');
});

test('sin cierre va la tarea del negocio que lleva más tiempo pendiente', () => {
  assert.equal(primeroSinCierre([RUIZ, CUARTO, VIEJA]).opcion, VIEJA);
  assert.equal(primeroSinCierre([CUARTO]), null);
});

test('el aviso de la mañana lleva el paso, en minúscula y sin punto', () => {
  assert.equal(textoDelPrimero(primeroDeHoy(anoche, [RUIZ], HOY)), 'abrir la cotización de Ruiz y anotar las medidas');
  assert.equal(textoDelPrimero(primeroSinCierre([VIEJA])), 'busca el valor pendiente');
  assert.equal(textoDelPrimero(primeroSinCierre([RUIZ])), '«Enviar cotización a Ruiz»');
});

test('el zorro pide primero lo que se decidió anoche', () => {
  const situacion = { eventos: [], opciones: [VIEJA, RUIZ, CUARTO], foco: [], desde: '2026-11-01', hoy: HOY, cierre: anoche };
  const pedido = pedidoDe(CATALOGO, situacion);
  assert.equal(pedido.opcion.id, 'm1');
  assert.equal(pedido.opcion.primer_paso, PASO);
  assert.match(pedido.texto, /como quedamos anoche: abrir la cotización de Ruiz/);
  const yaTrabajado = { ...situacion, eventos: [{ fecha: HOY, atributo: 'negocio', xp_contada: 10 }] };
  assert.notEqual(pedidoDe(CATALOGO, yaTrabajado)?.texto, pedido.texto, 'tras trabajar el negocio hoy, sigue el orden normal');
});
