// Almacenes de IndexedDB y la clave de cada uno. Cualquier cambio aquí exige
// subir VERSION_BD y escribir la migración en db.js.
export const VERSION_BD = 3;

export const ALMACENES = {
  perfil: { clave: 'id' },
  misiones: { clave: 'id', indices: ['estado'] },
  jefes: { clave: 'id' },
  sesiones: { clave: 'id', indices: ['inicio'] },
  eventos_xp: { clave: 'id', indices: ['fecha'] },
  dias: { clave: 'fecha' },
  // Lleva id porque en una misma fecha puede haber cofre nocturno y cofre de jefe.
  cofres: { clave: 'id', indices: ['fecha'] },
  inventario: { clave: 'id' },
  tentaciones: { clave: 'id' },
  canjes: { clave: 'id', indices: ['fecha'] },
  // Desde la versión 2.
  personaje: { clave: 'id' },
  evitaciones: { clave: 'id', indices: ['fecha'] },
  // Desde la versión 3: un cierre de la noche por día del juego.
  cierres: { clave: 'fecha' },
};

export const NOMBRES = Object.keys(ALMACENES);
