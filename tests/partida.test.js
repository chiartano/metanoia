import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EMOCIONES, primerPaso } from '../ia/sin-ia.js';
import { iniciosEvitados } from '../reglas/misiones.js';
import { cobrarInicio, enCurso, estadoDe, nuevaSesion, salir, terminar, vigilar } from '../reglas/partida.js';
import { calcularRacha } from '../reglas/racha.js';

const HOY = '2026-12-14';
const ENTRADA = new Date(2026, 11, 14, 15, 0); // 3 p. m.: sin bono de primer golpe.
const tras = (minutos, desde = ENTRADA) => new Date(desde.getTime() + minutos * 60_000);

// Tiradas de botín según la tabla: 60 % 10 XP, 25 % 25 XP, 10 % ticket, 4 % crítico, 1 % fragmento.
const DIEZ_XP = () => 0.1;
const TICKET = () => 0.9;
const CRITICO = () => 0.97;
const FRAGMENTO = () => 0.995;

const MISION = { id: 'm1', titulo: 'Leer', atributo: 'mente', dificultad: 'media', diasPendiente: 0, esGolpe: false };
const JEFE = {
  id: 'j1', titulo: 'Tesis', vence: null, derrotado_en: null,
  golpes: [{ id: 'g1', hp: 50, hecho_en: '2026-12-10' }, { id: 'g2', hp: 50, hecho_en: null }],
};
const GOLPE = { id: 'g2', jefe_id: 'j1', titulo: 'Cerrar', atributo: 'mente', dificultad: 'dura', diasPendiente: 0, esGolpe: true };

const sesion = (opcion = MISION, { ahora = ENTRADA, minutos = 25, id = 's1' } = {}) =>
  nuevaSesion({ id, opcion, emocion: 'aburre', minutos }, ahora);
const contexto = (cambios = {}) => ({
  eventos: [], dias: [], sesiones: [], inventario: undefined, jefe: undefined, hardcore: {}, azar: DIEZ_XP, ...cambios,
});
const tipos = (cambios) => Object.fromEntries(cambios.eventos_xp.map((e) => [e.tipo, e.xp_final]));

test('las fases dependen solo de la hora de entrada', () => {
  const s = sesion();
  assert.equal(estadoDe(s, tras(0)).fase, 'libre');
  assert.equal(estadoDe(s, tras(4.99)).fase, 'libre');
  assert.equal(estadoDe(s, tras(5)).fase, 'dentro');
  assert.equal(estadoDe(s, tras(24.99)).fase, 'dentro');
  assert.equal(estadoDe(s, tras(25)).fase, 'cumplida');
  assert.equal(estadoDe(s, tras(600)).pasado, 25 * 60_000, 'nunca pasa del plan');
  assert.equal(estadoDe(s, tras(32)).extra, 7 * 60_000, 'pero el tiempo de más sigue contando');
  assert.equal(estadoDe(s, tras(10)).extra, 0);
  assert.equal(estadoDe(s, tras(-60)).pasado, 0, 'un reloj atrasado no rompe nada');
  assert.equal(estadoDe(s, tras(2)).falta, 3 * 60_000, 'primero cuenta hacia el minuto 5');
  assert.equal(estadoDe(s, tras(6)).falta, 19 * 60_000, 'y después hacia el final');
});

test('salir en los minutos libres no cuenta ni castiga', () => {
  const s = salir(sesion({ ...MISION, diasPendiente: 9 }), tras(3));
  assert.equal(s.resultado, 'salida_libre');
  assert.equal(enCurso(s), false);
  assert.deepEqual(s.recompensas, []);
  assert.equal(iniciosEvitados([s], HOY), 0);
  // Tampoco gasta el primer lugar del combo.
  const otra = cobrarInicio(sesion(MISION, { id: 's2' }), contexto({ sesiones: [s] }), tras(5));
  assert.equal(otra.sesiones[0].numero_inicio, 1);
});

test('el minuto 5 gana el día, paga el inicio y lanza la tirada', () => {
  assert.throws(() => cobrarInicio(sesion(), contexto(), tras(4.9)), /minutos libres/);
  const c = cobrarInicio(sesion(), contexto(), tras(5));
  assert.deepEqual(c.dias, [{ fecha: HOY, ganado: true, rescate: false, escudo_usado: false, racha_cero: false }]);
  // 30 de base con racha de 1 día (×1,02) = 31, más 10 de botín.
  assert.deepEqual(tipos(c), { inicio: 31, botin: 10 });
  const [recompensa] = c.sesiones[0].recompensas;
  assert.deepEqual(recompensa.premio, { tipo: 'xp', cantidad: 10 });
  assert.equal(recompensa.dia_ganado, true);
  assert.equal(recompensa.dias_ganados, 1);
  assert.equal(c.sesiones[0].resultado, 'inicio');
  assert.equal(enCurso(c.sesiones[0]), true, 'la partida sigue');
  assert.throws(() => cobrarInicio(c.sesiones[0], contexto(), tras(6)), /ya se cobró/);
});

