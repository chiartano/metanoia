// El personaje animado: parpadea, mueve un poco las orejas y la cola, y cambia de pose.
// Se dibuja por piezas en un lienzo, en las unidades del dibujo original (864 × 1152).
// Los movimientos grandes (saludar, respirar hondo) son poses dibujadas por Andrés, enteras:
// el cuerpo no se estira, no salta ni dobla los brazos.
// Qué piezas hay y dónde va cada una está en datos/personaje.json; aquí, cómo se mueven.

// ---- Ánimos ----
// Ángulos en grados. Orejas: positivo, caídas hacia afuera. Cola: positivo, hacia arriba.
const ANIMOS = {
  neutral: { orejaI: 0, orejaD: 0, orejaAlto: 1, parpado: 0, feliz: 0, ojo: 1, cejaY: 0, cejaA: 0,
    cabezaY: 0, cabezaA: 0, bocaAncho: 1, bocaCurva: 1, boca: 0, cola: -12, rizo: 78, amplitud: 9, ritmo: 1.9, pausas: 0, aire: 1, respiro: 1.4,
    hombros: 0, vaiven: 1.2, saludoAlto: 92, saludoRitmo: 2.1, saludoAmplio: 24 },
  contento: { orejaI: -5, orejaD: -5, orejaAlto: 1.05, parpado: 1, feliz: 1, cejaY: -6, cejaA: 3,
    cabezaY: -3, boca: 1, cola: 8, rizo: 82, amplitud: 25, ritmo: 11, aire: 1.2, respiro: 2.2,
    hombros: 7, vaiven: 3, saludoAlto: 84, saludoRitmo: 2.8, saludoAmplio: 28 },
  concentrado: { orejaI: -9, orejaD: -9, orejaAlto: 0.96, parpado: 0.13, cejaY: 6, cejaA: -7,
    cabezaY: 4, bocaAncho: 0.6, bocaCurva: 0.6, cola: -22, rizo: 50, amplitud: 1.5, ritmo: 1.2, aire: 0.8, respiro: 1.2 },
  cansado: { orejaI: 34, orejaD: 34, orejaAlto: 0.94, parpado: 0.5, cejaY: 4, cejaA: 16,
    cabezaY: 11, cabezaA: -2.5, bocaAncho: 0.7, bocaCurva: 0.2, cola: -48, rizo: 12, amplitud: 2.5, ritmo: 0.8, aire: 2, respiro: 0.9,
    hombros: -3, vaiven: 0.8, saludoAlto: 74, saludoRitmo: 1.4, saludoAmplio: 15 },
  pidiendo: { orejaI: -4, orejaD: 28, ojo: 1.08, cejaY: -8, cejaA: 10,
    cabezaY: 1, cabezaA: 6, bocaAncho: 0.75, bocaCurva: 0.9, cola: 0, rizo: 78, amplitud: 22, ritmo: 9, pausas: 1 },
};
const CON_REBOTE = ['orejaI', 'orejaD', 'orejaAlto', 'cabezaY', 'cabezaA', 'cola', 'rizo'];
const metaDe = (animo) => ({ ...ANIMOS.neutral, ...(ANIMOS[animo] ?? {}) });

const rad = (g) => (g * Math.PI) / 180;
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

