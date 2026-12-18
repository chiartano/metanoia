// Criterio del hito 1: cambiar un número en config.js cambia el comportamiento.
// Se altera cada número, uno por uno, y se exige que algún resultado de las reglas cambie.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as botin from '../reglas/botin.js';
import { CONFIG } from '../reglas/config.js';
import { fechaDeJuego, momentoDe, sumarDias } from '../reglas/fecha.js';
import { cabeOtraTentacion, inventarioDe, precioSugerido, validarTentacion } from '../reglas/inventario.js';
import * as jefes from '../reglas/jefes.js';
import * as niveles from '../reglas/niveles.js';
import * as partida from '../reglas/partida.js';
import { conversacionDe, etapaDe, nivelProximaEtapa, porQueEvito, saludaAlVolver } from '../reglas/personaje.js';
import * as racha from '../reglas/racha.js';
import { tareaEncogida } from '../reglas/encogimiento.js';
import { ambienteDe, musgoDe } from '../reglas/ambiente.js';
import * as seleccion from '../reglas/seleccion.js';
import * as titulos from '../reglas/titulos.js';
import * as xp from '../reglas/xp.js';

const hasta = (n) => Array.from({ length: n }, (_, i) => i);
const DIFICULTADES = ['facil', 'media', 'dura'];

function intentar(f) {
  try { return f(); } catch (error) { return error.name; }
}

// Un recorrido por todas las reglas con entradas fijas.
function fotografia() {
  const dias = hasta(30).map((i) => ({ fecha: sumarDias('2026-11-01', i), ganado: true }));
  const opciones = hasta(8).map((i) => ({
    id: i, dificultad: DIFICULTADES[i % 3], atributo: i % 2 ? 'mente' : 'cuerpo', diasPendiente: i, esGolpe: i === 4,
  }));
  const entrada = new Date(2026, 11, 14, 15);
  const sesion = partida.nuevaSesion({ id: 's', opcion: opciones[0] }, entrada);
  return JSON.stringify([
    partida.msDeBusqueda(), sesion.minutos_plan, partida.temporizadores(),
    hasta(96).map((q) => ambienteDe(new Date(2026, 11, 14, 0, q * 15))),
    hasta(12).map((n) => hasta(5).map((k) => musgoDe(hasta(n).map((i) => ({ atributo: 'negocio', diasPendiente: i * 3 })), k).toFixed(4))),
    hasta(5).map((n) => hasta(9).map((m) => Boolean(tareaEncogida(hasta(n).map((i) => ({
      mision_id: 'm', fecha: sumarDias('2026-12-14', -i), minutos: m, resultado: 'avance', fin: 'x', tarea: {},
    })), '2026-12-14')))),
    hasta(30).map((m) => partida.vigilar(sesion, new Date(entrada.getTime() + m * 5 * 60_000)).estado),
    hasta(30).map((m) => partida.estadoDe(sesion, new Date(entrada.getTime() + m * 60_000)).fase),
    hasta(24).map((h) => fechaDeJuego(new Date(2026, 11, 14, h))),
    hasta(24).map((hora) => xp.baseInicio({ numeroInicio: 1, hora })),
    [10, 25, 50].map(xp.baseSesion), DIFICULTADES.map(xp.baseMision), DIFICULTADES.map(xp.baseGolpe),
    xp.baseRescate(), xp.xpDeBienvenida(),
    hasta(40).map((n) => [xp.multiplicadorEvitacion(n), xp.multiplicadorCombo(n), xp.multiplicadorRacha(n), xp.multiplicadorRacha(n, true)]),
    ['enfurecido', 'regreso', 'critico'].map((m) => xp.calcularXp({ base: 1000, [m]: true }).xp_final),
    xp.calcularXp({ base: 1000, hardcore: { apuestas: true } }).xp_final,
    hasta(400).map((n) => xp.aplicarDecrecientes(n, 0)),
    ['general', 'atributo'].map((c) => niveles.xpParaNivel(9, c)), niveles.regaloDeNivel(9),
    hasta(30).map((n) => racha.calcularRacha(dias.slice(0, n))),
    racha.calcularRacha([...dias, ...racha.cerrarDias(dias, '2026-12-06')]),
    hasta(6).map((n) => racha.regresoActivo(dias, sumarDias('2026-12-01', n))),
    hasta(20).map(racha.diasParaEscudo),
    hasta(1000).map((n) => [botin.tirarBotin(() => n / 1000), botin.tirarCofre(0, () => n / 1000)]),
    hasta(70).map((n) => botin.tirarCofre(n, () => 0.9).rareza), 
    hasta(9).map((n) => titulos.sumarPremios(inventarioDe(), { fragmentos: n }, () => 0)),
    botin.cofresParaLegendario([]),
    hasta(101).map((n) => titulos.titulosPorHitos({ inicios: n, dias_ganados: n, jefes: n, nivel: n }, [])),
    hasta(5).map((n) => cabeOtraTentacion(hasta(n))), precioSugerido(),
    intentar(() => validarTentacion({ nombre: 'x', precio_tickets: 100 })),
    intentar(() => validarTentacion({ nombre: 'x', precio_tickets: 99 })),
    momentoDe('2026-12-14', '04:30'),
    hasta(10).map((n) => [
      jefes.esEvitada({ diasPendiente: n }), jefes.ticketsPorInicio({ diasPendiente: n }),
      jefes.convieneJefe({ dificultad: 'facil', veces_pospuesta: n }, 0),
      jefes.convieneJefe({ dificultad: 'dura', veces_pospuesta: 0 }, n),
      intentar(() => jefes.repartirVida(hasta(n).map(() => 1))),
      jefes.estaEnfurecido({ vence: sumarDias('2026-12-14', n) }, '2026-12-14'),
    ]),
    intentar(() => jefes.dividir(Object.keys(CONFIG.jefes.tamanos).map((tamano) => ({ tamano }))).map((g) => g.hp)),
    jefes.ticketsPorGolpe(), jefes.resolverApuesta({ tickets: 1, hasta: '2026-12-14' }, '2026-12-14', '2026-12-14'),
    hasta(40).map((n) => [etapaDe(n), nivelProximaEtapa(n), saludaAlVolver(n * 3)]),
    hasta(6).map((n) => ['2026-12-13', '2026-12-01'].map((otra) => conversacionDe({
      hoy: '2026-12-14',
      desde: '2026-11-01',
      opciones: [{ ...opciones[0], diasPendiente: 9 }],
      eventos: [{ atributo: 'cuerpo', fecha: sumarDias('2026-12-14', -n) }, { atributo: 'calma', fecha: otra }],
    }, {}))),
    porQueEvito(hasta(80).map((n) => ({ fecha: sumarDias('2026-12-14', -n), atributo: 'mente', razon: 'miedo' })), '2026-12-14').total,
    seleccion.candidatas(opciones).map((o) => o.id), opciones.map((o) => seleccion.pesoDe(o, ['mente'])),
  ]);
}

