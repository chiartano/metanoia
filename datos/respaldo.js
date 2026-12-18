// Formato del archivo de respaldo. Funciones puras: no tocan la base de datos.
import { ALMACENES, NOMBRES } from './esquema.js';

export const FORMATO = 4;

// Almacenes que no existían en los respaldos de cada formato anterior.
const NUEVOS_DESPUES_DE = {
  1: ['personaje', 'evitaciones', 'cierres', 'respuestas'], 2: ['cierres', 'respuestas'], 3: ['respuestas'],
};

export function crearRespaldo(almacenes, ahora = new Date()) {
  return { app: 'metanoia', formato: FORMATO, exportado_en: ahora.toISOString(), almacenes };
}

const esObjeto = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);

// Devuelve los almacenes listos para guardar o lanza un Error con un mensaje
// para el usuario. Nunca acepta un archivo a medias, porque importar reemplaza todo.
export function leerRespaldo(texto) {
  let datos;
  try {
    datos = JSON.parse(texto);
  } catch {
    throw new Error('El archivo está dañado o no es un respaldo de METANOIA.');
  }
  if (!esObjeto(datos) || datos.app !== 'metanoia' || !esObjeto(datos.almacenes)) {
    throw new Error('Este archivo no es un respaldo de METANOIA.');
  }
  if (!Number.isInteger(datos.formato) || datos.formato < 1) {
    throw new Error('El respaldo no indica su versión.');
  }
  if (datos.formato > FORMATO) {
    throw new Error('El respaldo viene de una versión más nueva. Actualiza la app y vuelve a intentarlo.');
  }

  const almacenes = {};
  for (const nombre of NOMBRES) {
    const nuevo = NUEVOS_DESPUES_DE[datos.formato]?.includes(nombre);
    const registros = datos.almacenes[nombre] ?? (nuevo ? [] : undefined);
    const { clave } = ALMACENES[nombre];
    const completo = Array.isArray(registros)
      && registros.every((r) => esObjeto(r) && typeof r[clave] === 'string' && r[clave] !== '');
    if (!completo) throw new Error(`El respaldo está incompleto: falla la parte «${nombre}».`);
    almacenes[nombre] = registros;
  }
  return almacenes;
}

export function nombreArchivo(ahora = new Date()) {
  const dos = (n) => String(n).padStart(2, '0');
  return `metanoia-${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}.json`;
}
