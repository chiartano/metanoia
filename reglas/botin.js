// Las tiradas al azar: botín inmediato, cofres y piedad.
import { elegirPonderado } from './azar.js';
import { CONFIG } from './config.js';

const contenidoDe = ({ rareza, xp, tickets, fragmentos, titulos }) =>
  ({ rareza, contenido: { xp, tickets, fragmentos, titulos } });

export function tirarBotin(azar = Math.random) {
  const { tipo, cantidad } = elegirPonderado(CONFIG.botin, (premio) => premio.probabilidad, azar);
  return { tipo, cantidad };
}

// Cofres nocturnos seguidos sin legendario. Los cofres de jefe no cuentan.
export function contadorPiedad(cofres) {
  const nocturnos = cofres.filter((c) => c.tipo === 'nocturno')
    .toSorted((a, b) => (a.fecha < b.fecha ? -1 : 1));
  return nocturnos.length - 1 - nocturnos.findLastIndex((c) => c.rareza === 'legendario');
}

// Cofres que faltan, como mucho, para el próximo legendario.
export const cofresParaLegendario = (cofres) => CONFIG.cofre.piedad - contadorPiedad(cofres);

export function tirarCofre(sinLegendario, azar = Math.random) {
  const { rarezas, piedad, margen_casi } = CONFIG.cofre;
  const tirada = azar() * 100;
  if (sinLegendario + 1 >= piedad) {
    return { tirada, ...contenidoDe(rarezas[0]), por_piedad: true, casi_legendario: false };
  }

  let limite = 0;
  const premio = rarezas.find((r) => tirada < (limite += r.probabilidad)) ?? rarezas.at(-1);
  const umbral = rarezas[0].probabilidad;
  return {
    tirada,
    ...contenidoDe(premio),
    por_piedad: false,
    casi_legendario: tirada >= umbral && tirada < umbral + margen_casi,
  };
}

// El que se abre al derrotar un jefe: épico garantizado, sin tirada.
export const cofreDeJefe = () => contenidoDe(CONFIG.cofre.rarezas.find((r) => r.rareza === 'epico'));