function* numeros(objeto, ruta = 'CONFIG') {
  for (const [clave, valor] of Object.entries(objeto)) {
    if (typeof valor === 'number') yield { objeto, clave, ruta: `${ruta}.${clave}` };
    else if (typeof valor === 'object') yield* numeros(valor, `${ruta}.${clave}`);
  }
}

// La tirada va de 0 a 100 y el cofre común es lo que queda después de los demás:
// su número solo se muestra. Otra prueba exige que la tabla sume 100.
const POR_DESCARTE = ['CONFIG.cofre.rarezas.3.probabilidad'];

test('cada número de config.js cambia el comportamiento', () => {
  const original = fotografia();
  const sinEfecto = [];
  let revisados = 0;
  for (const { objeto, clave, ruta } of numeros(CONFIG)) {
    const valor = objeto[clave];
    // Los enteros suben 1; los decimales se mueven un poco.
    objeto[clave] = Number.isInteger(valor) ? valor + 1 : valor * 0.9;
    if (fotografia() === original) sinEfecto.push(ruta);
    objeto[clave] = valor;
    revisados++;
  }
  assert.deepEqual(sinEfecto, POR_DESCARTE);
  assert.ok(revisados > 60, `solo se revisaron ${revisados}`);
  assert.equal(fotografia(), original, 'todo quedó como estaba');
});

test('etapa 1: lo retirado está apagado y se puede volver a encender desde config', async () => {
  const { CONFIG: c, encendido } = await import('../reglas/config.js');
  for (const pieza of ['botin', 'cofre', 'tickets', 'titulos', 'escudos', 'probabilidades', 'xp', 'jefes', 'hardcore']) {
    assert.equal(encendido(pieza), false, pieza);
  }
  c.apagado.cofre = false;
  assert.equal(encendido('cofre'), true);
  c.apagado.cofre = true;
});
