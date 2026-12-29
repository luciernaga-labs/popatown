import { PERRO } from '../animales/perro.ts';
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
/** El lomo más oscuro que la barriga. */
const PELO = { arriba: 0xd8c8b8, abajo: 0xffffff };
/** Un tubo del perro, cerrado en las puntas para que las articulaciones no muestren un hueco. */
const carne = (puntos: readonly Aro[], lados: number): Pieza => ({
  forma: 'tubo',
  puntos,
  lados,
  redondo: true,
  color: IGUAL,
  tonos: PELO,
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

const { brazo, pierna } = PERRO;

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
  // El origen es el lomo, a la altura de los hombros.
  troncoDePerro: [
    carne(
      [
        [[0, 0.01, -0.23], 0.066],
        [[0, 0.012, -0.16], 0.078],
        [[0, 0.028, -0.05], 0.07],
        [[0, 0.004, 0.1], 0.098],
        [[0, 0.015, 0.2], 0.088],
        [[0, 0.05, 0.27], 0.062],
      ],
      7,
    ),
  ],
  // Desde la base del cuello, que sube hacia la cabeza.
  cabezaDePerro: [
    carne(
      [
        [[0, -0.03, -0.03], 0.075],
        [[0, 0.09, 0.05], 0.056],
      ],
      7,
    ),
    carne(
      [
        [[0, 0.115, -0.005], 0.03],
        [[0, 0.12, 0.03], 0.063],
        [[0, 0.115, 0.09], 0.058],
        [[0, 0.095, 0.13], 0.034],
        [[0, 0.085, 0.2], 0.027],
      ],
      7,
    ),
    // La trompa oscura y la nariz.
    { forma: 'caja', centro: [0, 0.092, 0.205], medidas: [0.036, 0.034, 0.02], color: 0x3a3330 },
    // Las orejas, medio caídas.
    ...[-1, 1].map(
      (cual): Pieza => ({
        forma: 'lamina',
        filas: [
          [
            [0.022 * cual, 0.175, 0.03],
            [0.056 * cual, 0.155, 0.02],
          ],
          [
            [0.045 * cual, 0.215, 0.035],
            [0.075 * cual, 0.195, 0.03],
          ],
          [
            [0.07 * cual, 0.175, 0.075],
            [0.078 * cual, 0.172, 0.07],
          ],
        ],
        color: 0xa08a78,
      }),
    ),
  ],
  /** Aparte, porque dormido no se ven. */
  ojosDePerro: [-1, 1].map(
    (cual): Pieza => ({
      forma: 'caja',
      centro: [0.036 * cual, 0.128, 0.124],
      medidas: [0.013, 0.013, 0.013],
      color: 0x241c18,
    }),
  ),
  colaDePerro: [
    tubo(
      [
        [[0, 0, 0], 0.028],
        [[0, 0.02, 0.12], 0.024],
        [[0, 0.09, 0.22], 0.018],
        [[0, 0.17, 0.25], 0.006],
      ],
      5,
    ),
  ],
  // Cada hueso cuelga de su origen.
  musloDePerro: [
    carne(
      [
        [[0, 0.02, 0], 0.052],
        [[0, -brazo * 0.55, 0], 0.04],
        [[0, -brazo, 0], 0.026],
      ],
      5,
    ),
  ],
  pataDePerro: [
    carne(
      [
        [[0, 0.01, 0], 0.027],
        [[0, -pierna * 0.9, 0], 0.018],
      ],
      5,
    ),
    {
      forma: 'caja',
      centro: [0, -pierna + 0.002, 0.014],
      medidas: [0.042, 0.034, 0.066],
      color: 0xf2e6d6,
    },
  ],
} satisfies Record<string, readonly Pieza[]>;

export type Bicho = keyof typeof BICHOS;
