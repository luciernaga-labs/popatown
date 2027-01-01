import type { Punto } from './proyeccion.ts';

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

/** El punto del pedazo que queda más cerca de otro. */
export const masCerca = (punto: Punto, pedazo: readonly [Punto, Punto]): Punto =>
  entrePuntos(pedazo[0], pedazo[1], parteDe(punto, pedazo));

export const metrosEntre = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.z - b.z);

/** Hacia dónde queda un punto visto desde otro, en radianes: 0 es el norte y crece hacia el oriente. */
export const rumboA = (desde: Punto, hasta: Punto) =>
  Math.atan2(hasta.x - desde.x, desde.z - hasta.z);

/** El mismo ángulo, entre -π y π: por el lado más corto. */
export const giroCorto = (angulo: number) => Math.atan2(Math.sin(angulo), Math.cos(angulo));

/** Metros de un punto a una línea abierta. */
export function metrosALinea(punto: Punto, linea: Linea): number {
  let menor = Number.POSITIVE_INFINITY;
  for (let i = 1; i < linea.length; i++) {
    const [a, b] = [linea[i - 1], linea[i]];
    if (!a || !b) continue;
    menor = Math.min(menor, metrosEntre(punto, masCerca(punto, [a, b])));
  }
  return menor;
}
