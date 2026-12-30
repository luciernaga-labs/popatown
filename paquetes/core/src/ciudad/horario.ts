/** Si la hora cae entre las dos, contando la primera. La noche puede cruzar las 24. */
export const enHoras = (
  { desde, hasta }: { readonly desde: number; readonly hasta: number },
  hora: number,
): boolean => (desde < hasta ? hora >= desde && hora < hasta : hora >= desde || hora < hasta);
