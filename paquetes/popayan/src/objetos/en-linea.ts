import type { Objeto } from '@popatown/core';
import { enElMapa } from '../fachadas/lotes-del-molino.ts';

export type Metros = readonly [x: number, z: number];

interface Cerca {
  readonly id: string;
  readonly modelo: string;
  /** Metros que mide el modelo a lo largo de su x. */
  readonly tramo: number;
}

/** Tramos iguales a lo largo de una línea quebrada: se montan unos centímetros entre sí para llegar justo. */
export function enLinea({ id, modelo, tramo }: Cerca, puntas: readonly Metros[]): Objeto[] {
  const lados = puntas.slice(1).flatMap(([x1, z1], i) => {
    const [x0, z0] = puntas[i] ?? [x1, z1];
    return [{ x0, z0, dx: x1 - x0, dz: z1 - z0, largo: Math.hypot(x1 - x0, z1 - z0) }];
  });
  const total = lados.reduce((suma, { largo }) => suma + largo, 0);
  const cuantos = Math.ceil(total / tramo);
  const alAvanzar = (metros: number): Metros => {
    let faltan = metros;
    for (const { x0, z0, dx, dz, largo } of lados) {
      if (faltan <= largo) return [x0 + (dx * faltan) / largo, z0 + (dz * faltan) / largo];
      faltan -= largo;
    }
    return puntas.at(-1) ?? [0, 0];
  };
  return Array.from({ length: cuantos }, (_, i) => {
    const [x0, z0] = alAvanzar((i * total) / cuantos);
    const [x1, z1] = alAvanzar(((i + 1) * total) / cuantos);
    const [en] = enElMapa([[(x0 + x1) / 2, (z0 + z1) / 2]]);
    if (!en) throw new Error(`Falta un tramo de ${id}.`);
    return {
      id: `${id}-${i + 1}`,
      modelo,
      en,
      giro: (Math.atan2(x1 - x0, z0 - z1) * 180) / Math.PI + 90,
    };
  });
}
