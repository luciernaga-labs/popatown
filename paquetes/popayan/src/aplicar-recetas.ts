/** Suma lo que se sabe por otras fuentes a los datos de OpenStreetMap. Falla si algo ya no existe allí. */
export function aplicarRecetas<T extends { readonly id: string }>(
  elementos: readonly T[],
  recetas: Readonly<Record<string, Partial<T>>>,
): T[] {
  const conocidos = new Set(elementos.map(({ id }) => id));
  const perdidas = Object.keys(recetas).filter((id) => !conocidos.has(id));
  if (perdidas.length > 0)
    throw new Error(`Recetas que no están en el mapa: ${perdidas.join(', ')}`);
  return elementos.map((elemento) => ({ ...elemento, ...recetas[elemento.id] }));
}

/** Junta las recetas de todas las cuadras. Falla si dos traen el mismo edificio: una taparía a la otra. */
export function juntarRecetas<T>(
  cuadras: readonly Readonly<Record<string, T>>[],
): Readonly<Record<string, T>> {
  const ids = cuadras.flatMap((cuadra) => Object.keys(cuadra));
  const repetidos = new Set(ids.filter((id, i) => ids.indexOf(id) !== i));
  if (repetidos.size > 0)
    throw new Error(`Edificios en más de una cuadra: ${[...repetidos].join(', ')}`);
  return Object.assign({}, ...cuadras);
}