// Medidas del dibujo original.
const PIES = [432, 1046];
const HOMBRO = [284, 567];
const CODO = [247, 709]; // Donde empieza a doblarse el brazo izquierdo; el derecho es su espejo.
const MANO = [210, 795];
const BRAZO_D_ADENTRO = 17;
const EJE = [-0.395, 0.919];
const FRANJAS_CODO = 16;
const LARGO_CODO = 72;
const OJOS = [{ pieza: 'ojo_i', x: 361.5 }, { pieza: 'ojo_d', x: 502.5 }];
const OJO_Y = 333; // El zorro nuevo (19 dic) se recortó para que sus ojos queden aquí.
const BASE_OREJA = [331, 232]; // Centro de la base de la izquierda; la derecha es su espejo.
const SALIDA_OREJA = [-0.375, -0.927]; // Hacia dónde crece.
const LARGO_OREJA = 115;
const AIRE = 44; // Espacio alrededor de la oreja para que la punta no se corte al girar.
const DURA_SALUDO = 2.5;
const RAIZ_COLA = [560, 860]; // Donde nace la cola, tapado por el cuerpo.
const RESPIRO = 6; // Segundos de una respiración honda: la mitad inhala, la mitad exhala.
// Las poses enteras. `cabeza`: cómo se mueve lo que lleva en la cabeza (matriz del lienzo).
// `brazo_i`: dónde queda lo de la muñeca izquierda; null, no se ve. `brazo_d` y `mano`: quedan como en la base.
const POSES = {
  saludo: { cabeza: [0.9899, 0.0621, -0.0621, 0.9899, 36.36, -18.78], brazo_i: { desde: [235, 745], hasta: [175, 390], giro: 134.4 }, brazo_d: true, mano: true },
  inhala: { cabeza: [0.9969, -0.0184, 0.0184, 0.9969, -6.46, 8.86], brazo_i: null, brazo_d: false, mano: false },
  exhala: { cabeza: [0.9998, -0.0146, 0.0146, 0.9998, -10.05, 6.91], brazo_i: null, brazo_d: false, mano: false },
};
// El orden en que se ponen las cosas sobre el cuerpo.
const SOBRE_EL_CUERPO = ['torso', 'capa', 'cuello', 'pecho'];

