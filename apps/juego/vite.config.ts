import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { ARCHIVOS, ponerSitio } from './sitio/sitio.ts';

/** Pone la dirección pública en la página y en los archivos que leen los buscadores. */
const sitio: Plugin = {
  name: 'sitio',
  transformIndexHtml: { order: 'pre', handler: ponerSitio },
  generateBundle() {
    for (const fileName of ARCHIVOS) {
      const plantilla = readFileSync(new URL(`./sitio/${fileName}`, import.meta.url), 'utf8');
      this.emitFile({ type: 'asset', fileName, source: ponerSitio(plantilla) });
    }
  },
};

export default defineConfig({
  plugins: [sitio],
  build: {
    rolldownOptions: {
      output: {
        // Three.js es un tercio de la descarga y casi nunca cambia: aparte, no se vuelve a bajar en cada versión.
        codeSplitting: { groups: [{ name: 'three', test: /node_modules\/three\// }] },
      },
    },
  },
});
