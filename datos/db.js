// Envoltorio pequeño sobre IndexedDB.
import { ALMACENES, NOMBRES, VERSION_BD } from './esquema.js';

const NOMBRE_BD = 'metanoia';
let conexion;

function abrir() {
  conexion ??= new Promise((resolver, rechazar) => {
    const peticion = indexedDB.open(NOMBRE_BD, VERSION_BD);
    // Crea los almacenes que falten. Los que ya existen conservan sus datos.
    peticion.onupgradeneeded = () => {
      for (const [nombre, { clave, indices = [] }] of Object.entries(ALMACENES)) {
        if (peticion.result.objectStoreNames.contains(nombre)) continue;
        const almacen = peticion.result.createObjectStore(nombre, { keyPath: clave });
        for (const campo of indices) almacen.createIndex(campo, campo);
      }
    };
    peticion.onsuccess = () => {
      const bd = peticion.result;
      // Si otra pestaña actualiza el esquema, se suelta la conexión para no bloquearla.
      bd.onversionchange = () => { bd.close(); conexion = undefined; };
      bd.onclose = () => { conexion = undefined; };
      resolver(bd);
    };
    peticion.onerror = () => { conexion = undefined; rechazar(peticion.error); };
  });
  return conexion;
}

// Ejecuta `trabajo` en una sola transacción: o se guarda todo, o no se guarda nada.
// `trabajo` debe ser síncrono; puede devolver una petición para leer su resultado.
async function transaccion(nombres, modo, trabajo) {
  const bd = await abrir();
  return new Promise((resolver, rechazar) => {
    const tx = bd.transaction(nombres, modo);
    let peticion;
    tx.oncomplete = () => resolver(peticion?.result);
    tx.onabort = () => rechazar(tx.error ?? new Error('No se pudieron guardar los datos.'));
    try {
      peticion = trabajo((nombre) => tx.objectStore(nombre));
    } catch (error) {
      tx.onabort = () => rechazar(error);
      tx.abort();
    }
  });
}

export const leer = (nombre, clave) =>
  transaccion([nombre], 'readonly', (almacen) => almacen(nombre).get(clave));

export const todos = (nombre) =>
  transaccion([nombre], 'readonly', (almacen) => almacen(nombre).getAll());

// cambios: { misiones: [registro, …], dias: [registro, …] }
export const guardar = (cambios) =>
  transaccion(Object.keys(cambios), 'readwrite', (almacen) => {
    for (const [nombre, registros] of Object.entries(cambios)) {
      for (const registro of registros) {
        // La XP es un registro que solo crece: un evento existente no se puede pisar.
        if (nombre === 'eventos_xp') almacen(nombre).add(registro);
        else almacen(nombre).put(registro);
      }
    }
  });

export async function leerTodo() {
  const bd = await abrir();
  return new Promise((resolver, rechazar) => {
    const tx = bd.transaction(NOMBRES, 'readonly');
    const peticiones = NOMBRES.map((nombre) => [nombre, tx.objectStore(nombre).getAll()]);
    tx.oncomplete = () => resolver(Object.fromEntries(peticiones.map(([n, p]) => [n, p.result])));
    tx.onabort = () => rechazar(tx.error);
  });
}

export const reemplazarTodo = (almacenes) =>
  transaccion(NOMBRES, 'readwrite', (almacen) => {
    for (const nombre of NOMBRES) {
      almacen(nombre).clear();
      for (const registro of almacenes[nombre]) almacen(nombre).put(registro);
    }
  });

export const borrarTodo = () =>
  transaccion(NOMBRES, 'readwrite', (almacen) => {
    for (const nombre of NOMBRES) almacen(nombre).clear();
  });
