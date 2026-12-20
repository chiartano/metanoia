// El personaje: las poses dibujadas por Andrés, enteras. No se estira, no salta ni dobla los brazos:
// cambia de una pose a otra. Parpadea, saluda en dos cuadros, celebra y hace sus gestos.
// Lo que lleva puesto se dibuja encima, llevado a cada pose (datos sacados de sus dibujos).
// Las medidas de los accesorios están en las unidades del muñeco anterior (864 × 1152):
// `cabeza`, `cuerpo` y `pies` las pasan a cada pose.

export const anchoDe = (imagen) => imagen.naturalWidth || imagen.width;
export const altoDe = (imagen) => imagen.naturalHeight || imagen.height;

// La luz cálida de una vela, una lámpara o un farol.
export function resplandor(pincel, x, y, radio) {
  const luz = pincel.createRadialGradient(x, y, 0, x, y, radio);
  luz.addColorStop(0, 'rgb(255 214 150 / 0.4)');
  luz.addColorStop(1, 'rgb(255 190 130 / 0)');
  pincel.save();
  pincel.globalCompositeOperation = 'lighter';
  pincel.fillStyle = luz;
  pincel.fillRect(x - radio, y - radio, radio * 2, radio * 2);
  pincel.restore();
}

const PIES = [432, 1046];
// Cada ánimo tiene su pose.
const POSE_DEL_ANIMO = { neutral: 'base', contento: 'contento', concentrado: 'concentrado', cansado: 'cansado', pidiendo: 'pidiendo' };
// Matrices del lienzo (a, b, c, d, e, f). `muneca_*`: dónde queda lo de cada muñeca; null, no se ve.
// `mano`: cuánto se corre la mano que agarra; null, no agarra. `pies`: cuánto se corre cada pie.
const CUERPO = [0.9373, 0, 0, 0.9373, 34.1522, 66.1607];
// Cada tenis sobre su pie: un poco más grande que el pie y con la suela en el piso.
const PIES_T = [[1.06, 0, 0, 1.06, 352.5 - 1.06 * 351, 1066 - 1.06 * 1059], [1.06, 0, 0, 1.06, 517.5 - 1.06 * 512.5, 1066 - 1.06 * 1059]];
const MANO = [625, 810]; // La mano derecha de la base, donde va lo que agarra.
const MANO_VIEJA = [637, 795];
const DEDOS = 42; // Del centro de la mano a la punta de los dedos: de ahí para abajo, lo que agarra va delante.
export const POSES = {
  base: { cabeza: [1.0424, 0.0, -0.0, 1.0424, -16.0201, 2.1292], muneca_i: [0.935, 0.0654, -0.0654, 0.935, 79.8528, 54.0564], muneca_d: [0.9373, 0.0, -0.0, 0.9373, 45.4419, 67.657], mano: [0, 0], pies: [[0.0, 0.0], [0.0, 0.0]] },
  cerrados: { cabeza: [1.0424, 0.0, -0.0, 1.0424, -15.1201, 2.1292], muneca_i: [0.935, 0.0654, -0.0654, 0.935, 79.8528, 54.0564], muneca_d: [0.9373, 0.0, -0.0, 0.9373, 45.4419, 67.657], mano: [0, 0], pies: [[0.4, 0.0], [2.2, 0.1]] },
  contento: { cabeza: [1.0424, 0.0, -0.0, 1.0424, -12.4201, -9.5708], muneca_i: [0.935, 0.0654, -0.0654, 0.935, 79.8528, 54.0564], muneca_d: [0.9373, 0.0, -0.0, 0.9373, 45.4419, 67.657], mano: [0, 0], pies: [[4.5, -0.0], [7.2, 0.1]] },
  concentrado: { cabeza: [1.0424, 0.0, -0.0, 1.0424, -18.3201, 1.2292], muneca_i: [0.935, 0.0654, -0.0654, 0.935, 79.8528, 54.0564], muneca_d: [0.9373, 0.0, -0.0, 0.9373, 45.4419, 67.657], mano: [0, 0], pies: [[-2.9, -0.1], [1.3, 0.2]] },
  cansado: { cabeza: [1.0424, 0.0, -0.0, 1.0424, -23.9201, 34.7292], muneca_i: [0.9054, -0.2426, 0.2426, 0.9054, -97.3379, 198.1841], muneca_d: [0.9054, 0.2426, -0.2426, 0.9054, 195.5051, -7.2882], mano: [-50, 50], pies: [[-13.7, -3.1], [19.0, -2.7]] },
  pidiendo: { cabeza: [1.0424, 0.0, -0.0, 1.0424, -13.2201, 1.2292], muneca_i: [0.6272, 0.6965, -0.6965, 0.6272, 621.4693, 30.3958], muneca_d: [0.6149, -0.7074, 0.7074, 0.6149, -283.2354, 636.1264], mano: null, pies: [[-8.4, -4.1], [16.1, -4.1]] },
  saludo1: { cabeza: [1.0395, 0.0782, -0.0782, 1.0395, 19.8417, -30.5942], muneca_i: [-0.6899, 0.6344, -0.6344, -0.6899, 803.4596, 779.8559], muneca_d: [0.9373, 0.0, -0.0, 0.9373, 45.4419, 67.657], mano: [0, 0], pies: [[-11.2, -2.3], [17.0, -1.8]] },
  saludo2: { cabeza: [1.0393, 0.08, -0.08, 1.0393, 28.0068, -30.7242], muneca_i: [-0.7486, 0.5641, -0.5641, -0.7486, 764.8327, 839.9294], muneca_d: [0.9373, 0.0, -0.0, 0.9373, 45.4419, 67.657], mano: [0, 0], pies: [[-6.6, -1.0], [25.7, -0.5]] },
  celebra: { cabeza: [1.0424, 0.0, -0.0, 1.0424, -15.3201, -26.2708], muneca_i: [-0.6392, 0.6855, -0.6855, -0.6392, 804.5841, 700.1822], muneca_d: [-0.5376, -0.7678, 0.7678, -0.5376, 488.3231, 1250.6299], mano: null, pies: [[-14.1, -0.7], [20.8, -0.6]] },
  estira: { cabeza: [1.0196, 0.2167, -0.2167, 1.0196, 82.3018, -94.7393], muneca_i: [-0.7284, 0.5899, -0.5899, -0.7284, 829.3002, 778.9112], muneca_d: [-0.6628, -0.6628, 0.6628, -0.6628, 653.178, 1309.3699], mano: null, pies: [[3.8, -0.4], [36.1, 0.4]] },
  camina_i: { cabeza: [1.0424, 0.0, -0.0, 1.0424, -18.8201, 2.6292], muneca_i: [0.9371, 0.0164, -0.0164, 0.9371, 12.8781, 48.9355], muneca_d: [0.935, 0.0654, -0.0654, 0.935, 95.4857, 29.2766], mano: [0, 0], pies: [[5.0, -1.2], [-13.8, -29.1]] },
  camina_d: { cabeza: [1.0424, 0.0, -0.0, 1.0424, -10.6201, 0.4292], muneca_i: [0.9371, 0.0164, -0.0164, 0.9371, 12.8781, 48.9355], muneca_d: [0.935, 0.0654, -0.0654, 0.935, 95.4857, 29.2766], mano: [0, 0], pies: [[10.4, -29.5], [-8.6, -1.5]] },
  musculo: { cabeza: [1.0424, 0.0, -0.0, 1.0424, -22.4201, 3.5292], muneca_i: [0.935, 0.0654, -0.0654, 0.935, 79.8528, 54.0564], muneca_d: [-0.9054, -0.2426, 0.2426, -0.9054, 1059.4949, 1272.2882], mano: null, pies: [[-14.3, -1.0], [8.4, -0.6]] },
  inhala: { cabeza: [1.0424, 0.0, -0.0, 1.0424, -19.5201, 18.3292], muneca_i: null, muneca_d: null, mano: null, pies: [[1.3, -0.7], [-11.4, -0.5]] },
  exhala: { cabeza: [1.0424, 0.0, -0.0, 1.0424, -19.5201, 17.9292], muneca_i: null, muneca_d: null, mano: null, pies: [[2.3, -0.9], [-9.1, -0.4]] },
};
export const NOMBRES_DE_POSES = Object.keys(POSES);
const SOBRE_EL_CUERPO = ['torso', 'capa', 'cuello', 'pecho'];
const EN_LA_CABEZA = ['cabeza', 'mechon', 'cara', 'sombrero', 'gafas'];
const DURA = { saludo: 2.4, celebra: 2.4, musculo: 2.6, estira: 2.2, tocar: 1.2 };
const CUADRO_SALUDO = 0.3;
const PASO = 0.42; // Un paso al caminar.
const RESPIRO = 6; // Una respiración honda: mitad inhala, mitad exhala.

