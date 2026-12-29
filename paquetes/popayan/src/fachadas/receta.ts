import type { Fachada } from '@popatown/core';

/** Lo que se sabe de un edificio por las fotos y que OpenStreetMap no trae. */
export interface Receta {
  readonly altura?: number;
  readonly fachada: Fachada;
}
