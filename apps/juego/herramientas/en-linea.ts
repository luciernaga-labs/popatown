import { fileURLToPath } from 'node:url';
import { build, type Plugin } from 'vite';

/** Compila un módulo y lo escribe dentro de la página, en vez de `marca`: corre sin pedir otro archivo. */
export const ponerEnLinea = (marca: string, modulo: string): Plugin => ({
  name: 'en-linea',
  applyToEnvironment: ({ name }) => name === 'client',
  transformIndexHtml: {
    order: 'pre',
    async handler(pagina) {
      const codigo = await compilar(fileURLToPath(new URL(`../${modulo}`, import.meta.url)));
      // Con una función, los `$` del código no se confunden con los de `replace`.
      return pagina.replace(marca, () => `<script>${codigo.trim()}</script>`);
    },
  },
});

async function compilar(entrada: string): Promise<string> {
  const salida = await build({
    configFile: false,
    logLevel: 'warn',
    publicDir: false,
    build: {
      write: false,
      modulePreload: false,
      rolldownOptions: { input: entrada, output: { format: 'iife' } },
    },
  });
  const [pagina] = Array.isArray(salida) ? salida : [salida];
  if (!pagina || !('output' in pagina)) throw new Error(`No se pudo compilar ${entrada}`);
  return pagina.output[0].code;
}
