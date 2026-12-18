// Una pieza por sesión: al terminar una sesión que contó, y en cada día ganado sin
// sesión (rescate o «lo hice en la obra»), sale al azar un accesorio que todavía no tiene.
// La primera pieza de cada día prefiere algo del cuarto, para que el cuarto cambie.
// Lo que salió se guarda en `personaje.piezas`, así no se tira dos veces lo mismo.
import { fechaDeJuego } from './fecha.js';

const CUENTAN = new Set(['hecho', 'avance', 'abandono']);

// Lo que aún no recibió su tirada desde que existen las piezas (`personaje.piezas_desde`).
// Devuelve [{ fuente, fecha, atributo }], en orden.
export function piezasPorGanar({ sesiones, dias, personaje }) {
  const desde = personaje.piezas_desde;
  if (!desde) return [];
  const hechas = new Set((personaje.piezas ?? []).map((p) => p.fuente));
  const fechaDesde = fechaDeJuego(new Date(desde));
  const deSesiones = sesiones
    .filter((s) => s.fin && s.fin >= desde && CUENTAN.has(s.resultado))
    .toSorted((a, b) => (a.fin < b.fin ? -1 : 1))
    .map((s) => ({ fuente: `sesion:${s.id}`, fecha: s.fecha, atributo: s.tarea.atributo }));
  const conSesion = new Set([...deSesiones.map((p) => p.fecha), ...(personaje.piezas ?? []).map((p) => p.fecha)]);
  const deDias = dias
    .filter((d) => d.ganado && d.fecha >= fechaDesde && !conSesion.has(d.fecha))
    .map((d) => ({ fuente: `dia:${d.fecha}`, fecha: d.fecha, atributo: null }));
  return [...deSesiones, ...deDias].filter((p) => !hechas.has(p.fuente));
}

// `faltan`: los accesorios que no tiene. Si es la primera del día, prefiere los del cuarto
// (los que tienen `lugar`). La mitad de las veces sale de lo que se trabajó.
// `azar`: función que da números entre 0 y 1.
export function tirarPieza(faltan, { atributo, primeraDelDia }, azar = Math.random) {
  if (faltan.length === 0) return null;
  let bolsa = faltan;
  const delCuarto = bolsa.filter((d) => d.lugar);
  if (primeraDelDia && delCuarto.length > 0) bolsa = delCuarto;
  const delAtributo = bolsa.filter((d) => d.atributo === atributo);
  if (delAtributo.length > 0 && azar() < 0.5) bolsa = delAtributo;
  return bolsa[Math.floor(azar() * bolsa.length) % bolsa.length];
}