// `img`: { pieza: { imagen, x, y } }. `lleva`: lo que tiene puesto, por capa:
// { atras, brazo_i, brazo_d, mano, pies, torso, capa, cuello, pecho, cabeza, mechon, cara, sombrero, gafas }.
export function nuevoPersonaje(img, lleva = {}, animo = 'neutral') {
  let capas = lleva;
  let actual = animo;
  let prestado = null; // Un ánimo que dura un momento: { animo, hasta }.
  let t = 0;
  let parpadeo = 2.5;
  let doble = false;
  let momento = null; // Una pose que dura un rato: { cual, desde, hasta }.
  let gesto = null;   // El gesto que ya aprendió: 'estirarse', 'caminar', 'respirar-hondo'…
  let ctx;

  const de = (capa) => capas[capa] ?? [];
  const animoAhora = () => prestado?.animo ?? actual;
  const hay = (pose) => Boolean(img[`pose_${pose}`]);

  function avanzar(dt) {
    t += dt;
    if (prestado && t > prestado.hasta) prestado = null;
    if (momento && t > momento.hasta) momento = null;
    if (t > parpadeo + 0.16) {
      doble = !doble && Math.random() < 0.25;
      parpadeo = t + (doble ? 0.14 : 3.5 + Math.random() * 2.5);
    }
  }

  function poseAhora() {
    if (momento && t >= momento.desde) {
      const s = t - momento.desde;
      if (momento.cual === 'saludo') return Math.floor(s / CUADRO_SALUDO) % 2 ? 'saludo2' : 'saludo1';
      return momento.cual;
    }
    if (gesto === 'respirar-hondo') return t % RESPIRO < RESPIRO / 2 ? 'inhala' : 'exhala';
    if (gesto === 'caminar') {
      // Cuatro pasos cada ocho segundos, mientras espera.
      const c = t % 8;
      if (c > 5 && c < 5 + PASO * 4) return Math.floor((c - 5) / PASO) % 2 ? 'camina_d' : 'camina_i';
    }
    const pose = POSE_DEL_ANIMO[animoAhora()] ?? 'base';
    if (pose === 'base' && t > parpadeo && t < parpadeo + 0.14) return 'cerrados';
    return pose;
  }

  // Sin movimiento, cada ánimo se ve como una pose fija.
  function posar() {
    prestado = null;
    momento = null;
    parpadeo = t + 2;
  }

  // ---- Lo que lleva puesto ----
  const poner = (nombre) => {
    const pieza = img[nombre];
    if (pieza) ctx.drawImage(pieza.imagen, pieza.x, pieza.y);
  };
  const aparte = (dibujar) => { ctx.save(); dibujar(); ctx.restore(); };
  const con = (matriz, nombres) => { if (matriz && nombres.length) aparte(() => { ctx.transform(...matriz); nombres.forEach(poner); }); };

  // Lo que agarra se dibuja dos veces: entero detrás de la mano y, de los dedos para abajo, delante
  // del cuerpo y la cola, para que se vea colgando de la mano.
  function enMano({ imagen, agarre, luz }, corre, delante = false) {
    const pieza = img[imagen];
    if (!pieza) return;
    aparte(() => {
      ctx.translate(MANO[0] + corre[0], MANO[1] + corre[1]);
      ctx.scale(CUERPO[0], CUERPO[0]);
      if (delante) {
        ctx.beginPath();
        ctx.rect(-2000, DEDOS / CUERPO[0], 4000, 4000);
        ctx.clip();
      }
      ctx.drawImage(pieza.imagen, -agarre[0], -agarre[1]);
      if (luz && delante) resplandor(ctx, luz[0] - agarre[0], luz[1] - agarre[1], luz[2]);
    });
  }

  // Los tenis: cada pie por su lado, para que sigan al pie que se levanta.
  function pies(corre) {
    for (const nombre of de('pies')) {
      const pieza = img[nombre];
      if (!pieza) continue;
      const w = anchoDe(pieza.imagen);
      const h = altoDe(pieza.imagen);
      [0, 1].forEach((lado) => aparte(() => {
        ctx.translate(...corre[lado]);
        ctx.transform(...PIES_T[lado]);
        ctx.beginPath();
        ctx.rect(pieza.x + (lado ? w / 2 : -20), pieza.y - 20, w / 2 + 20, h + 40);
        ctx.clip();
        ctx.drawImage(pieza.imagen, pieza.x, pieza.y);
      }));
    }
  }

  // ---- Todo junto ----
  function dibujar(pincel) {
    ctx = pincel;
    ctx.save();
    aparte(() => {
      ctx.translate(...PIES);
      ctx.beginPath();
      ctx.ellipse(0, 0, 150, 20, 0, 0, 7);
      ctx.fillStyle = 'rgb(31 20 30 / 0.3)';
      ctx.fill();
    });
    let pose = poseAhora();
    if (!hay(pose)) pose = hay(POSE_DEL_ANIMO[animoAhora()]) ? POSE_DEL_ANIMO[animoAhora()] : 'base';
    const meta = POSES[pose];
    con(CUERPO, de('atras'));
    if (meta.mano) de('mano').forEach((m) => enMano(m, meta.mano));
    poner(`pose_${pose}`);
    if (meta.mano) de('mano').forEach((m) => enMano(m, meta.mano, true));
    con(meta.muneca_i, de('brazo_i'));
    con(meta.muneca_d, de('brazo_d'));
    pies(meta.pies);
    con(CUERPO, SOBRE_EL_CUERPO.flatMap(de));
    con(meta.cabeza, EN_LA_CABEZA.flatMap(de));
    ctx.restore();
  }

  const durante = (cual, retraso = 0) => { momento = { cual, desde: t + retraso, hasta: t + retraso + DURA[cual] }; };
  return {
    avanzar,
    dibujar,
    posar,
    get animo() { return actual; },
    set animo(nuevo) { actual = nuevo; prestado = null; },
    get pose() { return poseAhora(); },
    vestir(nuevas) { capas = nuevas; },
    saludar(retraso = 0) { durante('saludo', retraso); },
    // Celebrar: los brazos arriba, contento.
    saltar() { durante('celebra', 0.1); prestado = { animo: 'contento', hasta: t + 3 }; },
    agacharse() { prestado = { animo: 'concentrado', hasta: t + 1.4 }; },
    tocar() { if (!momento) durante('saludo'); parpadeo = Math.min(parpadeo, t + 0.05); },
    // Los gestos aprendidos. Estirarse y la flexión son una vez; caminar y respirar siguen.
    gesto(nombre) {
      gesto = nombre;
      if (nombre === 'estirarse') durante('estira', 0.4);
      if (nombre === 'agacharse') durante('musculo', 0.3);
    },
    respirar(si = true) { gesto = si ? 'respirar-hondo' : null; },
  };
}
