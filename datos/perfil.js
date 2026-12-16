import { CONFIG } from '../reglas/config.js';
import { guardar, leer } from './db.js';

const ID = 'perfil';

const INICIAL = {
  id: ID,
  nombre: '',
  hora_cofre: CONFIG.cofre.hora_por_defecto,
  atributos_foco: [],
  hardcore: { racha_cero: false, abandono_pierde: false, apuestas: false, sin_cambio: false },
  ia_activa: true,
  // Avisos del personaje por ntfy (datos/avisos.js). Sin tema, no se envía nada.
  avisos: { tema: null, manana: '06:00', seguimiento: '10:00' },
  iniciado_en: null, // Fecha en que terminó el primer uso.
  borrador_inicio: null, // Lo escrito en el primer uso, por si la app se cierra a mitad.
};

export const leerPerfil = async () => ({ ...INICIAL, ...(await leer('perfil', ID)) });

export async function cambiarPerfil(cambios) {
  const perfil = { ...(await leerPerfil()), ...cambios, id: ID };
  await guardar({ perfil: [perfil] });
  return perfil;
}
