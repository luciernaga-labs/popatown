import type { Edificio, Fachada } from '@popatown/core';

/** Lo que se sabe de un edificio por las fotos y que OpenStreetMap no trae. */
export interface Receta {
  /** Solo si el de OpenStreetMap no coincide con las fotos. */
  readonly contorno?: Edificio['contorno'];
  /** Igual que el contorno. */
  readonly patios?: NonNullable<Edificio['patios']>;
  readonly altura?: number;
  readonly fachada: Fachada;
}
