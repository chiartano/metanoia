import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ATRIBUTOS, DIFICULTADES } from '../reglas/misiones.js';
import { conPlantilla, PLANTILLAS } from '../reglas/plantillas.js';

const borrador = (titulo) => ({ titulo, atributo: 'mente', dificultad: 'media', primer_paso: '', disparador: null });

test('cada plantilla tiene atributo, dificultad sin plan obligatorio y primer paso', () => {
  for (const { atributo, lista } of PLANTILLAS) {
    assert.ok(ATRIBUTOS.includes(atributo));
    for (const p of lista) {
      assert.ok(DIFICULTADES.includes(p.dificultad) && p.dificultad !== 'dura', p.titulo);
      assert.ok(p.primer_paso, p.titulo);
    }
  }
  assert.equal(PLANTILLAS[0].atributo, 'negocio', 'los clientes van primero');
});

test('lo escrito desde una plantilla toma su atributo, dificultad y primer paso', () => {
  const m = conPlantilla(borrador('Confirmar fecha de instalacion con: Pérez, baño'));
  assert.equal(m.atributo, 'negocio');
  assert.equal(m.dificultad, 'facil');
  assert.match(m.primer_paso, /fecha que sí puedes cumplir/);
  assert.equal(m.titulo, 'Confirmar fecha de instalacion con: Pérez, baño', 'el título no cambia');
});

test('sin plantilla, o con primer paso propio, no toca nada', () => {
  assert.deepEqual(conPlantilla(borrador('Llamar a mamá')), borrador('Llamar a mamá'));
  const propio = { ...borrador('Responder a: Gómez'), primer_paso: 'Mandar foto' };
  assert.equal(conPlantilla(propio).primer_paso, 'Mandar foto');
});
