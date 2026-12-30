/** Reparte una lista en grupos. `Map.groupBy` hace lo mismo, pero falta en celulares de hace pocos años. */
export function agrupar<T, C>(lista: readonly T[], claveDe: (uno: T) => C): Map<C, T[]> {
  const grupos = new Map<C, T[]>();
  for (const uno of lista) {
    const clave = claveDe(uno);
    const grupo = grupos.get(clave);
    if (grupo) grupo.push(uno);
    else grupos.set(clave, [uno]);
  }
  return grupos;
}
