import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sumarDias } from '../reglas/fecha.js';
import { iniciosEvitados } from '../reglas/misiones.js';
import { cobrarInicio, nuevaSesion } from '../reglas/partida.js';
import { calcularRacha, cerrarDias, diaGanado, diasParaEscudo, escudosRecientes, ganarDia } from '../reglas/racha.js';
import { rescatar, rescates } from '../reglas/rescate.js';

const HOY = '2026-12-14';
const AHORA = new Date(2026, 11, 14, 20);
const [ESCRITORIO] = rescates([]);
const ganados = (desde, cantidad) =>
  Array.from({ length: cantidad }, (_, i) => ({ fecha: sumarDias(desde, i), ganado: true }));
const rescatarCon = (cambios = {}, ahora = AHORA) =>
  rescatar(ESCRITORIO, { eventos: [], dias: [], hardcore: {}, ...cambios }, ahora);

test('una misión de rescate gana el día', () => {
  const { cambios, logro } = rescatarCon();
  assert.deepEqual(cambios.dias,
    [{ fecha: HOY, ganado: true, rescate: true, escudo_usado: false, racha_cero: false }]);
  assert.deepEqual(cambios.eventos_xp.map((e) => [e.tipo, e.atributo, e.xp_base, e.xp_final]), [['rescate', 'calma', 10, 10]]);
  assert.equal(logro.dias_ganados, 1);
  assert.deepEqual(Object.keys(cambios).sort(), ['dias', 'eventos_xp'], 'sin botín, tickets ni inicio');
});

test('solo hay un rescate por día, y ninguno si el día ya está ganado', () => {
  const { cambios } = rescatarCon();
  assert.throws(() => rescatarCon({ dias: cambios.dias }), /ya está ganado/);
  assert.throws(() => rescatarCon({ dias: [{ fecha: HOY, ganado: true }] }), /ya está ganado/);
  assert.equal(cambios.eventos_xp[0].id, rescatarCon().cambios.eventos_xp[0].id, 'el id fijo impide cobrar dos veces');
});

test('antes de las 4 a. m. el rescate todavía salva el día anterior', () => {
  const { cambios } = rescatarCon({}, new Date(2026, 11, 15, 3, 59));
  assert.equal(cambios.dias[0].fecha, HOY);
});

test('el rescate cierra los días que faltaban y cobra el bono de regreso', () => {
  const { cambios, logro } = rescatarCon({ dias: ganados('2026-12-09', 3) });
  assert.deepEqual(cambios.dias.map((d) => [d.fecha, d.ganado]), [['2026-12-12', false], ['2026-12-13', false], [HOY, true]]);
  assert.equal(cambios.eventos_xp[0].multiplicadores.regreso, 2);
  assert.equal(cambios.eventos_xp[0].xp_final, 20); // 10 × 2 × 1,02
  assert.equal(logro.dias_ganados, 4);
});

test('un rescate puede subir de nivel y entrega el regalo', () => {
  const eventos = [{ atributo: null, fecha: '2026-12-01', xp_final: 145, xp_contada: 145 }];
  const { cambios, logro } = rescatarCon({ eventos });
  assert.equal(logro.nivel, 2);
  assert.deepEqual(cambios.eventos_xp.map((e) => e.tipo), ['rescate', 'regalo-2']);
  assert.deepEqual(logro.pagos, [{ tipo: 'rescate', xp: 10 }, { tipo: 'regalo-2', xp: 34 }]);
});

test('empezar después del rescate sigue siendo el primer inicio y no gana el día otra vez', () => {
  const { cambios } = rescatarCon({ dias: ganados('2026-12-09', 3) });
  const opcion = { id: 'm', titulo: 'Leer', atributo: 'mente', dificultad: 'media', diasPendiente: 3, esGolpe: false };
  const sesion = nuevaSesion({ id: 's', opcion, emocion: 'cansado' }, AHORA);
  const dias = [...ganados('2026-12-09', 3), ...cambios.dias];
  const c = cobrarInicio(sesion,
    { eventos: cambios.eventos_xp, dias, sesiones: [], hardcore: {}, azar: () => 0.1 }, new Date(AHORA.getTime() + 300_000));
  const [inicio] = c.sesiones;
  assert.equal(inicio.numero_inicio, 1);
  assert.equal(inicio.recompensas[0].dia_ganado, false);
  assert.equal(inicio.recompensas[0].dias_ganados, 4);
  assert.equal(c.dias[0].rescate, true, 'el día conserva que hubo rescate');
  assert.equal(c.eventos_xp[0].multiplicadores.regreso, 2, 'el bono dura todo el día');
  assert.equal(iniciosEvitados(c.sesiones, HOY), 1);
});

test('la cuarta opción es la tarea que más se evita, si hay alguna', () => {
  const opcion = (id, diasPendiente, esGolpe = false) =>
    ({ id, titulo: id, atributo: 'mente', dificultad: 'media', diasPendiente, esGolpe });
  assert.equal(rescates([]).length, 3);
  assert.equal(rescates([opcion('nueva', 1)]).length, 3, 'una tarea reciente no es evitada');
  const [, , , evitada] = rescates([opcion('vieja', 4), opcion('antigua', 12), opcion('nueva', 0)]);
  assert.equal(evitada.detalle, 'antigua');
  assert.equal(evitada.atributo, 'mente');
});

test('el séptimo día ganado avisa que trae un escudo; el octavo, no', () => {
  assert.equal(ganarDia(ganados('2026-12-01', 5), '2026-12-06').logro.escudo, false);
  assert.equal(ganarDia(ganados('2026-12-01', 6), '2026-12-07').logro.escudo, true);
  assert.equal(ganarDia(ganados('2026-12-01', 7), '2026-12-08').logro.escudo, false);
  assert.equal(ganarDia(ganados('2026-12-01', 20), '2026-12-21').logro.escudo, false, 'ya tiene los 2');
  assert.equal(ganarDia(ganados('2026-12-01', 7), '2026-12-07').logro.escudo, false, 'el día ya estaba ganado');
  assert.deepEqual([0, 6, 7, 10].map(diasParaEscudo), [7, 1, 7, 4]);
});

test('los escudos recientes solo cuentan si cubrieron todos los días perdidos', () => {
  const con = (cantidad, hoy) => {
    const dias = ganados('2026-12-01', cantidad);
    return escudosRecientes([...dias, ...cerrarDias(dias, hoy)], hoy);
  };
  assert.equal(con(7, '2026-12-08'), 0, 'ayer se ganó');
  assert.equal(con(7, '2026-12-09'), 1);
  assert.equal(con(7, '2026-12-10'), 0, 'un escudo no cubre dos días');
  assert.equal(con(14, '2026-12-17'), 2);
  assert.equal(escudosRecientes([], HOY), 0);
});

test('un día ya cerrado como perdido se puede ganar y devuelve su escudo', () => {
  const dias = ganados('2026-12-01', 7);
  const cerrados = [...dias, ...cerrarDias(dias, '2026-12-09')];
  assert.equal(calcularRacha(cerrados).escudos, 0);
  const { dias: despues } = ganarDia(cerrados, '2026-12-08');
  assert.ok(diaGanado(despues, '2026-12-08'));
  assert.deepEqual(calcularRacha(despues), { racha: 8, escudos: 1, dias_ganados: 8 });
});
