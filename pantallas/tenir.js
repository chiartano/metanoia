// Cambia el color de la camiseta. Cada pose trae su dibujo original y, aparte, una máscara
// (`pose_x_ropa.png`) que dice qué es camiseta. Aquí esa parte pasa al color elegido, con sus
// mismas sombras: lo más claro y lo más oscuro de la camiseta siguen siéndolo.

const aRgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
const luz = (p, i) => Math.round(0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]);

// `pixeles` y `mascara`: los canales r, g, b, a de cada punto, seguidos y del mismo tamaño.
// De la máscara se usa el rojo: 0 no es camiseta, 255 lo es del todo. Cambia `pixeles` en su sitio.
export function tenir(pixeles, mascara, color) {
  const [cr, cg, cb] = aRgb(color);
  const conteo = new Uint32Array(256);
  let total = 0;
  for (let i = 0; i < pixeles.length; i += 4) {
    if (mascara[i] > 128 && pixeles[i + 3] > 0) { conteo[luz(pixeles, i)]++; total++; }
  }
  if (!total) return;
  let mediana = 1;
  for (let k = 0, suma = 0; k < 256; k++) { suma += conteo[k]; if (suma >= total / 2) { mediana = Math.max(1, k); break; } }
  for (let i = 0; i < pixeles.length; i += 4) {
    const parte = mascara[i] / 255;
    if (!parte || !pixeles[i + 3]) continue;
    const s = Math.min(1.35, Math.max(0.15, 1 + (luz(pixeles, i) / mediana - 1) * 0.6));
    pixeles[i] += (cr * s - pixeles[i]) * parte;
    pixeles[i + 1] += (cg * s - pixeles[i + 1]) * parte;
    pixeles[i + 2] += (cb * s - pixeles[i + 2]) * parte;
  }
}
