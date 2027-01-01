import type { Punto } from '../mapa/proyeccion.ts';

export type Linea = readonly Punto[];

/** Los pedazos rectos de una línea abierta. */
export const pedazosDe = (linea: Linea): (readonly [Punto, Punto])[] =>
  linea.slice(1).map((b, i) => [linea[i] ?? b, b]);

/** Qué parte del pedazo hay que andar, de 0 a 1, para quedar lo más cerca posible de un punto. */
export function parteDe({ x, z }: Punto, [a, b]: readonly [Punto, Punto]): number {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const parte = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1);
  return Math.min(Math.max(parte, 0), 1);
}

export const entrePuntos = (a: Punto, b: Punto, parte: number): Punto => ({
  x: a.x + (b.x - a.x) * parte,
  z: a.z + (b.z - a.z) * parte,
});

export const metrosEntre = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.z - b.z);

/** Metros de un punto a una línea abierta. */
export function metrosALinea(punto: Punto, linea: Linea): number {
  let menor = Number.POSITIVE_INFINITY;
  for (let i = 1; i < linea.length; i++) {
    const [a, b] = [linea[i - 1], linea[i]];
    if (!a || !b) continue;
    const parte = parteDe(punto, [a, b]);
    menor = Math.min(menor, metrosEntre(punto, entrePuntos(a, b, parte)));
  }
  return menor;
}
