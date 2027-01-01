import type { Detalle } from '@popatown/core';

/** Metros que baja el andén en dos puestos del frente. */
export type Bajada = readonly [
  readonly [en: number, baja: number],
  readonly [en: number, baja: number],
];

/**
 * En una casa larga el andén baja y la casa no: las puertas del lado de abajo se estiran hasta él y quedan altísimas. Aquí
 * cada una baja su dintel lo mismo que baja el andén. Las de arco se dejan quietas, porque su piedra va aparte.
 */
export const conLaCalle = (
  detalles: readonly Detalle[],
  [[desde, arriba], [hasta, abajo]]: Bajada,
): readonly Detalle[] =>
  detalles.flatMap((detalle): readonly Detalle[] => {
    if (detalle.tipo !== 'vano' || detalle.base !== 0 || detalle.forma === 'arco') return [detalle];
    return detalle.en.map((en) => ({
      ...detalle,
      en: [en],
      alto: detalle.alto - arriba - ((en - desde) / (hasta - desde)) * (abajo - arriba),
    }));
  });
