import type { Plugin } from 'vite';

const REPARTO = /\/core\/src\/suelo\/repartir\.ts$/;

/** Lo mismo que entrega ese archivo, sin lo que reparte. */
const SIN_REPARTO = `export { NIVEL_CALZADA } from './parte.ts';
export const repartirSuelo = () => {
  throw new Error('El juego se publica con el piso ya repartido: falta Ciudad.piso');
};`;

/** Al publicar, el piso viene hecho y nadie lo reparte: ese código no se baja. Con `pnpm dev` sí está. */
export const sinRepartir = (): Plugin => {
  let quitado = false;
  return {
    name: 'sin-repartir',
    apply: 'build',
    applyToEnvironment: ({ name }) => name === 'client',
    enforce: 'pre',
    load(id) {
      if (!REPARTO.test(id)) return null;
      quitado = true;
      return { code: SIN_REPARTO, moduleType: 'js' };
    },
    buildEnd(error) {
      if (!error && !quitado) this.error('No se halló core/src/suelo/repartir.ts');
    },
  };
};