test('empezar algo evitado paga más, da un ticket y cuenta en la semana', () => {
  const c = cobrarInicio(sesion({ ...MISION, diasPendiente: 10 }), contexto(), tras(5));
  assert.equal(tipos(c).inicio, 61); // 30 × 2 × 1,02
  assert.equal(c.inventario[0].tickets, 1);
  assert.equal(iniciosEvitados(c.sesiones, HOY), 1);
});

test('el primer golpe del día se mide con la hora de entrada', () => {
  const temprano = new Date(2026, 11, 14, 10, 57);
  const c = cobrarInicio(sesion(MISION, { ahora: temprano }), contexto(), tras(5, temprano));
  assert.equal(tipos(c).inicio, 51); // (30 + 20) × 1,02
});

test('cada inicio del día sube el combo y no vuelve a ganar el día', () => {
  let estado = contexto();
  const bases = [];
  for (let i = 1; i <= 5; i++) {
    const c = cobrarInicio(sesion({ ...MISION, atributo: ['mente', 'cuerpo', 'calma', 'negocio', 'vinculos'][i - 1] },
      { id: `s${i}` }), estado, tras(5));
    bases.push(c.eventos_xp[0].multiplicadores.combo);
    assert.equal(c.sesiones[0].recompensas[0].dia_ganado, i === 1);
    estado = { ...estado, dias: c.dias, sesiones: [...estado.sesiones, ...c.sesiones], eventos: [...estado.eventos, ...c.eventos_xp] };
  }
  assert.deepEqual(bases, [1, 1.1, 1.2, 1.3, 1.3]);
  assert.equal(calcularRacha(estado.dias).dias_ganados, 1);
});

test('cobrar al día siguiente paga en el día en que se entró', () => {
  const c = cobrarInicio(sesion(), contexto(), tras(60 * 20));
  assert.equal(c.dias.at(-1).fecha, HOY);
  assert.ok(c.eventos_xp.every((e) => e.fecha === HOY));
});

test('ganar un día cierra los que faltaban y activa el bono de regreso', () => {
  const dias = [{ fecha: '2026-12-10', ganado: true }];
  const c = cobrarInicio(sesion(), contexto({ dias }), tras(5));
  assert.deepEqual(c.dias.map((d) => [d.fecha, d.ganado]),
    [['2026-12-11', false], ['2026-12-12', false], ['2026-12-13', false], [HOY, true]]);
  assert.equal(c.eventos_xp[0].multiplicadores.regreso, 2);
});

const empezada = (opcion = MISION, opciones) =>
  cobrarInicio(sesion(opcion, opciones), contexto({ jefe: opcion.esGolpe ? JEFE : undefined }), tras(5));

test('«Avancé» exige cumplir el tiempo, paga la sesión y deja la misión pendiente', () => {
  const inicio = empezada();
  const ctx = contexto({ eventos: inicio.eventos_xp, dias: inicio.dias, mision: { id: 'm1', estado: 'pendiente' } });
  assert.throws(() => terminar(inicio.sesiones[0], 'avance', ctx, tras(20)), /cumplir el tiempo/);
  const c = terminar(inicio.sesiones[0], 'avance', ctx, tras(25));
  assert.deepEqual(tipos(c), { sesion: 41, botin: 10 });
  assert.equal(c.misiones, undefined);
  assert.equal(c.sesiones[0].resultado, 'avance');
  assert.equal(c.sesiones[0].minutos, 25);
  assert.equal(c.sesiones[0].recompensas.length, 2);
  assert.throws(() => terminar(c.sesiones[0], 'hecho', ctx, tras(26)), /no se puede terminar/);
});

test('«Hecho» antes de tiempo paga la misión, no la sesión; al cumplirlo paga las dos', () => {
  const inicio = empezada();
  const ctx = contexto({ eventos: inicio.eventos_xp, dias: inicio.dias, mision: { id: 'm1', estado: 'pendiente' } });
  const pronto = terminar(inicio.sesiones[0], 'hecho', ctx, tras(12));
  assert.deepEqual(tipos(pronto), { mision: 31, botin: 10 });
  assert.equal(pronto.misiones[0].estado, 'hecha');
  const completo = terminar(inicio.sesiones[0], 'hecho', ctx, tras(40));
  assert.equal(completo.eventos_xp[0].tipo, 'sesion');
  assert.equal(completo.eventos_xp[1].tipo, 'mision');
});

