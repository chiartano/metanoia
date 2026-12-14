// Dibuja las imágenes provisionales del personaje en imagenes/provisional/.
// Se usan mientras la ficha de cada atributo no esté aprobada. Se vuelve a correr solo si
// cambian estos dibujos: `node herramientas/provisionales.js`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SALIDA = new URL('../imagenes/provisional/', import.meta.url);
const EXPRESIONES = ['neutral', 'contento', 'concentrado', 'cansado', 'pidiendo'];

const PIEL = '#d9bdb8';
const PIEL_SOMBRA = '#b99692';
const PELO = '#3b0c31';
const CAMISA = '#00b140'; // El color que la app cambia por el de la ropa elegida.
const CAMISA_SOMBRA = '#008c33'; // El mismo tono con menos luz.
const PANTALON = '#5d5a6b';
const PANTALON_SOMBRA = '#474455';
const SUELA = '#fbf7e4';

const n = (v) => Number(v.toFixed(1));
const lienzo = (ancho, alto, contenido) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}">${contenido}</svg>\n`;
const trazo = (d, color, ancho, extra = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${ancho}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const forma = (d, color) => `<path d="${d}" fill="${color}"/>`;

// ---- Cuerpo ----

const CENTRO = 512;
const PIES = 1480;

// La cara cambia con la expresión; la pose, solo al pedir.
function cara(expresion, y) {
  const ojos = (dibujo) => [-62, 62].map((x) => dibujo(CENTRO + x)).join('');
  const punto = (x) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="17" fill="${PELO}"/>`;
  // Con `giro` positivo sube el lado de adentro: nunca debe parecer bravo.
  const ceja = (dy, giro) => ojos((x) => {
    const lado = x < CENTRO ? -1 : 1;
    return trazo(`M${x - 30} ${y - 48 + dy - lado * giro}L${x + 30} ${y - 48 + dy + lado * giro}`, PELO, 11);
  });
  const boca = (d) => trazo(d, PELO, 12);
  const b = y + 92;
  return {
    neutral: ojos(punto) + ceja(0, 0) + boca(`M${CENTRO - 34} ${b}H${CENTRO + 34}`),
    contento: ojos((x) => trazo(`M${x - 26} ${y + 8}Q${x} ${y - 26} ${x + 26} ${y + 8}`, PELO, 13))
      + ceja(-8, 4) + forma(`M${CENTRO - 52} ${b - 14}H${CENTRO + 52}Q${CENTRO + 40} ${b + 42} ${CENTRO} ${b + 42}T${CENTRO - 52} ${b - 14}Z`, PELO),
    concentrado: ojos(punto) + ceja(14, -2) + boca(`M${CENTRO - 24} ${b}H${CENTRO + 24}`),
    cansado: ojos((x) => trazo(`M${x - 26} ${y + 4}H${x + 26}`, PELO, 13)) + ceja(4, 9)
      + boca(`M${CENTRO - 32} ${b + 8}Q${CENTRO} ${b - 12} ${CENTRO + 32} ${b + 8}`),
    pidiendo: ojos(punto) + ceja(-14, 9) + boca(`M${CENTRO - 34} ${b - 6}Q${CENTRO} ${b + 22} ${CENTRO + 34} ${b - 6}`),
  }[expresion];
}

// De la etapa 1 a la 5 solo se endereza: hombros más altos y abiertos, cabeza al frente.
function cuerpo(etapa, expresion) {
  const t = (etapa - 1) / 4;
  const entre = (a, b) => n(a + (b - a) * t);
  const caido = expresion === 'cansado' ? 22 : 0;
  const ojos = entre(332, 268) + caido; // Altura de los ojos.
  const cabeza = { arriba: ojos - 150, abajo: ojos + 168, mitad: 128 };
  const hombro = { x: entre(176, 212), y: entre(612, 548) + caido };
  const cuello = cabeza.abajo - 30;
  const cadera = 985;
  const cintura = entre(164, 138);
  const codo = { x: entre(206, 262), y: 800 };
  const mano = { x: entre(196, 238), y: entre(1030, 1000) };

  const brazo = (lado) => {
    const x = (v) => n(CENTRO + lado * v);
    const pide = expresion === 'pidiendo' && lado === 1;
    const fin = pide ? { x: 330, y: 640 } : mano;
    const medio = pide ? { x: 290, y: 850 } : codo;
    return trazo(`M${x(hombro.x - 42)} ${hombro.y + 48}L${x(medio.x)} ${medio.y}L${x(fin.x)} ${fin.y}`, lado === 1 ? PIEL_SOMBRA : PIEL, 66)
      + `<circle cx="${x(fin.x)}" cy="${fin.y}" r="42" fill="${lado === 1 ? PIEL_SOMBRA : PIEL}"/>`
      + trazo(`M${x(hombro.x - 44)} ${hombro.y + 50}L${x((hombro.x - 44 + medio.x) / 2 + 8)} ${n((hombro.y + medio.y) / 2 + 26)}`, lado === 1 ? CAMISA_SOMBRA : CAMISA, 100);
  };
  const pierna = (lado) => {
    const x = (v) => n(CENTRO + lado * v);
    const color = lado === 1 ? PANTALON_SOMBRA : PANTALON;
    return forma(`M${x(0)} ${cadera - 20}H${x(cintura - 6)}L${x(134)} ${PIES - 62}H${x(34)}Z`, color)
      + forma(`M${x(26)} ${PIES - 70}H${x(136)}Q${x(186)} ${PIES - 46} ${x(190)} ${PIES - 14}H${x(26)}Z`, PELO)
      + forma(`M${x(24)} ${PIES - 18}H${x(192)}V${PIES}H${x(24)}Z`, SUELA);
  };
  const torso = `M${CENTRO - 70} ${cuello + 34}Q${CENTRO - hombro.x} ${hombro.y - 26} ${CENTRO - hombro.x} ${hombro.y + 60}`
    + `L${CENTRO - cintura} ${cadera + 20}H${CENTRO + cintura}L${CENTRO + hombro.x} ${hombro.y + 60}`
    + `Q${CENTRO + hombro.x} ${hombro.y - 26} ${CENTRO + 70} ${cuello + 34}Q${CENTRO} ${cuello + 92} ${CENTRO - 70} ${cuello + 34}Z`;
  const sombraTorso = `M${CENTRO} ${cuello + 64}Q${CENTRO + 40} ${cuello + 60} ${CENTRO + 70} ${cuello + 34}`
    + `Q${CENTRO + hombro.x} ${hombro.y - 26} ${CENTRO + hombro.x} ${hombro.y + 60}L${CENTRO + cintura} ${cadera + 20}H${CENTRO}Z`;

  return lienzo(1024, 1536, [
    pierna(-1), pierna(1),
    brazo(-1), brazo(1),
    forma(`M${CENTRO - 58} ${cuello - 30}H${CENTRO + 58}V${cuello + 40}Q${CENTRO} ${cuello + 96} ${CENTRO - 58} ${cuello + 40}Z`, PIEL_SOMBRA),
    forma(torso, CAMISA), forma(sombraTorso, CAMISA_SOMBRA),
    // Cabeza de arco, como la puerta, pero al revés.
    forma(`M${CENTRO - cabeza.mitad} ${cabeza.arriba + 60}V${ojos + 40}Q${CENTRO - cabeza.mitad} ${cabeza.abajo} ${CENTRO} ${cabeza.abajo}`
      + `T${CENTRO + cabeza.mitad} ${ojos + 40}V${cabeza.arriba + 60}Z`, PIEL),
    forma(`M${CENTRO - cabeza.mitad - 14} ${ojos - 22}Q${CENTRO - cabeza.mitad - 30} ${cabeza.arriba - 34} ${CENTRO} ${cabeza.arriba - 34}`
      + `T${CENTRO + cabeza.mitad + 14} ${ojos - 22}Q${CENTRO + 96} ${ojos - 96} ${CENTRO + 20} ${ojos - 92}Q${CENTRO - 84} ${ojos - 88} ${CENTRO - cabeza.mitad - 14} ${ojos - 22}Z`, PELO),
    cara(expresion, ojos),
  ].join(''));
}

// ---- Objetos, en un lienzo de 512 × 512 ----

const OBJETOS = {
  'botella-agua': forma('M196 150H316L334 210V470Q334 490 314 490H198Q178 490 178 470V210Z', '#b9d6cf')
    + forma('M178 300H334V470Q334 490 314 490H198Q178 490 178 470Z', '#7fb3a8') + forma('M204 96H308V150H204Z', PELO),
  tenis: forma('M40 360H190Q250 370 300 420Q440 428 470 470H40Z', '#f1ead0') + forma('M34 462H476V492H34Z', '#c487d4')
    + trazo('M196 380L232 352M232 402L268 372', PELO, 12),
  toalla: forma('M96 60Q256 10 330 90L316 470H176L170 170Q120 150 96 60Z', '#fbf7e4') + forma('M178 400H318V430H178Z', '#c487d4'),
  reloj: forma('M166 40H346V472H166Z', PELO) + '<circle cx="256" cy="256" r="150" fill="#fbf7e4"/>' + trazo('M256 256V166M256 256L318 290', PELO, 22),
  cuerda: trazo('M130 440Q40 180 220 220T300 400T420 250T380 450', '#d39c97', 26) + trazo('M130 440L120 490M380 450L392 496', PELO, 46),
  mancuernas: [[150, 360], [280, 440]].map(([x, y]) => trazo(`M${x - 70} ${y}H${x + 110}`, '#d9bdb8', 22)
    + forma(`M${x - 90} ${y - 48}H${x - 40}V${y + 48}H${x - 90}ZM${x + 80} ${y - 48}H${x + 130}V${y + 48}H${x + 80}Z`, '#c487d4')).join(''),
  tapete: forma('M96 220H416L500 300H12Z', '#8a3b78') + forma('M12 300H500V312H12Z', '#641553'),
  medalla: trazo('M150 20L256 250L362 20', '#8a3b78', 44) + '<circle cx="256" cy="340" r="120" fill="#efcdf5"/><circle cx="256" cy="340" r="84" fill="none" stroke="#8a3b78" stroke-width="14"/>',
};

// ---- Los otros cinco atributos: un estandarte en el muro ----

// Los mismos signos de la app, en un cuadro de 24.
const SIGNOS = {
  negocio: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  mente: 'M12 6c-2-1.5-5-2-8-1.5V18c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6 0-8 1.5zM12 6v13.5',
  creacion: 'M4 20l1-4L16 5l3 3L8 19zM13.5 7.5l3 3',
  vinculos: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6M18 14.5c2 .8 3.5 2.8 3.5 5.5',
  calma: 'M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z',
};
// Un botón de luz más por cada etapa.
const estandarte = (signo, etapa) => lienzo(512, 720, [
  forma('M60 40H452V560L256 700L60 560Z', '#641553'),
  forma('M256 40H452V560L256 700Z', '#3b0c31'),
  trazo('M24 40H488', '#d9bdb8', 36),
  `<path d="${signo}" transform="translate(100 120) scale(13)" fill="none" stroke="#efcdf5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  ...Array.from({ length: etapa }, (_, i) => `<circle cx="${256 + (i - (etapa - 1) / 2) * 68}" cy="${n(530 - Math.abs(i - (etapa - 1) / 2) * 12)}" r="22" fill="#efcdf5"/>`),
].join(''));

mkdirSync(SALIDA, { recursive: true });
const escribir = (nombre, contenido) => writeFileSync(new URL(`${nombre}.svg`, SALIDA), contenido);
for (let etapa = 1; etapa <= 5; etapa++) {
  for (const expresion of EXPRESIONES) escribir(`cuerpo-e${etapa}-${expresion}`, cuerpo(etapa, expresion));
}
for (const [nombre, dibujo] of Object.entries(OBJETOS)) escribir(nombre, lienzo(512, 512, dibujo));
for (const [atributo, signo] of Object.entries(SIGNOS)) {
  for (let etapa = 1; etapa <= 5; etapa++) escribir(`${atributo}-e${etapa}`, estandarte(signo, etapa));
}
console.log(`Imágenes provisionales en ${fileURLToPath(SALIDA)}`);