// `img`: { pieza: { imagen, x, y } }. `lleva`: lo que tiene puesto, por capa:
// { atras, brazo_i, brazo_d, mano, pies, torso, capa, cuello, pecho, cabeza, mechon, cara, sombrero, gafas }.
export function nuevoPersonaje(img, lleva = {}, animo = 'neutral') {
  let capas = lleva;
  let actual = animo;
  let prestado = null; // Un ánimo que dura un momento: { animo, hasta }.
  const pose = metaDe(animo);
  const empuje = Object.fromEntries(CON_REBOTE.map((c) => [c, 0]));
  let t = 0;
  let fase = 0;
  let parpadeo = 2;
  let doble = false;
  let sacudida = { oreja: 'orejaD', desde: -9 };
  let siguienteSacudida = 4;
  let saludo = -9;
  let respirando = false;
  const orejas = {};
  let ctx;

  const objetivo = () => metaDe(prestado?.animo ?? actual);
  const de = (capa) => capas[capa] ?? [];

  function avanzar(dt) {
    t += dt;
    if (prestado && t > prestado.hasta) prestado = null;
    const meta = objetivo();
    for (const [clave, valor] of Object.entries(meta)) {
      if (CON_REBOTE.includes(clave)) {
        empuje[clave] += ((valor - pose[clave]) * 150 - empuje[clave] * 15) * dt;
        pose[clave] += empuje[clave] * dt;
      } else {
        pose[clave] += (valor - pose[clave]) * (1 - Math.exp(-dt * 12));
      }
    }
    fase += pose.ritmo * dt;
    if (t > parpadeo + 0.2) {
      doble = !doble && Math.random() < 0.25;
      parpadeo = t + (doble ? 0.12 : 3.5 + Math.random() * 2.5);
    }
    if (t > siguienteSacudida) {
      if (meta.amplitud > 5) sacudida = { oreja: Math.random() < 0.5 ? 'orejaI' : 'orejaD', desde: t };
      siguienteSacudida = t + 5 + Math.random() * 4;
    }
  }

  // Sin movimiento, cada ánimo se ve como una pose fija.
  function posar() {
    prestado = null;
    Object.assign(pose, objetivo());
    CON_REBOTE.forEach((c) => { empuje[c] = 0; });
    sacudida = { oreja: 'orejaD', desde: -9 };
    saludo = -9;
    parpadeo = t + 2;
  }

  // ---- Piezas ----
  const poner = (nombre) => {
    const pieza = img[nombre];
    if (pieza) ctx.drawImage(pieza.imagen, pieza.x, pieza.y);
  };
  const aparte = (dibujar) => { ctx.save(); dibujar(); ctx.restore(); };
  const girar = (x, y, grados, ex = 1, ey = 1) => {
    ctx.translate(x, y); ctx.rotate(rad(grados)); ctx.scale(ex, ey); ctx.translate(-x, -y);
  };

  function curva(lista, empezar = true) {
    if (empezar) ctx.moveTo(...lista[0]); else ctx.lineTo(...lista[0]);
    for (let i = 1; i < lista.length - 1; i++) {
      const [x, y] = lista[i];
      const [a, b] = lista[i + 1];
      ctx.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2);
    }
    ctx.lineTo(...lista.at(-1));
  }

  // La cola dibujada se mece apenas desde su raíz.
  function cola() {
    if (!img.cola) return;
    const ciclo = t % 2.4;
    const turno = pose.pausas > 0.5 ? (ciclo < 1.4 ? Math.sin((Math.PI * ciclo) / 1.4) : 0) : 1;
    const grados = -(pose.cola + 12) * 0.15 - pose.amplitud * 0.2 * turno * Math.sin(fase);
    aparte(() => { girar(...RAIZ_COLA, grados); poner('cola'); });
  }

  function ojo({ pieza, x }, parpado, feliz) {
    const RX = 36;
    const RY = 36;
    const borde = (u) => {
      const abierto = OJO_Y - (RY + 1) * Math.sqrt(Math.max(0, 1 - u * u));
      const bajando = OJO_Y + 6 + 13 * (1 - u * u);
      const sonriendo = OJO_Y + 12 - 25 * (1 - u * u);
      return abierto + (bajando + (sonriendo - bajando) * feliz - abierto) * parpado;
    };
    const us = Array.from({ length: 21 }, (_, i) => -1 + i / 10);
    const linea = us.map((u) => [x + u * RX, borde(u)]);
    aparte(() => {
      ctx.translate(x, OJO_Y); ctx.scale(pose.ojo, pose.ojo); ctx.translate(-x, -OJO_Y);
      if (parpado < 0.04) { poner(pieza); return; }
      if (parpado < 0.93) {
        aparte(() => {
          const piso = OJO_Y + RY + 4 - parpado ** 3 * 22;
          ctx.beginPath();
          ctx.moveTo(x - RX - 4, linea[0][1]);
          linea.forEach((p) => ctx.lineTo(...p));
          ctx.lineTo(x + RX + 4, linea.at(-1)[1]);
          ctx.lineTo(x + RX + 4, piso);
          ctx.lineTo(x - RX - 4, piso);
          ctx.clip();
          poner(pieza);
        });
        // El párpado, apenas más oscuro que la cara.
        ctx.beginPath();
        linea.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
        us.toReversed().forEach((u) => ctx.lineTo(x + u * RX, OJO_Y - RY * Math.sqrt(Math.max(0, 1 - u * u))));
        ctx.fillStyle = 'rgb(190 140 100 / 0.3)';
        ctx.fill();
      }
      ctx.beginPath();
      curva(linea);
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#4a2d25';
      ctx.stroke();
    });
  }

  function boca() {
    const cx = 433;
    const y = 411;
    const w = 42 * pose.bocaAncho;
    const c = 11 * pose.bocaCurva;
    ctx.lineWidth = 2.9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#6f4c3b';
    if (pose.boca > 0.05) {
      aparte(() => {
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.62, y + 3);
        ctx.quadraticCurveTo(cx - w * 0.3, y + 5, cx, y);
        ctx.quadraticCurveTo(cx + w * 0.3, y + 5, cx + w * 0.62, y + 3);
        ctx.bezierCurveTo(cx + w * 0.5, y + 3 + 30 * pose.boca, cx - w * 0.5, y + 3 + 30 * pose.boca, cx - w * 0.62, y + 3);
        ctx.fillStyle = '#6b2f36';
        ctx.fill();
        ctx.stroke();
        ctx.clip();
        ctx.beginPath();
        ctx.ellipse(cx, y + 27 * pose.boca, 17, 11, 0, 0, 7);
        ctx.fillStyle = '#d98487';
        ctx.fill();
      });
    }
    ctx.beginPath();
    ctx.moveTo(cx, 396);
    ctx.lineTo(cx, y);
    ctx.moveTo(cx - w, y - c * 0.5);
    ctx.bezierCurveTo(cx - w * 0.75, y + c * 0.75, cx - w * 0.3, y + c * 0.6, cx, y);
    ctx.bezierCurveTo(cx + w * 0.3, y + c * 0.6, cx + w * 0.75, y + c * 0.75, cx + w, y - c * 0.5);
    ctx.stroke();
  }

  // ---- Brazos ----
  // El hombro gira entero y el codo se reparte en franjas finas, para que no se quiebre.
  // El brazo derecho es el espejo del izquierdo, pero en el dibujo está un poco más adentro.
  const real = (lado, x) => (lado === 1 ? x : 864 - x - BRAZO_D_ADENTRO);
  function doblarBrazo(lado, hombro, codo, cadaFranja) {
    girar(real(lado, HOMBRO[0]), HOMBRO[1], hombro * lado);
    for (let i = 0; i < FRANJAS_CODO; i++) {
      const d = ((i + 0.5) * LARGO_CODO) / FRANJAS_CODO;
      girar(real(lado, CODO[0]) + EJE[0] * lado * d, CODO[1] + EJE[1] * d, (codo * lado) / FRANJAS_CODO);
      cadaFranja?.(i);
    }
  }
  function brazo(nombre, lado, hombro, codo, encima) {
    const todo = () => [nombre, ...encima].forEach(poner);
    const ex = EJE[0] * lado;
    const ey = EJE[1];
    const franja = (desde, hasta) => {
      const px = real(lado, CODO[0]);
      const py = CODO[1];
      const esquina = (d, l) => [px + ex * d - ey * l, py + ey * d + ex * l];
      aparte(() => {
        ctx.beginPath();
        [[desde, -300], [desde, 300], [hasta, 300], [hasta, -300]].forEach(([d, l]) => ctx.lineTo(...esquina(d, l)));
        ctx.clip();
        todo();
      });
    };
    aparte(() => {
      if (Math.abs(codo) < 0.5) { girar(real(lado, HOMBRO[0]), HOMBRO[1], hombro * lado); todo(); return; }
      girar(real(lado, HOMBRO[0]), HOMBRO[1], hombro * lado);
      franja(-300, 2);
      const paso = LARGO_CODO / FRANJAS_CODO;
      for (let i = 0; i < FRANJAS_CODO; i++) {
        const d = (i + 0.5) * paso;
        girar(real(lado, CODO[0]) + ex * d, CODO[1] + ey * d, (codo * lado) / FRANJAS_CODO);
        franja(i * paso - 2.5, i === FRANJAS_CODO - 1 ? 400 : (i + 1) * paso + 2.5);
      }
    });
  }

  // Lo que lleva en la mano cuelga derecho aunque el brazo se mueva.
  function enMano({ imagen, agarre, luz }, lado, hombro, codo) {
    const pieza = img[imagen];
    if (!pieza) return;
    const antes = ctx.getTransform();
    ctx.save();
    doblarBrazo(lado, hombro, codo);
    const { x, y } = antes.inverse().multiply(ctx.getTransform()).transformPoint({ x: real(lado, MANO[0]), y: MANO[1] });
    ctx.restore();
    aparte(() => {
      ctx.translate(x, y);
      ctx.rotate(rad(hombro * lado * 0.15));
      ctx.drawImage(pieza.imagen, -agarre[0], -agarre[1]);
      if (luz) resplandor(ctx, luz[0] - agarre[0], luz[1] - agarre[1], luz[2]);
    });
  }

  const sacudir = (oreja) => {
    const s = t - sacudida.desde;
    return sacudida.oreja === oreja && s < 0.9 ? 8 * Math.sin(s * 34) * Math.exp(-5 * s) : 0;
  };

  // ---- Orejas ----
  // Se doblan como una hoja: la base no se mueve y la punta gira del todo.
  // Se calcula punto por punto y solo cuando cambia.
  function prepararOreja(nombre) {
    const { imagen } = img[nombre];
    const ancho = anchoDe(imagen) + 2 * AIRE;
    const alto = altoDe(imagen) + 2 * AIRE;
    const hoja = Object.assign(document.createElement('canvas'), { width: ancho, height: alto });
    const pincel = hoja.getContext('2d', { willReadFrequently: true });
    pincel.drawImage(imagen, AIRE, AIRE);
    const { data } = pincel.getImageData(0, 0, ancho, alto);
    return { hoja, pincel, ancho, alto, origen: data, salida: pincel.createImageData(ancho, alto), clave: '' };
  }
  function doblar(o, { x, y }, lado, grados, estira) {
    const { ancho, alto, origen, salida: { data } } = o;
    const bx = (lado === 1 ? BASE_OREJA[0] : 864 - BASE_OREJA[0]) - x + AIRE;
    const by = BASE_OREJA[1] - y + AIRE;
    const nx = SALIDA_OREJA[0] * lado;
    const ny = SALIDA_OREJA[1];
    const giro = rad(grados) * lado; // Deshace el giro para saber de dónde viene cada punto.
    // Los giros posibles se calculan antes: en el ciclo solo se consultan.
    const PASOS_GIRO = 128;
    const cosenos = new Float32Array(PASOS_GIRO + 1);
    const senos = new Float32Array(PASOS_GIRO + 1);
    for (let n = 0; n <= PASOS_GIRO; n++) {
      const a = giro * Math.sin((n / PASOS_GIRO) * Math.PI * 0.5);
      cosenos[n] = Math.cos(a);
      senos[n] = Math.sin(a);
    }
    const aPaso = PASOS_GIRO / LARGO_OREJA;
    const encoge = 1 / estira - 1;
    for (let py = 0, i = 0; py < alto; py++) {
      for (let px = 0; px < ancho; px++, i += 4) {
        const dx = px - bx;
        const dy = py - by;
        let sx = dx;
        let sy = dy;
        for (let n = 0; n < 3; n++) {
          const lejos = (sx * nx + sy * ny) * aPaso;
          const k = lejos <= 0 ? 0 : lejos >= PASOS_GIRO ? PASOS_GIRO : (lejos + 0.5) | 0;
          sx = dx * cosenos[k] - dy * senos[k];
          sy = dx * senos[k] + dy * cosenos[k];
          const crece = sx * nx + sy * ny;
          if (crece > 0) { sx += nx * crece * encoge; sy += ny * crece * encoge; }
        }
        sx += bx;
        sy += by;
        const x0 = Math.floor(sx);
        const y0 = Math.floor(sy);
        if (x0 < 0 || y0 < 0 || x0 >= ancho - 1 || y0 >= alto - 1) { data[i + 3] = 0; continue; }
        const fx = sx - x0;
        const fy = sy - y0;
        const j = (y0 * ancho + x0) * 4;
        if (!origen[j + 3] && !origen[j + 7] && !origen[j + ancho * 4 + 3] && !origen[j + ancho * 4 + 7]) { data[i + 3] = 0; continue; }
        let r = 0; let g = 0; let b = 0; let suma = 0;
        for (let k = 0; k < 4; k++) {
          const q = j + (k & 1) * 4 + (k >> 1) * ancho * 4;
          const peso = (k & 1 ? fx : 1 - fx) * (k >> 1 ? fy : 1 - fy) * origen[q + 3];
          r += origen[q] * peso; g += origen[q + 1] * peso; b += origen[q + 2] * peso; suma += peso;
        }
        data[i] = r / (suma || 1); data[i + 1] = g / (suma || 1); data[i + 2] = b / (suma || 1); data[i + 3] = suma;
      }
    }
    o.pincel.putImageData(o.salida, 0, 0);
  }
  function oreja(nombre, lado, grados) {
    if (!img[nombre]) return;
    const o = (orejas[nombre] ??= prepararOreja(nombre));
    const estira = pose.orejaAlto;
    const clave = `${Math.round(grados * 4)} ${Math.round(estira * 200)}`;
    if (clave !== o.clave) { doblar(o, img[nombre], lado, grados, estira); o.clave = clave; }
    ctx.drawImage(o.hoja, img[nombre].x - AIRE, img[nombre].y - AIRE);
  }

  // ---- Poses enteras ----
  function poseActual() {
    if (t - saludo >= 0 && t - saludo < DURA_SALUDO) return 'saludo';
    if (respirando) return t % RESPIRO < RESPIRO / 2 ? 'inhala' : 'exhala';
    return null;
  }
  function dibujarPose(nombre) {
    const meta = POSES[nombre];
    de('atras').forEach(poner);
    if (meta.mano) de('mano').forEach((m) => enMano(m, -1, 0, 0));
    (de('pies').length > 0 ? de('pies') : ['pies']).forEach(poner);
    poner(`pose_${nombre}`);
    if (meta.brazo_i) {
      const { desde, hasta, giro } = meta.brazo_i;
      aparte(() => { ctx.translate(...hasta); ctx.rotate(rad(giro)); ctx.translate(-desde[0], -desde[1]); de('brazo_i').forEach(poner); });
    }
    if (meta.brazo_d) de('brazo_d').forEach(poner);
    SOBRE_EL_CUERPO.flatMap(de).forEach(poner);
    ctx.transform(...meta.cabeza);
    ['cabeza', 'mechon', 'cara', 'sombrero', 'gafas'].flatMap(de).forEach(poner);
  }

  // ---- Todo junto ----
  function dibujar(pincel) {
    ctx = pincel;
    ctx.save();
    aparte(() => {
      ctx.translate(...PIES);
      ctx.beginPath();
      ctx.ellipse(0, 0, 152, 20, 0, 0, 7);
      ctx.fillStyle = 'rgb(31 20 30 / 0.35)';
      ctx.fill();
    });
    const enPose = poseActual();
    if (enPose && img[`pose_${enPose}`]) { dibujarPose(enPose); ctx.restore(); return; }

    // Respira solo con la cabeza, apenas: el cuerpo queda quieto.
    const respira = Math.sin(t * pose.respiro * 1.5) * pose.aire;
    cola();
    de('atras').forEach(poner);
    brazo('brazo_i', 1, 0, 0, de('brazo_i'));
    de('mano').forEach((m) => enMano(m, -1, 0, 0));
    brazo('brazo_d', -1, 0, 0, de('brazo_d'));
    (de('pies').length > 0 ? de('pies') : ['pies']).forEach(poner);
    poner('cuerpo');
    SOBRE_EL_CUERPO.flatMap(de).forEach(poner);
    ctx.translate(0, pose.cabezaY * 0.5 - respira * 1.2);
    girar(432, 448, pose.cabezaA * 0.6);
    poner('cabeza');
    ['cabeza', 'mechon'].flatMap(de).forEach(poner);
    boca();
    const p = Math.max(0, 1 - Math.abs(t - parpadeo - 0.09) / 0.09);
    const parpado = Math.max(pose.parpado, p);
    for (const o of OJOS) ojo(o, parpado, pose.feliz);
    aparte(() => { ctx.translate(0, pose.cejaY); girar(372, 260, -pose.cejaA); poner('ceja_i'); });
    aparte(() => { ctx.translate(0, pose.cejaY); girar(512, 270, pose.cejaA); poner('ceja_d'); });
    de('cara').forEach(poner);
    oreja('oreja_i', 1, pose.orejaI * 0.6 + sacudir('orejaI'));
    oreja('oreja_d', -1, pose.orejaD * 0.6 + sacudir('orejaD'));
    ['sombrero', 'gafas'].flatMap(de).forEach(poner);
    ctx.restore();
  }

  return {
    avanzar,
    dibujar,
    posar,
    get animo() { return actual; },
    set animo(nuevo) { actual = nuevo; prestado = null; },
    vestir(nuevas) { capas = nuevas; },
    saludar(retraso = 0) { saludo = t + retraso; },
    // Celebrar es saludar contento: ya no salta.
    saltar() { saludo = t + 0.1; prestado = { animo: 'contento', hasta: t + 2.6 }; },
    agacharse() { prestado = { animo: 'concentrado', hasta: t + 1.4 }; },
    respirar(si = true) { respirando = si; },
    tocar(lado) { sacudida = { oreja: lado < 0 ? 'orejaI' : 'orejaD', desde: t }; parpadeo = Math.min(parpadeo, t + 0.05); },
  };
}
