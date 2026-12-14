import assert from 'node:assert/strict';
import { test } from 'node:test';
import { abrirCofre, cofreDeHoy, cofresListos } from '../reglas/cofre.js';
import { CONFIG } from '../reglas/config.js';
import { sumarDias } from '../reglas/fecha.js';

const HOY = '2026-12-14';
const a = (hora, minuto = 0, dia = 14) => new Date(2026, 11, dia, hora, minuto);
const ganado = (fecha) => ({ fecha, ganado: true });
const con = (cambios) => ({ dias: [], cofres: [], jefes: [], hora: '21:00', ...cambios });
const contexto = (cambios) => ({ eventos: [], cofres: [], inventario: undefined, azar: () => 0.5, ...cambios });
const NOCTURNO = { id: `nocturno:${HOY}`, tipo: 'nocturno', fecha: HOY };

test('el cofre cuenta atrás y solo se abre si el día fue ganado', () => {
  const sinGanar = con();
  assert.deepEqual(cofreDeHoy(sinGanar, a(20)), { estado: 'cerrado', ganado: false, falta: 3_600_000 });
  assert.equal(cofreDeHoy(sinGanar, a(22)).estado, 'cerrado', 'pasada la hora, sigue cerrado');
  assert.deepEqual(cofresListos(sinGanar, a(22)), []);

  const conDia = con({ dias: [ganado(HOY)] });
  assert.equal(cofreDeHoy(conDia, a(20, 59)).estado, 'esperando');
  assert.deepEqual(cofresListos(conDia, a(20, 59)), []);
  assert.equal(cofreDeHoy(conDia, a(21)).estado, 'listo');
  assert.deepEqual(cofresListos(conDia, a(21)), [NOCTURNO]);
  assert.equal(cofreDeHoy({ ...conDia, cofres: [NOCTURNO] }, a(21)).estado, 'abierto');
  assert.deepEqual(cofresListos({ ...conDia, cofres: [NOCTURNO] }, a(21)), []);
});

test('una hora de madrugada pertenece a la noche del mismo día del juego', () => {
  const dias = [ganado(HOY)];
  assert.equal(cofreDeHoy(con({ dias, hora: '01:30' }), a(23)).estado, 'esperando');
  assert.equal(cofreDeHoy(con({ dias, hora: '01:30' }), a(1, 30, 15)).estado, 'listo');
});

test('el cofre de un día ganado espera hasta que se abra; el de un día perdido no existe', () => {
  const dias = [ganado('2026-12-12'), { fecha: '2026-12-13', ganado: false }, ganado(HOY)];
  assert.deepEqual(cofresListos(con({ dias }), a(10)).map((c) => c.fecha), ['2026-12-12']);
  assert.deepEqual(cofresListos(con({ dias }), a(21)).map((c) => c.fecha), ['2026-12-12', HOY]);
});

test('cada jefe derrotado tiene un cofre épico, también los de antes', () => {
  const jefes = [{ id: 'a', titulo: 'Tesis', derrotado_en: '2026-12-10' }, { id: 'b', titulo: 'Vivo', derrotado_en: null }];
  const [cofre, ...otros] = cofresListos(con({ jefes }), a(9));
  assert.deepEqual([cofre.id, cofre.jefe, otros.length], ['jefe:a', 'Tesis', 0]);
  const { cambios, logro } = abrirCofre(cofre, contexto(), a(9));
  assert.equal(logro.rareza, 'epico');
  assert.equal(cambios.eventos_xp[0].xp_contada, 300);
  assert.deepEqual([cambios.inventario[0].tickets, cambios.inventario[0].fragmentos], [2, 1]);
  assert.deepEqual(cofresListos(con({ jefes, cofres: cambios.cofres }), a(9)), []);
});

test('abrir entrega el contenido, sube de nivel y no se puede cobrar dos veces', () => {
  const { cambios, logro } = abrirCofre(NOCTURNO, contexto({ azar: () => 0.2 }), a(21));
  assert.equal(logro.rareza, 'raro');
  assert.deepEqual(cambios.eventos_xp.map((e) => [e.id, e.tipo, e.xp_contada]), [[`cofre:nocturno:${HOY}`, 'cofre', 120]]);
  assert.equal(cambios.inventario[0].tickets, 1);
  assert.equal(logro.nivel, null);

  const conXp = abrirCofre(NOCTURNO, contexto({ eventos: [{ atributo: null, xp_contada: 140 }] }), a(21));
  assert.equal(conXp.logro.nivel, 2);
  assert.equal(conXp.logro.pagos.at(-1).tipo, 'regalo-2');
});

test('la piedad garantiza el legendario en el cofre 60, con su título', () => {
  const cofres = Array.from({ length: CONFIG.cofre.piedad - 1 }, (_, i) =>
    ({ id: `nocturno:${i}`, tipo: 'nocturno', fecha: sumarDias('2026-10-01', i), rareza: 'comun' }));
  const antes = abrirCofre(NOCTURNO, contexto({ cofres: cofres.slice(1), azar: () => 0.9 }), a(21));
  assert.equal(antes.logro.rareza, 'comun', 'el número 59 todavía no');
  const { logro, cambios } = abrirCofre(NOCTURNO, contexto({ cofres, azar: () => 0.9 }), a(21));
  assert.deepEqual([logro.rareza, logro.por_piedad, logro.titulos.length], ['legendario', true, 1]);
  assert.deepEqual(cambios.inventario[0].titulos, logro.titulos);
  assert.equal(abrirCofre(NOCTURNO, contexto({ cofres: [...cofres, { ...cambios.cofres[0], fecha: '2026-12-01' }], azar: () => 0.9 }), a(21)).logro.rareza, 'comun');
});
