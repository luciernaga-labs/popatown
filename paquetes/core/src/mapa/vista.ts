import type { Punto } from './proyeccion.ts';

/**
 * Si quien juega alcanza a ver algo que ocupa esos metros alrededor de un punto. `alcance` es desde cuántos
 * metros ya no se distingue. Sin altura, está en el piso.
 */
export type Vista = (
  punto: Punto & { readonly y?: number },
  radio: number,
  alcance: number,
) => boolean;
