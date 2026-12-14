import { guardar, leer } from './db.js';

const ID = 'perfil';

const INICIAL = {
  id: ID,
  nombre: '',
  hora_cofre: '21:00',
  atributos_foco: [],
  hardcore: { racha_cero: false, abandono_pierde: false, apuestas: false, sin_cambio: false },
  ia_activa: true,
};

export const leerPerfil = async () => ({ ...INICIAL, ...(await leer('perfil', ID)) });

export async function cambiarPerfil(cambios) {
  const perfil = { ...(await leerPerfil()), ...cambios, id: ID };
  await guardar({ perfil: [perfil] });
  return perfil;
}
