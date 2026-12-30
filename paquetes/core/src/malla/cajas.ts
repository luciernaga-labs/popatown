import type { Punto } from '../mapa/proyeccion.ts';

/** El rectángulo que encierra unos puntos. Preguntarle primero ahorra casi todas las cuentas con polígonos. */
export interface Caja {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}

export function cajaDe(puntos: readonly Punto[]): Caja {
  let [x0, x1, z0, z1] = [
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ];
  for (const { x, z } of puntos) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  return { x0, x1, z0, z1 };
}

export const seTocan = (a: Caja, b: Caja) =>
  a.x0 <= b.x1 && a.x1 >= b.x0 && a.z0 <= b.z1 && a.z1 >= b.z0;

/** Si `chica` cabe en `grande`. `sobra` son los metros que puede salirse. */
export const cabe = (chica: Caja, grande: Caja, sobra = 0) =>
  chica.x0 >= grande.x0 - sobra &&
  chica.x1 <= grande.x1 + sobra &&
  chica.z0 >= grande.z0 - sobra &&
  chica.z1 <= grande.z1 + sobra;
