import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CONFIG } from '../reglas/config.js';
import { sumarDias } from '../reglas/fecha.js';
import { ATRIBUTOS } from '../reglas/misiones.js';
import { xpParaNivel } from '../reglas/niveles.js';
import {
  accesoriosDe, animoDe, conversacionDe, crecer, cuartoDe, elPrimerDia, etapaDe, gestosDe, juntoDe, nivelProximaEtapa,
  nuevaEvitacion, pedidoDe, personajeDe, ponerse, porQueEvito, preguntaDe, proximoAccesorio, puestosDe, saludaAlVolver, todosLosDetalles,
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

test('al subir de nivel estrena sus detalles una sola vez', () => {
  const { personaje, novedades } = crecer(nuevo(), xpEnNivel(6), CATALOGO);
  assert.deepEqual(personaje.atributos.cuerpo, { nivel: 6, etapa: 2 });
  assert.deepEqual(personaje.atributos.mente, { nivel: 1, etapa: 1 });
  assert.deepEqual(personaje.detalles, ['botella-agua', 'tenis', 'se-estira', 'toalla']);
  assert.deepEqual(novedades.map((n) => n.tipo), ['detalle', 'detalle', 'detalle', 'detalle']);
  assert.deepEqual(crecer(personaje, xpEnNivel(6), CATALOGO).novedades, []);
});

test('anuncia una etapa solo si tiene su propio dibujo', () => {
  const conDos = structuredClone(CATALOGO);
  conDos.atributos.cuerpo.etapas.push({ carpeta: 'imagenes/personaje-e2/' });
  assert.deepEqual(crecer(nuevo(), xpEnNivel(5), conDos).novedades[0], { tipo: 'etapa', atributo: 'cuerpo', etapa: 2 });
  const enDos = crecer(nuevo(), xpEnNivel(5), conDos).personaje;
  assert.deepEqual(crecer(enDos, xpEnNivel(10), conDos).novedades.filter((n) => n.tipo === 'etapa'), [], 'la etapa 3 aún no tiene dibujo');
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

test('lo de constancia llega con los días ganados, no con la XP', () => {
  const con = (dias_ganados, eventos = []) => crecer(nuevo(), eventos, CATALOGO, { dias_ganados }).personaje.detalles;
  assert.deepEqual(con(2), []);
  assert.deepEqual(con(7), ['pin', 'panuelo']);
  assert.deepEqual(con(0, xpEnNivel(30, 'calma')).filter((id) => ['pin', 'panuelo'].includes(id)), []);
  assert.equal(con(365).length, 9);
});

test('el personaje del primer día conserva su color aunque hoy sea otro', () => {
  const { personaje } = crecer({ ...nuevo(), color_ropa: 'hueso' }, xpEnNivel(20), CATALOGO);
  assert.deepEqual(elPrimerDia(personaje), elPrimerDia(nuevo()));
  assert.equal(elPrimerDia(personaje).color_ropa, 'musgo');
  assert.deepEqual(puestosDe(CATALOGO, elPrimerDia(personaje)), []);
});

// ---- Cómo se ve ----

const ids = (lista) => lista.map((a) => a.accesorio?.id ?? a.id);
const conXp = (niveles, medidas) => crecer(nuevo(),
  Object.entries(niveles).flatMap(([atributo, nivel]) => xpEnNivel(nivel, atributo)), CATALOGO, medidas).personaje;

test('lleva puesto uno por sitio: lo más nuevo, o lo que eligió después', () => {
  const p = conXp({ cuerpo: 7 });
  assert.deepEqual(ids(puestosDe(CATALOGO, p)), ['tenis', 'toalla', 'reloj']);
  const mas = crecer(p, xpEnNivel(18), CATALOGO).personaje;
  assert.ok(ids(puestosDe(CATALOGO, mas)).includes('munequeras'));
  assert.ok(!ids(puestosDe(CATALOGO, mas)).includes('reloj'), 'en la muñeca cabe uno');
  const conReloj = ponerse(CATALOGO, mas, 'muñeca', 'reloj');
  assert.ok(ids(puestosDe(CATALOGO, conReloj)).includes('reloj'));
  assert.ok(!ids(puestosDe(CATALOGO, ponerse(CATALOGO, mas, 'hombro', null))).includes('toalla'), 'puede no llevar nada');
  const conPulsera = crecer(conReloj, [...xpEnNivel(18), ...xpEnNivel(2, 'vinculos')], CATALOGO).personaje;
  assert.ok(ids(puestosDe(CATALOGO, conPulsera)).includes('pulsera'), 'lo nuevo se pone solo');
});

test('lo que no se lleva puesto queda en su cuarto, y lo que va sobre un mueble lo espera en el piso', () => {
  const p = conXp({ mente: 11 });
  const globo = cuartoDe(CATALOGO, p).find((c) => c.accesorio.id === 'globo');
  assert.deepEqual([globo.x, globo.y], [30, 414]);
  const conMueble = crecer(p, xpEnNivel(18, 'mente'), CATALOGO).personaje;
  const cuarto = cuartoDe(CATALOGO, conMueble);
  assert.deepEqual(cuarto.find((c) => c.accesorio.id === 'globo').y, 328);
  assert.ok(ids(cuarto).indexOf('estanteria') < ids(cuarto).indexOf('globo'), 'el mueble se dibuja antes');
  assert.ok(!ids(cuarto).includes('gafas') && !ids(cuarto).includes('bufanda'));
});

test('junto a la puerta quedan las tres cosas más nuevas, cada una siempre en su lugar', () => {
  const p = conXp({ cuerpo: 2, negocio: 4 });
  assert.deepEqual(ids(juntoDe(CATALOGO, p)).toSorted(), ['botella-agua', 'libreta', 'taza']);
  const mas = crecer(p, [...xpEnNivel(2), ...xpEnNivel(4, 'negocio'), ...xpEnNivel(2, 'mente')], CATALOGO).personaje;
  const antes = Object.fromEntries(juntoDe(CATALOGO, p).map((c) => [c.accesorio.id, c.x]));
  const ahora = Object.fromEntries(juntoDe(CATALOGO, mas).map((c) => [c.accesorio.id, c.x]));
  assert.deepEqual(Object.keys(ahora).toSorted(), ['botella-agua', 'libro', 'taza']);
  assert.equal(ahora.libro, antes.libreta, 'lo nuevo ocupa el lugar de lo más viejo');
  assert.deepEqual([ahora.taza, ahora['botella-agua']], [antes.taza, antes['botella-agua']]);
  const grande = conXp({ mente: 18, calma: 11 });
  assert.ok(!ids(juntoDe(CATALOGO, grande)).some((id) => ['estanteria', 'telescopio', 'farol_papel'].includes(id)), 'ni muebles ni lo que cuelga');
});

test('lo próximo es lo que menos XP le falta', () => {
  const p = conXp({ cuerpo: 7 });
  const xp = { cuerpo: xpParaNivel(9, 'atributo') - 10 };
  assert.deepEqual(proximoAccesorio(CATALOGO, p, xp), { accesorio: todosLosDetalles(CATALOGO).find((d) => d.id === 'banda'), atributo: 'cuerpo', nivel: 9 });
  assert.equal(proximoAccesorio(CATALOGO, p, {}).nivel, 2);
});

test('editar el catálogo cambia el lugar y las frases sin tocar código', () => {
  const otro = structuredClone(CATALOGO);
  otro.atributos.cuerpo.detalles[0].lugar = [1, 2, 3];
  const { personaje } = crecer(nuevo(), xpEnNivel(2), otro);
  assert.deepEqual(cuartoDe(otro, personaje).map(({ x, y, alto }) => [x, y, alto]), [[1, 2, 3]]);
  otro.frases.pedir = ['Vamos con {mision}'];
  assert.equal(pedidoDe(otro, situacion({ opciones: [opcion('negocio', 1)] })).texto, 'Vamos con Algo de negocio');
  const conGesto = crecer(nuevo(), xpEnNivel(4), CATALOGO).personaje;
  assert.deepEqual(gestosDe(CATALOGO, conGesto), ['estirarse']);
});

// ---- El catálogo ----

test('el catálogo tiene todo lo que usa la app, y sus imágenes existen', () => {
  const existe = (nombre) => existsSync(new URL(`${CATALOGO.carpeta}${nombre}.webp`, RAIZ));
  const colores = CATALOGO.ropa.colores.map((c) => c.id);
  assert.equal(new Set(colores).size, colores.length);
  for (const pieza of Object.keys(CATALOGO.piezas)) assert.ok(existe(pieza), pieza);
  for (const pieza of CATALOGO.ropa.tenidas) assert.ok(CATALOGO.piezas[pieza], pieza);
  const detalles = todosLosDetalles(CATALOGO);
  assert.equal(new Set(detalles.map((d) => d.id)).size, detalles.length, 'ids repetidos');
  const accesorios = detalles.filter((d) => d.tipo === 'accesorio');
  assert.equal(accesorios.length, 70);
  for (const a of accesorios) {
    assert.ok(a.nombre && (a.atributo === 'constancia' ? a.dias >= 1 : a.nivel >= 1), a.id);
    assert.ok(Boolean(a.sitio) !== Boolean(a.lugar), `${a.id}: se lleva puesto o va en el cuarto`);
    if (a.lugar) {
      assert.ok(existe(a.id), a.id);
      if (a.sobre) assert.ok(accesorios.some((b) => b.id === a.sobre && b.lugar) && a.encima.length === 3, a.id);
    } else {
      assert.ok(CATALOGO.sitios[a.sitio], a.sitio);
      for (const [capa, pieza] of Object.entries(a.capas)) {
        if (capa === 'mano') assert.ok(existe(pieza.imagen) && pieza.agarre.length === 2, a.id);
        else assert.ok(CATALOGO.piezas[pieza], pieza);
      }
    }
  }
  for (const atributo of ATRIBUTOS) {
    const { detalles: suyos, aprobada } = CATALOGO.atributos[atributo];
    assert.equal(typeof aprobada, 'boolean', atributo);
    for (const d of suyos.filter((x) => x.tipo === 'gesto')) assert.ok(d.gesto && d.nivel >= 1, d.id);
    const { proponer, preguntar } = CATALOGO.frases_por_atributo[atributo];
    assert.ok(proponer.length > 0 && proponer.every((p) => p.texto && p.mision), atributo);
    assert.match(preguntar, /\{dias\}/);
  }
  assert.ok(CATALOGO.atributos.cuerpo.etapas.length >= 1);
});

// ---- Pedidos ----

test('pide una sola cosa: lo más evitado del atributo que más falta hace', () => {
  const opciones = [opcion('mente', 2), opcion('negocio', 1), opcion('negocio', 9), opcion('calma', 4)];
  const pedido = pedidoDe(CATALOGO, situacion({ opciones }));
  assert.equal(pedido.atributo, 'negocio');
  assert.equal(pedido.opcion.id, 'negocio-9');
  assert.match(pedido.texto, /Algo de negocio/);
});

test('el negocio va primero; lo que ya tuvo un inicio hoy pasa al final', () => {
  const opciones = [opcion('mente', 3), opcion('cuerpo', 4), opcion('calma', 1), opcion('negocio', 1)];
  const pide = (eventos) => pedidoDe(CATALOGO, situacion({ opciones, foco: ['mente'], eventos })).atributo;
  assert.equal(pide([]), 'negocio', 'aunque el foco sea otro y tenga más días');
  assert.equal(pide([inicio('negocio', 0)]), 'calma', 'después la habitación');
  assert.equal(pide([inicio('negocio', 0), inicio('calma', 0)]), 'cuerpo', 'y luego el cuerpo');
});

test('sin nada del negocio anotado, lo primero es sacarlo de la cabeza; nunca caminar de entrada', () => {
  for (const opciones of [[], [opcion('cuerpo', 2)]]) {
    const pedido = pedidoDe(CATALOGO, situacion({ opciones, foco: ['cuerpo'] }));
    assert.equal(pedido.atributo, 'negocio');
    assert.equal(pedido.opcion, null);
    assert.equal(pedido.captura, true);
  }
  const yaHoy = pedidoDe(CATALOGO, situacion({ opciones: [opcion('cuerpo', 2)], eventos: [inicio('negocio', 0)] }));
  assert.equal(yaHoy.atributo, 'cuerpo', 'con el negocio atendido hoy sigue con lo demás');
  assert.equal(pedidoDe(CATALOGO, situacion({ eventos: [inicio('negocio', 0)] })), null);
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

// ---- Saludo ----

test('saluda al volver solo después de un buen rato fuera', () => {
  assert.equal(saludaAlVolver(5), false);
  assert.equal(saludaAlVolver(CONFIG.personaje.minutos_para_saludar), true);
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
