// El modo Hardcore dentro de una partida. Lo ganado nunca se quita: lo que se puede perder
// queda en juego, sin pagar, hasta terminar.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cobrarInicio, comboDe, nuevaSesion, salir, terminar } from '../reglas/partida.js';
import { calcularRacha, cerrarDias } from '../reglas/racha.js';
import { calcularXp, totales } from '../reglas/xp.js';

const HOY = '2026-12-14';
const ENTRADA = new Date(2026, 11, 14, 15);
const tras = (minutos) => new Date(ENTRADA.getTime() + minutos * 60_000);
const MISION = { id: 'm1', titulo: 'Leer', atributo: 'mente', dificultad: 'media', diasPendiente: 0, esGolpe: false };
const TIRADA = { diez: () => 0.1, ticket: () => 0.9, critico: () => 0.97, fragmento: () => 0.995 };

const contexto = (cambios = {}) => ({
  eventos: [], dias: [], sesiones: [], hardcore: { abandono_pierde: true }, azar: TIRADA.diez, ...cambios,
});
const entrar = (azar, id = 's1', cambios = {}, ahora = ENTRADA) =>
  cobrarInicio(nuevaSesion({ id, opcion: MISION, emocion: 'aburre' }, ahora), contexto({ azar, ...cambios }), new Date(ahora.getTime() + 300_000));
const seguir = (inicio) => contexto({ eventos: inicio.eventos_xp, dias: inicio.dias, inventario: inicio.inventario[0] });
const tipos = (cambios) => cambios.eventos_xp.map((e) => e.tipo);

test('abandono con pérdida: el inicio se paga y el botín queda en juego', () => {
  for (const [nombre, azar] of Object.entries(TIRADA)) {
    const c = entrar(azar);
    assert.deepEqual(tipos(c), ['inicio'], nombre);
    assert.equal(c.eventos_xp[0].multiplicadores.critico, 1);
    assert.deepEqual([c.inventario[0].tickets, c.inventario[0].fragmentos], [0, 0]);
    assert.equal(c.dias.at(-1).ganado, true);
    assert.equal(c.sesiones[0].recompensas[0].en_juego, true);
    assert.deepEqual(c.sesiones[0].en_juego, c.sesiones[0].recompensas[0].premio);
  }
});

test('terminar cobra también el botín que estaba en juego', () => {
  const terminarCon = (azar) => {
    const inicio = entrar(azar);
    return [inicio, terminar(inicio.sesiones[0], 'avance', seguir(inicio), tras(25))];
  };
  assert.deepEqual(tipos(terminarCon(TIRADA.diez)[1]), ['sesion', 'botin', 'botin-inicio']);
  assert.equal(terminarCon(TIRADA.ticket)[1].inventario[0].tickets, 1);
  assert.equal(terminarCon(TIRADA.fragmento)[1].inventario[0].fragmentos, 1);
  const [inicio, final] = terminarCon(TIRADA.critico);
  const extra = final.eventos_xp.find((e) => e.tipo === 'critico-inicio');
  assert.equal(extra.xp_final, inicio.eventos_xp[0].xp_final, 'el crítico vale lo mismo que si se pagara al inicio');
  assert.equal(extra.atributo, 'mente');
});

test('salir después del minuto 5 deja adentro el botín y corta el combo, sin tocar la XP', () => {
  const uno = entrar(TIRADA.diez);
  const abandonada = salir(uno.sesiones[0], tras(9));
  assert.equal(abandonada.resultado, 'abandono');
  const dos = entrar(TIRADA.diez, 's2', { sesiones: [abandonada], eventos: uno.eventos_xp, dias: uno.dias }, tras(30));
  assert.deepEqual([dos.sesiones[0].numero_inicio, comboDe(dos.sesiones[0])], [2, 1]);
  assert.equal(dos.eventos_xp[0].multiplicadores.combo, 1);
  const tres = entrar(TIRADA.diez, 's3', { sesiones: [abandonada, dos.sesiones[0]], dias: uno.dias }, tras(60));
  assert.equal(tres.eventos_xp[0].multiplicadores.combo, 1.1);
});

test('abandonar no devuelve el bono de primer golpe del día', () => {
  const temprano = new Date(2026, 11, 14, 8);
  const uno = entrar(TIRADA.diez, 's1', {}, temprano);
  assert.equal(uno.eventos_xp[0].xp_base, 50);
  const abandonada = salir(uno.sesiones[0], new Date(2026, 11, 14, 8, 9));
  const dos = entrar(TIRADA.diez, 's2', { sesiones: [abandonada], dias: uno.dias }, new Date(2026, 11, 14, 9));
  assert.equal(dos.eventos_xp[0].xp_base, 30);
});

test('sin el interruptor, salir nunca es abandono', () => {
  const c = entrar(TIRADA.diez, 's1', { hardcore: {} });
  assert.equal(c.sesiones[0].en_juego, null);
  assert.equal(salir(c.sesiones[0], tras(9)).resultado, 'inicio');
});

test('activar o desactivar Hardcore no cambia la XP ni los días ya resueltos', () => {
  const eventos = [true, false].map((racha_cero) =>
    ({ atributo: 'mente', ...calcularXp({ base: 30, diasRacha: 20, hardcore: { racha_cero } }) }));
  assert.deepEqual(eventos.map((e) => e.xp_contada), [48, 39]); // ×1,4 ×1,15 y ×1,3
  assert.equal(totales(eventos).general, 87, 'los totales solo suman lo guardado');

  const dias = Array.from({ length: 4 }, (_, i) => ({ fecha: `2026-12-0${i + 1}`, ganado: true }));
  const conCero = [...dias, ...cerrarDias(dias, '2026-12-06', true)];
  assert.equal(calcularRacha(conCero).racha, 0);
  assert.deepEqual(cerrarDias(conCero, '2026-12-06', false), [], 'apagarlo no reabre el día');
  const sinCero = [...dias, ...cerrarDias(dias, '2026-12-06', false)];
  assert.equal(calcularRacha(sinCero).racha, 2);
  assert.deepEqual(cerrarDias(sinCero, '2026-12-06', true), []);
});

test('derrotar al jefe a tiempo paga el triple de lo apostado; tarde, nada', () => {
  const jefe = (hasta) => ({
    id: 'j1', titulo: 'Tesis', vence: hasta, derrotado_en: null, apuesta: { tickets: 2, hasta },
    golpes: [{ id: 'g1', hp: 100, hecho_en: null }],
  });
  const opcion = { ...MISION, id: 'g1', jefe_id: 'j1', esGolpe: true };
  const derrotar = (hasta) => {
    const inicio = cobrarInicio(nuevaSesion({ id: 's', opcion, emocion: 'aburre' }, ENTRADA), contexto({ hardcore: {}, jefe: jefe(hasta) }), tras(5));
    return terminar(inicio.sesiones[0], 'hecho', { ...seguir(inicio), jefe: jefe(hasta) }, tras(25));
  };
  const aTiempo = derrotar(HOY);
  assert.equal(aTiempo.sesiones[0].recompensas[1].apuesta, 6);
  assert.equal(aTiempo.inventario[0].tickets, 1 + 1 + 6); // Inicio, golpe y apuesta.
  const tarde = derrotar('2026-12-13');
  assert.equal(tarde.sesiones[0].recompensas[1].apuesta, 0);
  assert.equal(tarde.inventario[0].tickets, 2);
});
