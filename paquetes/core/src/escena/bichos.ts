import type { Medida, Pieza } from '../ciudad/contrato.ts';

// El color de cada pieza se multiplica por el del animal: el blanco lo deja igual.
const IGUAL = 0xffffff;
const OSCURO = 0x8f8f8f;
const PICO = 0x4a4038;

type Aro = readonly [en: Medida, radio: number];
const tubo = (puntos: readonly Aro[], lados: number, color = IGUAL): Pieza => ({
  forma: 'tubo',
  puntos,
  lados,
  color,
});
const alaDe = (lado: number): Pieza => ({
  forma: 'lamina',
  // Del hombro a la punta: 0,3 m por ala.
  filas: [
    [
      [0, 0, 0.07],
      [0, 0, -0.07],
    ],
    [
      [0.15 * lado, 0.01, 0.075],
      [0.15 * lado, 0, -0.07],
    ],
    [
      [0.3 * lado, 0, -0.01],
      [0.29 * lado, 0, -0.07],
    ],
  ],
  color: 0xd8d8d8,
});

/** La paloma mide 0,33 m del pico a la cola. El pie del modelo es el piso, y mira hacia +z. */
export const PALOMA = {
  /** Donde nacen las alas y el cuello. */
  hombro: [0.045, 0.15, 0.02] as Medida,
  cuello: [0, 0.155, 0.07] as Medida,
} as const;

export const BICHOS = {
  cuerpoDePaloma: [
    tubo(
      [
        [[0, 0.105, -0.19], 0.018],
        [[0, 0.115, -0.09], 0.05],
        [[0, 0.12, 0.01], 0.066],
        [[0, 0.15, 0.085], 0.034],
      ],
      6,
    ),
    // Las patas.
    tubo(
      [
        [[0.025, 0.07, 0.01], 0.007],
        [[0.025, 0, 0.02], 0.009],
      ],
      3,
      0xff9a8a,
    ),
    tubo(
      [
        [[-0.025, 0.07, 0.01], 0.007],
        [[-0.025, 0, 0.02], 0.009],
      ],
      3,
      0xff9a8a,
    ),
  ],
  // Desde el cuello.
  cabezaDePaloma: [
    tubo(
      [
        [[0, -0.02, -0.005], 0.036],
        [[0, 0.05, 0.012], 0.024],
        [[0, 0.085, 0.02], 0.024],
        [[0, 0.102, 0.022], 0.008],
      ],
      5,
      0x9fb8a4,
    ),
    tubo(
      [
        [[0, 0.076, 0.036], 0.009],
        [[0, 0.07, 0.066], 0.002],
      ],
      3,
      PICO,
    ),
  ],
  alaIzquierda: [alaDe(1)],
  alaDerecha: [alaDe(-1)],
  /** Las alas recogidas, con sus dos franjas. */
  alasRecogidas: [-1, 1].map(
    (cual): Pieza => ({
      forma: 'lamina',
      filas: [
        [
          [0.05 * cual, 0.165, 0.05],
          [0.03 * cual, 0.16, -0.08],
          [0.008 * cual, 0.125, -0.2],
        ],
        [
          [0.076 * cual, 0.132, 0.045],
          [0.063 * cual, 0.13, -0.08],
          [0.02 * cual, 0.117, -0.2],
        ],
        [
          [0.07 * cual, 0.1, 0.04],
          [0.058 * cual, 0.1, -0.08],
          [0.02 * cual, 0.108, -0.2],
        ],
      ],
      color: OSCURO,
    }),
  ),
} satisfies Record<string, readonly Pieza[]>;

export type Bicho = keyof typeof BICHOS;
