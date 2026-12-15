// Su cuarto y las cosas que ha ganado. Empieza con las repisas vacías y se va llenando:
// cada cosa tiene su lugar en datos/personaje.json y ninguna reemplaza a otra.
import { altoDe, anchoDe, resplandor } from './dibujo-personaje.js';

export const CUARTO = { ancho: 350, alto: 540 };
const PISO = 400;
const REPISAS = [[8, 100], [8, 172], [8, 244], [238, 100], [238, 172], [238, 244]];
export const ASENTARSE = 2.2; // Segundos hasta que una cosa recién llegada queda quieta.

// Una cosa en su lugar: `x` es su centro; `y`, el piso donde se apoya o el clavo del que
// cuelga, y `alto`, su alto. `llego` es cuántos segundos hace que apareció: cae y rebota.
export function ponerCosa(pincel, imagen, { accesorio, x, y, alto }, llego = 9) {
  const u = Math.min(1, llego / 0.45);
  const largo = accesorio.parado ? anchoDe(imagen) : altoDe(imagen);
  const k = alto / largo;
  pincel.save();
  pincel.globalAlpha = Math.min(1, u * 2.5);
  if (accesorio.cuelga) {
    if (!accesorio.fijo) {
      pincel.beginPath();
      pincel.arc(x, y + 1, 2, 0, 7);
      pincel.fillStyle = '#d9bdb8';
      pincel.fill();
    }
    pincel.translate(x, y);
    if (!accesorio.fijo && u === 1) pincel.rotate(0.16 * Math.exp(-(llego - 0.45) * 2.5) * Math.sin(llego * 7));
    pincel.scale(k, k);
    pincel.drawImage(imagen, -anchoDe(imagen) / 2, -2);
  } else {
    const cae = (1 - u) ** 2 * 50;
    const rebote = u < 1 ? 1 : 1 - 0.06 * Math.exp(-(llego - 0.45) * 8) * Math.cos((llego - 0.45) * 22);
    const ancho = (accesorio.parado ? altoDe(imagen) : anchoDe(imagen)) * k;
    pincel.beginPath();
    pincel.ellipse(x, y - 1, ancho * 0.52, Math.min(3, ancho * 0.07), 0, 0, 7);
    pincel.fillStyle = 'rgb(31 20 30 / 0.35)';
    pincel.fill();
    pincel.translate(x, y - cae);
    pincel.scale(k * (2 - rebote), k * rebote);
    if (accesorio.parado) { pincel.translate(0, -largo / 2); pincel.rotate(-Math.PI / 2); pincel.translate(0, altoDe(imagen) / 2); }
    pincel.drawImage(imagen, -anchoDe(imagen) / 2, -altoDe(imagen));
  }
  if (accesorio.luz) {
    const [lx, ly, radio] = accesorio.luz;
    const arriba = accesorio.cuelga ? -2 : -altoDe(imagen);
    resplandor(pincel, (lx - 0.5) * anchoDe(imagen), arriba + ly * altoDe(imagen), radio / k);
  }
  pincel.restore();
}

// Las paredes, la ventana, el piso y las repisas. Siempre las mismas.
export function paredes(pincel) {
  let s = 7;
  const azar = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const { ancho, alto } = CUARTO;
  pincel.fillStyle = '#2a1523';
  pincel.fillRect(0, 0, ancho, alto);
  for (let y = 0, fila = 0; y < PISO; y += 34, fila++) {
    for (let x = fila % 2 ? -30 : -4; x < ancho;) {
      const w = 46 + azar() * 34;
      pincel.globalAlpha = 0.3 + azar() * 0.22;
      pincel.fillStyle = azar() < 0.22 ? '#b59392' : '#6d4a63';
      pincel.fillRect(x, y + 0.75, w - 1.5, 32.5);
      x += w;
    }
  }
  pincel.globalAlpha = 1;
  // La ventana: el mismo arco de la puerta.
  const arco = (margen, abajo) => {
    const m = 38 + margen;
    const r = 1.5 * m;
    const a = Math.acos((0.5 * m) / r);
    pincel.beginPath();
    pincel.moveTo(175 - m, abajo);
    pincel.lineTo(175 - m, 138);
    pincel.arc(175 + 0.5 * m, 138, r, Math.PI, Math.PI + a);
    pincel.arc(175 - 0.5 * m, 138, r, -a, 0);
    pincel.lineTo(175 + m, abajo);
    pincel.closePath();
  };
  arco(9, 222); pincel.fillStyle = '#b59392'; pincel.fill();
  arco(3, 222); pincel.fillStyle = '#3b0c31'; pincel.fill();
  arco(0, 222);
  const cielo = pincel.createLinearGradient(0, 75, 0, 222);
  cielo.addColorStop(0, '#b27cc6'); cielo.addColorStop(1, '#f3d9f7');
  pincel.fillStyle = cielo; pincel.fill();
  pincel.strokeStyle = '#3b0c31'; pincel.lineWidth = 3;
  pincel.beginPath(); pincel.moveTo(175, 72); pincel.lineTo(175, 222); pincel.moveTo(137, 150); pincel.lineTo(213, 150); pincel.stroke();
  // Piso de tablas que se abren hacia el frente.
  pincel.fillStyle = '#4d1b41'; pincel.fillRect(0, PISO, ancho, alto - PISO);
  pincel.strokeStyle = '#35102c'; pincel.lineWidth = 1.5;
  for (let i = -8; i <= 8; i++) { pincel.beginPath(); pincel.moveTo(175 + i * 27, PISO); pincel.lineTo(175 + i * 46, alto); pincel.stroke(); }
  for (let i = 0; i < 12; i++) {
    const x = -8 + i;
    const y = PISO + 18 + azar() * 105;
    const k = 27 + ((y - PISO) / (alto - PISO)) * 19;
    pincel.beginPath(); pincel.moveTo(175 + (x + 2) * k, y); pincel.lineTo(175 + (x + 3) * k, y); pincel.stroke();
  }
  pincel.fillStyle = '#641553'; pincel.fillRect(0, PISO - 7, ancho, 8);
  // La luz de la ventana cae donde se para el personaje.
  pincel.beginPath(); pincel.moveTo(140, PISO); pincel.lineTo(210, PISO); pincel.lineTo(262, alto); pincel.lineTo(88, alto); pincel.closePath();
  const luz = pincel.createLinearGradient(0, PISO, 0, alto);
  luz.addColorStop(0, 'rgb(239 205 245 / 0.34)'); luz.addColorStop(1, 'rgb(239 205 245 / 0.1)');
  pincel.fillStyle = luz; pincel.fill();
  const tabla = (x, y, w) => {
    pincel.fillStyle = 'rgb(20 8 16 / 0.35)'; pincel.fillRect(x + 2, y + 6, w - 4, 5);
    pincel.fillStyle = '#8a3a72'; pincel.fillRect(x, y - 1, w, 3);
    pincel.fillStyle = '#641553'; pincel.fillRect(x, y + 2, w, 4);
    pincel.fillStyle = '#d9bdb8'; pincel.fillRect(x + 8, y + 6, 3, 6); pincel.fillRect(x + w - 11, y + 6, 3, 6);
  };
  for (const [x, y] of REPISAS) tabla(x, y, 104);
  pincel.fillStyle = '#d9bdb8'; pincel.fillRect(117, 225, 116, 3);
  pincel.fillStyle = '#a08a86'; pincel.fillRect(117, 228, 116, 5);
}
