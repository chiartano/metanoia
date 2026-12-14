// Escribe en sw.js la lista de archivos de la app y una versión calculada de su
// contenido. Se ejecuta antes de publicar; así el teléfono siempre detecta el cambio.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const RAIZ = new URL('../', import.meta.url);
const SUELTOS = ['index.html', 'estilos.css', 'app.js', 'manifest.json'];
const CARPETAS = ['datos', 'fuentes', 'ia', 'iconos', 'imagenes', 'pantallas', 'reglas'];

function archivosDeLaApp() {
  const encontrados = CARPETAS.flatMap((carpeta) => {
    try {
      return readdirSync(new URL(`${carpeta}/`, RAIZ), { recursive: true })
        .filter((nombre) => /\.(js|json|css|png|webp|svg|woff2)$/.test(nombre))
        .map((nombre) => `${carpeta}/${nombre.replaceAll('\\', '/')}`);
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw error;
    }
  });
  return [...SUELTOS, ...encontrados.sort()];
}

export function sellar(swActual) {
  const archivos = archivosDeLaApp();
  const plantilla = swActual
    .replace(/\r\n/g, '\n')
    .replace(/^const VERSION = .*;$/m, "const VERSION = '';")
    .replace(/^const ARCHIVOS = \[[^\]]*\];$/m, 'const ARCHIVOS = [];');

  const huella = createHash('sha256').update(plantilla);
  for (const ruta of archivos) {
    // Sin \r, para que la versión sea la misma en Windows y en git.
    huella.update(ruta).update(readFileSync(new URL(ruta, RAIZ), 'latin1').replace(/\r\n/g, '\n'));
  }
  const version = huella.digest('hex').slice(0, 10);
  const lista = ['./', ...archivos].map((ruta) => `  '${ruta}',\n`).join('');

  return plantilla
    .replace("const VERSION = '';", `const VERSION = '${version}';`)
    .replace('const ARCHIVOS = [];', `const ARCHIVOS = [\n${lista}];`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ruta = new URL('sw.js', RAIZ);
  const sellado = sellar(readFileSync(ruta, 'utf8'));
  writeFileSync(ruta, sellado);
  console.log(`sw.js sellado: ${sellado.match(/VERSION = '(\w+)'/)[1]}`);
}
