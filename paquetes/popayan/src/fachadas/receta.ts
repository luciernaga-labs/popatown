import type { Edificio, Fachada } from '@popatown/core';

/** Lo que se sabe de un edificio por las fotos y que OpenStreetMap no trae. */
export interface Receta {
  readonly altura?: number;
  readonly fachada: Fachada;
}

/** Suma las recetas a los edificios. Falla si una receta apunta a un edificio que ya no existe. */
export function aplicarRecetas(
  edificios: readonly Edificio[],
  recetas: Readonly<Record<string, Receta>>,
): Edificio[] {
  const conocidos = new Set(edificios.map(({ id }) => id));
  const perdidas = Object.keys(recetas).filter((id) => !conocidos.has(id));
  if (perdidas.length > 0) throw new Error(`Recetas sin edificio: ${perdidas.join(', ')}`);
  return edificios.map((edificio) => ({ ...edificio, ...recetas[edificio.id] }));
}
