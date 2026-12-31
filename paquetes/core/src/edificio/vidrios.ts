import type { Malla } from '../malla/malla.ts';

/** Lo que lleva un vidrio en lugar de su gasto. Un vidrio no se gasta: así no hace falta otro dato por vértice. */
export const VIDRIO = -1;

/** Marca los triángulos que son vidrio, desde ese vértice. Va después de `medirGasto`, que ya los midió. */
export function marcarVidrios(
  parte: number[],
  { colores }: Malla,
  vidrios: readonly number[],
  desde: number,
): void {
  if (vidrios.length === 0) return;
  const cuales = new Set(vidrios);
  const canal = (cual: number) => Math.round((colores[cual] ?? 0) * 255);
  // Un triángulo es de un solo color: basta con mirar su primera punta.
  for (let i = desde; i < parte.length; i += 3) {
    const color = (canal(i * 3) << 16) | (canal(i * 3 + 1) << 8) | canal(i * 3 + 2);
    if (cuales.has(color)) parte.fill(VIDRIO, i, i + 3);
  }
}
