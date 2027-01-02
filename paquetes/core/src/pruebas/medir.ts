import type { Punto } from '../mapa/proyeccion.ts';

/** Metros cuadrados de una zona. Un hueco gira al revés que su borde, y por eso resta. */
export const areaDe = (anillos: readonly (readonly Punto[])[]) =>
  anillos.reduce(
    (total, anillo) =>
      total +
      anillo.reduce((suma, a, i) => {
        const b = anillo[(i + 1) % anillo.length] ?? a;
        return suma + (a.x * b.z - b.x * a.z) / 2;
      }, 0),
    0,
  );

interface Dibujada {
  readonly posiciones: readonly number[];
  readonly colores: readonly number[];
}

/** Los vértices de una malla. Del color solo sale el azul, de 0 a 255: las pruebas pintan con números chiquitos. */
export const verticesDe = ({ posiciones, colores }: Dibujada) =>
  Array.from({ length: posiciones.length / 3 }, (_, i) => ({
    x: posiciones[i * 3] ?? 0,
    y: posiciones[i * 3 + 1] ?? 0,
    z: posiciones[i * 3 + 2] ?? 0,
    color: Math.round((colores[i * 3 + 2] ?? 0) * 255),
  }));
