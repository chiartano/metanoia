// Leer y abrir los cofres. Las reglas están en reglas/cofre.js.
import { cofresParaLegendario } from '../reglas/botin.js';
import { abrirCofre, cofreDeHoy, cofresListos } from '../reglas/cofre.js';
import { guardar, leer, todos } from './db.js';
import { enFila } from './fila.js';
import { leerPerfil } from './perfil.js';

async function contexto() {
  const [dias, cofres, jefes, { hora_cofre: hora }] = await Promise.all([
    todos('dias'), todos('cofres'), todos('jefes'), leerPerfil(),
  ]);
  return { dias, cofres, jefes, hora };
}

export async function leerCofres(ahora = new Date()) {
  const datos = await contexto();
  return {
    hora: datos.hora,
    listos: cofresListos(datos, ahora),
    deHoy: cofreDeHoy(datos, ahora),
    paraLegendario: cofresParaLegendario(datos.cofres),
  };
}

// Abre el primero de la lista. Devuelve null si ya no queda ninguno.
export const abrirSiguienteCofre = () => enFila(async () => {
  const ahora = new Date();
  const datos = await contexto();
  const [cofre] = cofresListos(datos, ahora);
  if (!cofre) return null;
  const [eventos, inventario] = await Promise.all([todos('eventos_xp'), leer('inventario', 'inventario')]);
  const { cambios, logro } = abrirCofre(cofre, { eventos, inventario, cofres: datos.cofres, azar: Math.random }, ahora);
  await guardar(cambios);
  return logro;
});
