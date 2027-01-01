import type { Plugin, Rolldown } from 'vite';

/**
 * La ciudad se carga aparte, con `import()`, y el navegador solo la descubriría después de correr el juego. Con esto pide
 * sus partes desde el comienzo y en ese orden, pero detrás de lo que hace falta para adelantar trabajo.
 */
export const pedirCiudad = (partes: readonly string[]): Plugin => ({
  name: 'pedir-ciudad',
  transformIndexHtml: {
    order: 'post',
    handler(_, { bundle, chunk }) {
      if (!bundle || !chunk) return [];
      return archivosDe(partes, Object.values(bundle), chunk).map((fileName) => ({
        tag: 'link',
        attrs: {
          rel: 'modulepreload',
          fetchpriority: 'low',
          crossorigin: true,
          href: `/${fileName}`,
        },
        injectTo: 'head',
      }));
    },
  },
});

type Trozo = Pick<Rolldown.OutputChunk, 'type' | 'fileName' | 'facadeModuleId' | 'imports'>;

/** Los archivos de esas partes, cada uno después de los que necesita, sin los que la página ya pide. */
export function archivosDe(
  partes: readonly string[],
  salidas: readonly (Trozo | { readonly type: 'asset' })[],
  entrada: Trozo,
): readonly string[] {
  const trozos = salidas.filter((salida) => salida.type === 'chunk');
  const anotar = (trozo: Trozo, en: Set<string>, menos?: ReadonlySet<string>) => {
    if (en.has(trozo.fileName) || menos?.has(trozo.fileName)) return;
    for (const otro of trozos) {
      if (trozo.imports.includes(otro.fileName)) anotar(otro, en, menos);
    }
    en.add(trozo.fileName);
  };
  const yaPedidos = new Set<string>();
  anotar(entrada, yaPedidos);
  const pedidos = new Set<string>();
  for (const parte of partes) {
    const trozo = trozos.find(({ facadeModuleId }) => facadeModuleId?.endsWith(parte));
    if (!trozo) throw new Error(`${parte} no quedó en un archivo aparte: se pediría tarde.`);
    anotar(trozo, pedidos, yaPedidos);
  }
  return [...pedidos];
}