test('un golpe quita vida, da su ticket y, si era el último, derrota al jefe', () => {
  const inicio = empezada(GOLPE);
  assert.equal(inicio.inventario[0].tickets, 1, 'un golpe siempre cuenta como evitado');
  const c = terminar(inicio.sesiones[0], 'hecho',
    contexto({ eventos: inicio.eventos_xp, dias: inicio.dias, inventario: inicio.inventario[0], jefe: JEFE }), tras(10));
  assert.equal(tipos(c).golpe, 153); // 60 × 2,5 × 1,02
  assert.equal(c.inventario[0].tickets, 2);
  assert.equal(c.jefes[0].golpes[1].hecho_en, HOY);
  assert.equal(c.jefes[0].derrotado_en, HOY);
  assert.equal(c.sesiones[0].recompensas[1].jefe.derrotado, true);
  assert.equal(JEFE.golpes[1].hecho_en, null, 'no altera lo que recibe');
});

test('cada premio del botín llega a su lugar', () => {
  const con = (azar) => cobrarInicio(sesion(), contexto({ azar }), tras(5));
  assert.equal(con(TICKET).inventario[0].tickets, 1);
  assert.equal(con(FRAGMENTO).inventario[0].fragmentos, 1);
  assert.deepEqual(tipos(con(CRITICO)), { inicio: 61 }); // 30 × 1,02 × 2
});

test('subir de nivel regala parte de la barra y lo anuncia', () => {
  const eventos = [{ id: 'b', fecha: HOY, tipo: 'bienvenida', atributo: null, xp_final: 100, xp_contada: 100 }];
  const c = cobrarInicio(sesion(), contexto({ eventos, azar: CRITICO }), tras(5));
  assert.deepEqual(tipos(c), { inicio: 61, 'regalo-2': 34 });
  assert.equal(c.sesiones[0].recompensas[0].nivel, 2);
});

test('seguir después del plan guarda los minutos de verdad y paga lo mismo', () => {
  const inicio = empezada();
  const ctx = contexto({ eventos: inicio.eventos_xp, dias: inicio.dias, mision: { id: 'm1', estado: 'pendiente' } });
  const justo = terminar(inicio.sesiones[0], 'avance', ctx, tras(25));
  const largo = terminar(inicio.sesiones[0], 'avance', ctx, tras(41));
  assert.equal(largo.sesiones[0].minutos, 41);
  assert.deepEqual(tipos(largo), tipos(justo));
});

test('salir después del minuto 5 conserva lo cobrado', () => {
  const s = salir(empezada().sesiones[0], tras(9));
  assert.equal(s.resultado, 'inicio');
  assert.equal(s.minutos, 9);
  assert.equal(s.recompensas.length, 1);
});

test('cada emoción tiene su primer paso', () => {
  assert.equal(EMOCIONES.length, 5);
  for (const { id } of EMOCIONES) assert.match(primerPaso(id), /^[A-ZÁÉÍÓÚ].+\.$/);
});

// ---- Taller con cronómetro (hito 3) ----

const cronometro = () => nuevaSesion({ id: 'c1', opcion: MISION }, ENTRADA);

test('sin minutos, la sesión es de cronómetro con plan interno de 10', () => {
  const s = cronometro();
  assert.equal(s.cronometro, true);
  assert.equal(s.minutos_plan, 10);
  assert.equal(sesion().cronometro, false);
});

test('con cronómetro se puede marcar «Avancé» antes de los 10 minutos', () => {
  const iniciada = cobrarInicio(cronometro(), contexto(), tras(5)).sesiones[0];
  const cerrada = terminar(iniciada, 'avance', contexto(), tras(7)).sesiones[0];
  assert.equal(cerrada.resultado, 'avance');
  assert.equal(cerrada.minutos, 7);
});

test('con cronómetro el tiempo de más suma minutos reales', () => {
  const iniciada = cobrarInicio(cronometro(), contexto(), tras(5)).sesiones[0];
  const cerrada = terminar(iniciada, 'hecho', contexto(), tras(47)).sesiones[0];
  assert.equal(cerrada.minutos, 47);
});

test('con límite, «Avancé» sigue pidiendo el tiempo cumplido', () => {
  const iniciada = cobrarInicio(sesion(), contexto(), tras(5)).sesiones[0];
  assert.throws(() => terminar(iniciada, 'avance', contexto(), tras(7)));
});

test('vigilar pregunta a los 90 minutos y cierra 10 después en el último momento seguro', () => {
  const s = cronometro();
  assert.equal(vigilar(s, tras(89)).estado, 'trabajando');
  assert.equal(vigilar(s, tras(91)).estado, 'preguntar');
  const olvidada = vigilar(s, tras(101));
  assert.equal(olvidada.estado, 'olvidada');
  assert.equal(olvidada.cierre.getTime(), tras(90).getTime());
  const confirmada = { ...s, sigue_en: tras(91).toISOString() };
  assert.equal(vigilar(confirmada, tras(101)).estado, 'trabajando');
  assert.equal(vigilar(sesion(), tras(300)).estado, 'trabajando', 'con límite no se vigila');
});
