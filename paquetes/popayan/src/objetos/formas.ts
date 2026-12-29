import type { Medida, Pieza } from '@popatown/core';

export const caja = (centro: Medida, medidas: Medida, color: number): Pieza => ({
  forma: 'caja',
  centro,
  medidas,
  color,
});
export const torno = (
  pie: Medida,
  perfil: readonly (readonly [radio: number, y: number])[],
  lados: number,
  color: number,
): Pieza => ({ forma: 'torno', pie, perfil, lados, color });
export const vara = (
  puntos: readonly Medida[],
  radio: number,
  color: number,
  lados = 5,
): Pieza => ({
  forma: 'tubo',
  puntos: puntos.map((en) => [en, radio]),
  lados,
  color,
});
/** Una rueda con el eje a lo ancho del puesto. */
export const rueda = ([x, y, z]: Medida, radio: number, lados: number, color: number): Pieza => ({
  forma: 'tubo',
  puntos: [
    [[x - 0.025, y, z], 0.01],
    [[x - 0.02, y, z], radio],
    [[x + 0.02, y, z], radio],
    [[x + 0.025, y, z], 0.01],
  ],
  lados,
  color,
});

/** Como `rueda`, con el eje de adelante hacia atrás. */
export const disco = (
  [x, y, z]: Medida,
  radio: number,
  grueso: number,
  lados: number,
  color: number,
): Pieza => ({
  forma: 'tubo',
  puntos: [
    [[x, y, z - grueso - 0.005], 0.01],
    [[x, y, z - grueso], radio],
    [[x, y, z + grueso], radio],
    [[x, y, z + grueso + 0.005], 0.01],
  ],
  lados,
  color,
});

interface Sombrilla {
  readonly en: Medida;
  readonly radio: number;
  /** Metros de la punta al ruedo. */
  readonly caida: number;
  /** Metros de tela que cuelga del borde. Si falta, no cuelga. */
  readonly faldon?: number;
  readonly gajos: number;
  /** Se repiten hasta dar la vuelta. */
  readonly colores: readonly number[];
}

/** `en` es la punta. Cada gajo es una tela con su color. */
export const sombrilla = ({ en, radio, caida, faldon = 0, gajos, colores }: Sombrilla): Pieza[] =>
  Array.from({ length: gajos }, (_, i) => {
    const borde = (r: number, baja: number) =>
      [i, i + 1].map((lado): Medida => {
        const angulo = ((lado + 0.5) / gajos) * Math.PI * 2;
        return [en[0] + Math.cos(angulo) * r, en[1] - baja, en[2] + Math.sin(angulo) * r];
      });
    return {
      forma: 'lamina',
      filas: [
        borde(0.02, 0),
        borde(radio * 0.6, caida * 0.42),
        borde(radio, caida),
        ...(faldon > 0 ? [borde(radio, caida + faldon)] : []),
      ],
      color: colores[i % colores.length] ?? 0,
    };
  });

export const butaco = ([x, , z]: Medida, alto: number, color: number, lados: number) =>
  torno(
    [x, 0, z],
    [
      [0.22, 0],
      [0.18, alto - 0.05],
      [0.2, alto - 0.04],
      [0.2, alto],
      [0, alto],
    ],
    lados,
    color,
  );
