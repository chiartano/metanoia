import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CONFIG } from '../reglas/config.js';
import { sumarDias } from '../reglas/fecha.js';
import { ATRIBUTOS } from '../reglas/misiones.js';
import { xpParaNivel } from '../reglas/niveles.js';
import {
  animoDe, capasDe, conversacionDe, crecer, elPrimerDia, etapaDe, gestosDe, nivelProximaEtapa, nuevaEvitacion, pedidoDe,
  personajeDe, porQueEvito, preguntaDe,
} from '../reglas/personaje.js';

const RAIZ = new URL('../', import.meta.url);
const CATALOGO = JSON.parse(readFileSync(new URL('datos/personaje.json', RAIZ), 'utf8'));
const HOY = '2026-12-14'; // lunes
const hace = (dias) => sumarDias(HOY, -dias);

const nuevo = () => personajeDe(undefined, { color: 'musgo', iniciado_en: hace(30) });
const xpEnNivel = (nivel, atributo = 'cuerpo') =>
  [{ fecha: HOY, atributo, xp_contada: xpParaNivel(nivel, 'atributo'), xp_final: xpParaNivel(nivel, 'atributo') }];
const inicio = (atributo, dias) => ({ fecha: hace(dias), atributo, xp_contada: 30 });
const opcion = (atributo, diasPendiente, otros = {}) =>
  ({ id: `${atributo}-${diasPendiente}`, titulo: `Algo de ${atributo}`, atributo, dificultad: 'media', diasPendiente, esGolpe: false, ...otros });
const situacion = (cambios = {}) => ({ eventos: [], opciones: [], foco: [], desde: hace(30), hoy: HOY, ...cambios });

// ---- Crecer ----

