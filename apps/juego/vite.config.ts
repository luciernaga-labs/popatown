import { readFileSync } from 'node:fs';
import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig, type Plugin } from 'vite';
import { HAY_OTROS } from './cloudflare.config.ts';
import { cuidarDescarga } from './herramientas/descarga.ts';
import { ponerEnLinea } from './herramientas/en-linea.ts';
import { aligerarMapas } from './herramientas/mapas.ts';
import { pedirCiudad } from './herramientas/pedir-ciudad.ts';
import { sinRepartir } from './herramientas/piso.ts';
import { podarClases } from './herramientas/poda.ts';
import { aligerarThreeAlPublicar } from './herramientas/three.ts';
import { ARCHIVOS, ponerSitio } from './sitio/sitio.ts';

/** Pone la dirección pública en la página y en los archivos que leen los buscadores. */
const sitio: Plugin = {
  name: 'sitio',
  // Lo que responde el servidor se compila aparte, y ahí no van.
  applyToEnvironment: ({ name }) => name === 'client',
  transformIndexHtml: { order: 'pre', handler: ponerSitio },
  generateBundle() {
    for (const fileName of ARCHIVOS) {
      const plantilla = readFileSync(new URL(`./sitio/${fileName}`, import.meta.url), 'utf8');
      this.emitFile({ type: 'asset', fileName, source: ponerSitio(plantilla) });
    }
  },
};

/**
 * Kilobytes comprimidos que puede bajar el juego. Pesa 708 el 2 de enero de 2027: unos 50 son el piso ya recortado, que
 * se pagan a propósito para no repartirlo en cada visita. Los 52 de margen son para personas y vehículos, no
 * para otra librería ni otro archivo de datos grande: eso se decide antes.
 */
const TOPE_DE_DESCARGA = 760;

export default defineConfig({
  // Apagado, el juego ni siquiera trae ese código.
  define: { HAY_OTROS: JSON.stringify(HAY_OTROS) },
  plugins: [
    sitio,
    ponerEnLinea('<!-- portada -->', 'src/portada.ts'),
    aligerarMapas(),
    sinRepartir(),
    aligerarThreeAlPublicar(),
    podarClases(),
    pedirCiudad(['/src/vehiculos.ts', '/src/casas-y-calles.ts', '/src/ciudad.ts']),
    cuidarDescarga(TOPE_DE_DESCARGA),
    cloudflare({ viteEnvironment: { name: 'servidor' } }),
  ],
  build: {
    rolldownOptions: {
      output: {
        // Three.js es un tercio de la descarga y casi nunca cambia: aparte, no se vuelve a bajar en cada versión.
        codeSplitting: { groups: [{ name: 'three', test: /node_modules\/three\// }] },
      },
    },
  },
});
