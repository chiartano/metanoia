// Tickets, tentaciones y títulos. Las reglas están en reglas/inventario.js y reglas/titulos.js.
import { fechaDeJuego } from '../reglas/fecha.js';
import { canjear, inventarioDe, validarTentacion } from '../reglas/inventario.js';
import { totalIniciosEvitados } from '../reglas/misiones.js';
import { nivelDeXp } from '../reglas/niveles.js';
import { calcularRacha } from '../reglas/racha.js';
import { titulosPorHitos } from '../reglas/titulos.js';
import { totales } from '../reglas/xp.js';
import { guardar, leer, todos } from './db.js';
import { enFila } from './fila.js';

export const leerInventario = async () => inventarioDe(await leer('inventario', 'inventario'));

// ---- Títulos ----

// Lo que miden los títulos por hitos. Ninguna de estas cuentas baja nunca.
export async function leerMedidas() {
  const [sesiones, dias, jefes, eventos] = await Promise.all([
    todos('sesiones'), todos('dias'), todos('jefes'), todos('eventos_xp'),
  ]);
  return {
    inicios: totalIniciosEvitados(sesiones),
    dias_ganados: calcularRacha(dias).dias_ganados,
    jefes: jefes.filter((j) => j.derrotado_en).length,
    nivel: nivelDeXp(totales(eventos).general),
  };
}

// Guarda los títulos por hitos recién ganados y devuelve sus ids, para anunciarlos.
export const recogerTitulos = () => enFila(async () => {
  const [inventario, medidas] = await Promise.all([leerInventario(), leerMedidas()]);
  const nuevos = titulosPorHitos(medidas, inventario.titulos);
  if (nuevos.length > 0) {
    await guardar({
      inventario: [{
        ...inventario,
        titulos: [...inventario.titulos, ...nuevos],
        titulo_activo: inventario.titulo_activo ?? nuevos[0],
      }],
    });
  }
  return nuevos;
});

// `id` es '' para no mostrar ninguno. Con null, el próximo título se mostraría solo.
export const mostrarTitulo = (id) => enFila(async () => {
  await guardar({ inventario: [{ ...(await leerInventario()), titulo_activo: id }] });
});

// ---- Tentaciones ----

export const leerTentaciones = async () => (await todos('tentaciones')).filter((t) => !t.archivada);

export const guardarTentacion = ({ id = crypto.randomUUID(), nombre, precio_tickets }) =>
  guardar({ tentaciones: [validarTentacion({ id, nombre, precio_tickets, archivada: false })] });

// Se archiva en lugar de borrarse, porque los canjes la mencionan.
export const archivarTentacion = (tentacion) => guardar({ tentaciones: [{ ...tentacion, archivada: true }] });

export const canjearTentacion = (tentacion) => enFila(async () => {
  const cambios = canjear(tentacion, await leerInventario(), {
    id: crypto.randomUUID(), fecha: fechaDeJuego(new Date()),
  });
  await guardar(cambios);
  return cambios.inventario[0].tickets;
});