test('cambia de etapa en los niveles 5, 10, 15 y 20, y se queda en la última', () => {
  assert.deepEqual([1, 4, 5, 9, 10, 14, 15, 19, 20, 60].map(etapaDe), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  assert.deepEqual([1, 2, 3, 4, 5].map(nivelProximaEtapa), [5, 10, 15, 20, null]);
});

test('al subir de nivel estrena sus detalles y su etapa una sola vez', () => {
  const { personaje, novedades } = crecer(nuevo(), xpEnNivel(6), CATALOGO);
  assert.deepEqual(personaje.atributos.cuerpo, { nivel: 6, etapa: 2 });
  assert.deepEqual(personaje.atributos.mente, { nivel: 1, etapa: 1 });
  assert.deepEqual(personaje.detalles, ['botella-agua', 'tenis', 'se-estira', 'toalla']);
  assert.deepEqual(novedades.map((n) => n.tipo), ['etapa', 'detalle', 'detalle', 'detalle', 'detalle']);
  assert.deepEqual(crecer(personaje, xpEnNivel(6), CATALOGO).novedades, []);
});

test('nada retrocede: ni con menos XP, ni si cambian la curva o el catálogo', () => {
  const { personaje } = crecer(nuevo(), xpEnNivel(12), CATALOGO);
  assert.deepEqual(crecer(personaje, [], CATALOGO).personaje, personaje);
  const mas = structuredClone(CATALOGO);
  for (const detalle of mas.atributos.cuerpo.detalles) detalle.nivel += 50;
  assert.deepEqual(crecer(personaje, [], mas).personaje, personaje);
  const { base } = CONFIG.niveles.atributo;
  CONFIG.niveles.atributo.base = base * 10;
  try {
    assert.deepEqual(crecer(personaje, xpEnNivel(3), CATALOGO).personaje.atributos.cuerpo, { nivel: 12, etapa: 3 });
  } finally {
    CONFIG.niveles.atributo.base = base;
  }
});

test('la medalla llega al derrotar un jefe de Cuerpo, no de otro atributo', () => {
  const conJefe = (jefes) => crecer(nuevo(), [], CATALOGO, { jefes }).personaje.detalles;
  assert.deepEqual(conJefe(['negocio']), []);
  assert.deepEqual(conJefe(['negocio', 'cuerpo']), ['medalla']);
});

test('el personaje del primer día conserva su color aunque hoy sea otro', () => {
  const { personaje } = crecer({ ...nuevo(), color_ropa: 'hueso' }, xpEnNivel(20), CATALOGO);
  assert.deepEqual(elPrimerDia(personaje), elPrimerDia(nuevo()));
  assert.equal(elPrimerDia(personaje).color_ropa, 'musgo');
});

// ---- Capas ----

const imagenes = (capas) => Object.values(capas).flat().map((c) => c.imagen);

test('lo que no está aprobado se ve con su imagen provisional', () => {
  const { personaje } = crecer(nuevo(), xpEnNivel(6), CATALOGO);
  assert.ok(imagenes(capasDe(CATALOGO, personaje, 'neutral')).every((i) => i.startsWith('imagenes/provisional/')));
  const aprobado = structuredClone(CATALOGO);
  aprobado.atributos.cuerpo.aprobada = true;
  const capas = capasDe(aprobado, personaje, 'contento');
  assert.equal(capas.cuerpo[0].imagen, 'imagenes/cuerpo-e2-contento.png');
  assert.equal(capas.cuerpo[0].respaldo, 'imagenes/provisional/cuerpo-e2-contento.svg');
  assert.ok(imagenes(capas).includes('imagenes/botella-agua.png'));
  assert.ok(imagenes(capas).includes('imagenes/provisional/toalla.svg'), 'sin imagen definitiva sigue la provisional');
});

test('editar el catálogo cambia la imagen, la posición y las frases sin tocar código', () => {
  const otro = structuredClone(CATALOGO);
  const [botella] = otro.atributos.cuerpo.detalles;
  Object.assign(botella, { provisional: 'imagenes/termo.webp', x: 1, y: 2, ancho: 3, capa: 'fondo' });
  const { personaje } = crecer(nuevo(), xpEnNivel(2), otro);
  assert.deepEqual(capasDe(otro, personaje, 'neutral').fondo,
    [{ es: 'botella-agua', imagen: 'imagenes/termo.webp', respaldo: 'imagenes/termo.webp', x: 1, y: 2, ancho: 3 }]);
  otro.frases.pedir = ['Vamos con {mision}'];
  assert.equal(pedidoDe(otro, situacion({ opciones: [opcion('mente', 1)] })).texto, 'Vamos con Algo de mente');
});

test('los otros atributos aparecen en la escena desde su nivel 2 y los gestos no son imágenes', () => {
  assert.deepEqual(capasDe(CATALOGO, nuevo(), 'neutral').fondo, []);
  const { personaje } = crecer(nuevo(), [...xpEnNivel(2, 'mente'), ...xpEnNivel(4)], CATALOGO);
  assert.deepEqual(capasDe(CATALOGO, personaje, 'neutral').fondo.map((c) => c.es), ['mente']);
  assert.deepEqual(gestosDe(CATALOGO, personaje), ['estirarse']);
});

// ---- El catálogo ----

test('el catálogo tiene todo lo que usa la app, y sus imágenes provisionales existen', () => {
  const existe = (ruta) => existsSync(new URL(ruta, RAIZ));
  const colores = CATALOGO.ropa.colores.map((c) => c.id);
  assert.equal(new Set(colores).size, colores.length);
  const ids = [];
  for (const atributo of ATRIBUTOS) {
    const { etapas, detalles, aprobada } = CATALOGO.atributos[atributo];
    assert.equal(typeof aprobada, 'boolean', atributo);
    assert.equal(etapas.length, CONFIG.personaje.etapas, atributo);
    for (const expresion of CATALOGO.expresiones) {
      for (const { provisional } of etapas) assert.ok(existe(provisional.replace('{expresion}', expresion)), provisional);
    }
    if (aprobada) {
      for (const { imagen } of [...etapas, ...detalles].filter((p) => p.imagen)) {
        for (const expresion of CATALOGO.expresiones) assert.ok(existe(imagen.replace('{expresion}', expresion)), imagen);
      }
    }
    for (const d of detalles) {
      ids.push(d.id);
      assert.ok(d.nivel >= 1 && d.nombre, d.id);
      if (d.tipo === 'gesto') assert.ok(d.gesto, d.id);
      else assert.ok(existe(d.provisional) && ['fondo', 'cuerpo', 'frente'].includes(d.capa), d.id);
    }
    const { proponer, preguntar } = CATALOGO.frases_por_atributo[atributo];
    assert.ok(proponer.length > 0 && proponer.every((p) => p.texto && p.mision), atributo);
    assert.match(preguntar, /\{dias\}/);
  }
  assert.equal(new Set(ids).size, ids.length, 'ids repetidos');
});

// ---- Pedidos ----

test('pide una sola cosa: lo más evitado del atributo que más falta hace', () => {
  const opciones = [opcion('mente', 2), opcion('negocio', 1), opcion('negocio', 9), opcion('calma', 4)];
  const pedido = pedidoDe(CATALOGO, situacion({ opciones }));
  assert.equal(pedido.atributo, 'negocio');
  assert.equal(pedido.opcion.id, 'negocio-9');
  assert.match(pedido.texto, /Algo de negocio/);
});

test('el foco va primero solo mientras no se haya atendido', () => {
  const opciones = [opcion('mente', 3), opcion('negocio', 9)];
  const pide = (eventos) => pedidoDe(CATALOGO, situacion({ opciones, foco: ['mente'], eventos })).atributo;
  assert.equal(pide([]), 'mente');
  assert.equal(pide([inicio('mente', 0)]), 'negocio');
});

test('sin nada pendiente en el foco propone una misión fácil; sin foco no pide nada', () => {
  const pedido = pedidoDe(CATALOGO, situacion({ foco: ['cuerpo'] }));
  assert.equal(pedido.opcion, null);
  assert.equal(pedido.mision, CATALOGO.frases_por_atributo.cuerpo.proponer[0].mision);
  assert.equal(pedidoDe(CATALOGO, situacion()), null);
});

test('al pedir un golpe nombra al jefe, y las frases de una ficha se usan solo si está aprobada', () => {
  const golpe = opcion('negocio', 5, { esGolpe: true, jefe: { titulo: 'Declaración de renta' } });
  assert.match(pedidoDe(CATALOGO, situacion({ opciones: [golpe] })).texto, /Declaración de renta/);
  const aprobado = structuredClone(CATALOGO);
  aprobado.atributos.cuerpo.aprobada = true;
  const charla = { atributo: 'cuerpo', dias: 4, total: false };
  assert.equal(preguntaDe(aprobado, charla), 'Llevo 4 días sin moverme. ¿Qué me está frenando?');
  assert.match(preguntaDe(CATALOGO, charla), /Creo que estoy evitando algo/);
});

// ---- Conversación ----

const charla = (cambios, personaje = {}) => conversacionDe(situacion(cambios), personaje);

test('con 2 días completos sin empezar nada pregunta en general', () => {
  const opciones = [opcion('mente', 2), opcion('calma', 1)];
  assert.equal(charla({ opciones, eventos: [inicio('mente', 2)] }), null);
  const abierta = charla({ opciones: [opcion('mente', 8)], eventos: [inicio('mente', 3)] });
  assert.equal(abierta.total, true);
  assert.equal(abierta.dias, 2);
  assert.equal(abierta.opcion.id, 'mente-8');
  assert.match(preguntaDe(CATALOGO, abierta), /^Llevo 2 días sin empezar nada\./);
  assert.doesNotMatch(preguntaDe(CATALOGO, abierta, { regreso: true }), /\d|días/, 'al regresar no se cuentan los días');
});

test('con 3 días sin un inicio pregunta por ese atributo, aunque otros sí avancen', () => {
  const opciones = [opcion('negocio', 20), opcion('cuerpo', 20)];
  const con = (dias) => charla({ opciones, eventos: [inicio('cuerpo', 1), inicio('negocio', dias)] });
  assert.equal(con(3), null);
  assert.deepEqual([con(4).atributo, con(4).dias, con(4).total], ['negocio', 3, false]);
  assert.match(preguntaDe(CATALOGO, con(5)), /^Llevo 4 días sin avanzar en el negocio\./);
});

test('no pregunta por lo que no tiene nada pendiente ni cuenta días de antes de que existiera', () => {
  assert.equal(charla({ foco: ['mente'] }), null);
  assert.equal(charla({ opciones: [opcion('mente', 2)] }), null);
  assert.equal(charla({ opciones: [opcion('mente', 20)], desde: hace(1) }), null);
});

test('entre varios atributos callados elige el foco', () => {
  const opciones = [opcion('negocio', 20), opcion('calma', 9)];
  assert.equal(charla({ opciones }).atributo, 'negocio');
  assert.equal(charla({ opciones, foco: ['calma'] }).atributo, 'calma');
});

test('pregunta una vez al día y calla después del primer inicio o rescate de hoy', () => {
  const opciones = [opcion('negocio', 20)];
  assert.ok(charla({ opciones }, { conversacion_en: hace(1) }));
  assert.equal(charla({ opciones }, { conversacion_en: HOY }), null);
  assert.equal(charla({ opciones, eventos: [inicio('calma', 0)] }), null);
  const regalo = { fecha: HOY, tipo: 'botin', xp_contada: 10 };
  assert.ok(charla({ opciones, eventos: [regalo] }), 'la XP sin atributo no es un inicio');
});

// ---- Por qué evito ----

test('cuenta cada razón en cada atributo durante las últimas 8 semanas', () => {
  const dice = (atributo, razon, dias) => nuevaEvitacion({ atributo, dias: 3 }, razon, hace(dias));
  const resumen = porQueEvito([
    dice('negocio', 'miedo', 0), dice('negocio', 'miedo', 7), dice('cuerpo', 'cansado', 8),
    dice('cuerpo', 'miedo', 49), dice('mente', 'aburre', 50),
  ], HOY);
  assert.deepEqual(resumen, {
    total: 4,
    atributos: ATRIBUTOS.filter((a) => ['negocio', 'cuerpo'].includes(a)),
    razones: [
      { razon: 'miedo', total: 3, veces: [2, 1] },
      { razon: 'cansado', total: 1, veces: [0, 1] },
    ],
  });
  assert.deepEqual(porQueEvito([], HOY), { total: 0, atributos: [], razones: [] });
});

test('cambiar la respuesta del día reemplaza la anterior', () => {
  const abierta = { atributo: 'mente', dias: 5 };
  const primera = nuevaEvitacion(abierta, 'miedo', HOY);
  assert.equal(primera.id, nuevaEvitacion(abierta, 'aburre', HOY).id);
  assert.deepEqual(primera, {
    id: `evitacion:${HOY}`, fecha: HOY, atributo: 'mente', dias_sin_inicio: 5, razon: 'miedo', sesion_reintento_id: null,
  });
});

// ---- Ánimo ----

test('un solo inicio lo vuelve a poner contento, por muchos días que hayan pasado', () => {
  const opciones = [opcion('negocio', 40)];
  assert.equal(animoDe(situacion({ opciones, eventos: [inicio('negocio', 20)] }), { pide: true }), 'cansado');
  assert.equal(animoDe(situacion({ opciones, eventos: [inicio('negocio', 20), inicio('calma', 0)] }), { pide: true }), 'contento');
  assert.equal(animoDe(situacion({ eventos: [inicio('negocio', 1)] }), { pide: true }), 'pidiendo');
  assert.equal(animoDe(situacion({ eventos: [inicio('negocio', 1)] })), 'neutral');
  assert.equal(animoDe(situacion(), { ocupado: true }), 'concentrado');
});
