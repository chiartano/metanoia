// Los interruptores del modo Hardcore.
import { abrirDia } from './partida.js';
import { cambiarPerfil, leerPerfil } from './perfil.js';

// Primero se cierran los días que ya pasaron, con las reglas que tenían: encender o apagar
// algo hoy no cambia cómo se resolvió ayer.
export async function cambiarHardcore(interruptor, valor) {
  await abrirDia();
  const { hardcore } = await leerPerfil();
  return cambiarPerfil({ hardcore: { ...hardcore, [interruptor]: valor } });
}
