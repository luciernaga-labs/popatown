import { readFile } from 'node:fs/promises';
import { type Dato, escribirMapa, leerMapa } from '@popatown/core';
import type { Plugin } from 'vite';

/** Los datos de la ciudad. El piso no: ese ya se guarda corto. */
const MAPA = /\/datos\/(?!piso\.)[\w-]+\.json$/;
const LIVIANO = '.mapa';

/** El mapa como código que lo arma al abrir el juego. Falla si no quedaría idéntico. */
export function aligerarMapa(texto: string): string {
  const mapa: Dato = JSON.parse(texto);
  const liviano = escribirMapa(mapa);
  if (JSON.stringify(leerMapa(liviano)) !== JSON.stringify(mapa)) {
    throw new Error('El mapa no se lee igual después de acortarlo');
  }
  return `import { leerMapa } from '@popatown/core';\nexport default leerMapa(${JSON.stringify(liviano)});\n`;
}

/**
 * Acorta los mapas solo al publicar. En el repositorio siguen legibles: se descargan, se corrigen y se revisan como
 * siempre, y `pnpm dev` y las pruebas los leen tal cual.
 */
export const aligerarMapas = (): Plugin => ({
  name: 'aligerar-mapas',
  apply: 'build',
  enforce: 'pre',
  async resolveId(pedido, desde) {
    if (!MAPA.test(pedido)) return null;
    const hallado = await this.resolve(pedido, desde, { skipSelf: true });
    // Con otra terminación, para que Vite no intente leerlo como JSON.
    return hallado && hallado.id + LIVIANO;
  },
  async load(id) {
    if (!id.endsWith(LIVIANO)) return null;
    const archivo = id.slice(0, -LIVIANO.length);
    this.addWatchFile(archivo);
    return aligerarMapa(await readFile(archivo, 'utf8'));
  },
});
