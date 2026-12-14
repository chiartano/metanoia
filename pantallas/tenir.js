// Cambia el color de la ropa. Las imágenes del cuerpo traen la camiseta en un verde plano
// (`ropa.clave` en datos/personaje.json) y aquí ese verde pasa a ser el color elegido,
// con sus mismas sombras.

const aRgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
// Cuánto manda el verde sobre los otros dos canales, de 0 a 1. No depende de la sombra.
const verdor = (r, g, b) => (g === 0 ? 0 : Math.max(0, g - Math.max(r, b)) / g);

const DESDE = 0.4; // Parte del verdor de la clave desde la que un punto empieza a ser ropa.

// `pixeles`: los canales r, g, b, a de cada punto, seguidos. Los cambia en el mismo sitio.
export function tenir(pixeles, clave, color) {
  const [kr, kg, kb] = aRgb(clave);
  const [cr, cg, cb] = aRgb(color);
  const pleno = verdor(kr, kg, kb);
  for (let i = 0; i < pixeles.length; i += 4) {
    if (pixeles[i + 3] === 0) continue;
    const parte = verdor(pixeles[i], pixeles[i + 1], pixeles[i + 2]) / pleno;
    if (parte <= DESDE) continue;
    // En el borde entre la camiseta y la piel solo cambia la parte que es camiseta.
    const luz = Math.min(1, (parte - DESDE) / (0.95 - DESDE)) * (pixeles[i + 1] / kg);
    pixeles[i] += luz * (cr - kr);
    pixeles[i + 1] += luz * (cg - kg);
    pixeles[i + 2] += luz * (cb - kb);
  }
}
