/**
 * Convierte pasos sueltos en un avance de 0 a 1 que nunca baja. `pesos` lleva los pasos en orden, con
 * lo que tarda cada uno frente a los demás.
 */
export function crearAvance<Paso extends string>(
  pesos: Readonly<Record<Paso, number>>,
  avisar: (parte: number) => void = () => {},
): (paso: Paso, parte?: number) => void {
  const pasos = Object.entries<number>(pesos);
  const total = pasos.reduce((suma, [, peso]) => suma + peso, 0);
  let mayor = 0;
  avisar(0);
  /** Lo que va de ese paso, de 0 a 1. Si falta, ya terminó. */
  return (paso, parte = 1) => {
    const cual = pasos.findIndex(([nombre]) => nombre === paso);
    const antes = pasos.slice(0, cual).reduce((suma, [, peso]) => suma + peso, 0);
    const ahora = (antes + pesos[paso] * parte) / total;
    if (ahora <= mayor) return;
    mayor = ahora;
    avisar(ahora);
  };
}
