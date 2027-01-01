import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';

/** Kilobytes comprimidos. Así viajan, más o menos: el sitio comprime al enviar. */
const pesoDe = (contenido: string | Uint8Array) => gzipSync(contenido).byteLength / 1000;
const CUANTOS = 8;

interface Archivo {
  readonly nombre: string;
  readonly kilobytes: number;
  /** Bytes de cada archivo de código que trae, antes de reducirlo. */
  readonly modulos: Readonly<Record<string, number>>;
}

/** Nada si cabe. Si no, qué se pasó, por cuánto y qué es lo que más pesa. */
export function revisarDescarga(archivos: readonly Archivo[], tope: number): string | undefined {
  const total = archivos.reduce((suma, { kilobytes }) => suma + kilobytes, 0);
  if (total <= tope) return undefined;
  const modulos = archivos
    .flatMap(({ modulos }) => Object.entries(modulos))
    .sort(([, a], [, b]) => b - a)
    .slice(0, CUANTOS);
  return [
    `La descarga del juego pesa ${total.toFixed(1)} KB comprimida y el tope es ${tope}: se pasa por ${(total - tope).toFixed(1)}.`,
    'Por archivo, comprimido:',
    ...archivos
      .toSorted((a, b) => b.kilobytes - a.kilobytes)
      .map(({ nombre, kilobytes }) => `  ${kilobytes.toFixed(1)} KB  ${nombre}`),
    'El código que más ocupa, sin reducir ni comprimir:',
    ...modulos.map(([ruta, bytes]) => `  ${(bytes / 1000).toFixed(1)} KB  ${ruta}`),
    'Si vale la pena, el tope se sube en apps/juego/vite.config.ts.',
  ].join('\n');
}

/** Detiene la compilación si la página, el código y los estilos pasan de `tope` kilobytes comprimidos. */
export const cuidarDescarga = (tope: number): Plugin => ({
  name: 'cuidar-descarga',
  // Lo que responde el servidor no lo baja nadie.
  applyToEnvironment: ({ name }) => name === 'client',
  generateBundle: {
    order: 'post',
    handler(_, paquete) {
      const archivos = Object.values(paquete)
        .filter(({ fileName }) => /\.(js|css|html)$/.test(fileName))
        .map((salida): Archivo => {
          const esCodigo = salida.type === 'chunk';
          const modulos = esCodigo ? Object.entries(salida.modules) : [];
          return {
            nombre: salida.fileName,
            kilobytes: pesoDe(esCodigo ? salida.code : salida.source),
            modulos: Object.fromEntries(
              modulos.map(([ruta, { renderedLength }]) => [
                ruta.replace(/^.*\/(?=(paquetes|apps|node_modules)\/)/, ''),
                renderedLength,
              ]),
            ),
          };
        });
      const problema = revisarDescarga(archivos, tope);
      if (problema) this.error(problema);
    },
  },
});
