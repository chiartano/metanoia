// Títulos: los de hitos se ganan por lo hecho; los raros, con fragmentos; los legendarios,
// en el cofre. El inventario guarda sus ids, en el orden en que se ganaron.
import { CONFIG } from './config.js';

// Un nombre por cada meta de CONFIG.titulos.
const DE_HITOS = {
  inicios: ['Quien cruzó la puerta', 'Sin temor al musgo', 'Umbral conquistado'],
  dias_ganados: ['En pie', 'Amanecer constante', 'Centinela de la luz'],
  jefes: ['Quien dio la cara', 'Azote de lo pendiente', 'Memoria de batallas'],
  nivel: ['Paso firme', 'Voluntad de piedra', 'Montaña que avanza'],
};

const RAROS = [
  'Filo del alba', 'Guardia del umbral', 'Mano que empieza', 'Llave de bronce', 'Raíz y martillo', 'Brasa despierta',
  'Sombra del arco', 'Temple de madera', 'Eco del primer golpe', 'Luz en la rendija', 'Voz de piedra', 'Paso sin ruido',
];

const LEGENDARIOS = [
  'La puerta abierta', 'Corona de musgo', 'Fin de la espera', 'Quien siempre vuelve', 'Señorío del ahora', 'Tormenta en calma',
];

const enId = (nombre) => nombre.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\W+/g, '-');
const lista = (nombres, rareza) => nombres.map((nombre) => ({ id: enId(nombre), nombre, rareza }));

export const metas = () => Object.entries(DE_HITOS).flatMap(([medida, nombres]) =>
  lista(nombres, 'hito').map((titulo, i) => ({ ...titulo, medida, meta: CONFIG.titulos[medida][i] })));

const AL_AZAR = { raro: lista(RAROS, 'raro'), legendario: lista(LEGENDARIOS, 'legendario') };
const todosLosTitulos = () => [...metas(), ...AL_AZAR.raro, ...AL_AZAR.legendario];

export const tituloPorId = (id) => todosLosTitulos().find((t) => t.id === id) ?? null;

// `medidas`: { inicios, dias_ganados, jefes, nivel }. Solo devuelve los que faltan.
export const titulosPorHitos = (medidas, propios) => metas()
  .filter(({ id, medida, meta }) => medidas[medida] >= meta && !propios.includes(id))
  .map((t) => t.id);

function sortear(rareza, propios, azar) {
  const libres = AL_AZAR[rareza].filter((t) => !propios.includes(t.id));
  return libres[Math.floor(azar() * libres.length)]?.id;
}

// Suma tickets, fragmentos y títulos al inventario. Los fragmentos se convierten solos en
// un título raro al completar los que hacen falta; si ya no quedan títulos, se conservan.
export function sumarPremios(inventario, { tickets = 0, fragmentos = 0, titulos = 0 }, azar = Math.random) {
  const precio = CONFIG.cofre.fragmentos_por_titulo;
  const propios = [...inventario.titulos];
  const nuevos = [];
  const ganar = (rareza) => {
    const id = sortear(rareza, propios, azar);
    if (id) {
      propios.push(id);
      nuevos.push(id);
    }
    return Boolean(id);
  };

  for (let i = 0; i < titulos; i++) ganar('legendario');
  let restantes = inventario.fragmentos + fragmentos;
  while (restantes >= precio && ganar('raro')) restantes -= precio;

  return {
    inventario: {
      ...inventario,
      tickets: inventario.tickets + tickets,
      fragmentos: restantes,
      titulos: propios,
      titulo_activo: inventario.titulo_activo ?? nuevos[0] ?? null,
    },
    titulos: nuevos,
  };
}
