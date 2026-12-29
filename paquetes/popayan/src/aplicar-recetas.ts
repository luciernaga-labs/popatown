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
