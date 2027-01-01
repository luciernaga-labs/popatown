import { readFileSync } from 'node:fs';
import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig, type Plugin } from 'vite';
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

export default defineConfig({
  plugins: [sitio, cloudflare({ viteEnvironment: { name: 'servidor' } })],
  build: {
    rolldownOptions: {
      output: {
        // Three.js es un tercio de la descarga y casi nunca cambia: aparte, no se vuelve a bajar en cada versión.
        codeSplitting: { groups: [{ name: 'three', test: /node_modules\/three\// }] },
      },
    },
  },
});
