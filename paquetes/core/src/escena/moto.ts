import type { Medida, Pieza } from '../ciudad/contrato.ts';
import type { PiezasDeMontura } from './montura.ts';

const NEGRO = 0x1d1f21;
const GRAFITO = 0x34383c;
const CROMO = 0xb9bdc0;
const ESPEJO = 0x9fb0bb;
const TABLERO = 0xe4e2da;
const AGUJA = 0xb3262b;

const TUBO_DE_DIRECCION = 0.78;
/** Adelante, para que las dos manos quepan en un celular parado. */
const MANUBRIO = { y: 1.06, z: -0.92, ancho: 0.33 };
const { y: ALTO, ancho: ANCHO } = MANUBRIO;
/** Metros del tubo de la dirección al manubrio. */
const ADELANTE = MANUBRIO.z + TUBO_DE_DIRECCION;

const tubo = (
  puntos: readonly (readonly [centro: Medida, radio: number])[],
  color: number,
  lados = 8,
): Pieza => ({ forma: 'tubo', puntos, lados, color });

/** Un óvalo plano que mira a quien maneja, un poco inclinado hacia arriba. */
const ovalo = (
  [x, y, z]: Medida,
  [medio, alto]: readonly [number, number],
  grueso: number,
  color: number,
): Pieza => ({
  forma: 'casco',
  color,
  cortes: [-grueso, 0].map((fondo) =>
    Array.from({ length: 14 }, (_, i): Medida => {
      const angulo = (i / 14) * Math.PI * 2;
      const sube = Math.sin(angulo) * alto;
      return [x + Math.cos(angulo) * medio, y + sube, z + fondo - sube * 0.35];
    }),
  ),
});

/** El tanque: ancho atrás de la dirección y angosto contra la silla. */
const tanque = (pintura: number): readonly Pieza[] => {
  const cortes = [
    [-0.72, 0.07, 0.8, 0.86],
    [-0.64, 0.13, 0.74, 0.92],
    [-0.46, 0.15, 0.72, 0.94],
    [-0.26, 0.12, 0.74, 0.89],
    [-0.12, 0.07, 0.76, 0.84],
  ] as const;
  return [
    {
      forma: 'casco',
      color: pintura,
      cortes: cortes.map(([z, medio, abajo, arriba]): Medida[] => {
        const entre = (parte: number) => abajo + (arriba - abajo) * parte;
        return [
          [medio * 0.7, abajo, z],
          [medio, entre(0.45), z],
          [medio * 0.85, entre(0.8), z],
          [medio * 0.4, arriba, z],
          [-medio * 0.4, arriba, z],
          [-medio * 0.85, entre(0.8), z],
          [-medio, entre(0.45), z],
          [-medio * 0.7, abajo, z],
        ];
      }),
    },
    // La tapa de la gasolina.
    tubo(
      [
        [[0, 0.93, -0.5], 0.034],
        [[0, 0.95, -0.5], 0.03],
        [[0, 0.951, -0.5], 0.001],
      ],
      CROMO,
      12,
    ),
  ];
};

/** El reloj, mirando a quien maneja. */
const reloj: readonly Pieza[] = [
  tubo(
    [
      [[0, ALTO + 0.005, ADELANTE - 0.09], 0.04],
      [[0, ALTO + 0.06, ADELANTE - 0.055], 0.056],
      [[0, ALTO + 0.068, ADELANTE - 0.049], 0.05],
    ],
    NEGRO,
    16,
  ),
  ovalo([0, ALTO + 0.07, ADELANTE - 0.044], [0.045, 0.045], 0.004, TABLERO),
  tubo(
    [
      [[0.004, ALTO + 0.066, ADELANTE - 0.04], 0.003],
      [[-0.022, ALTO + 0.094, ADELANTE - 0.05], 0.002],
    ],
    AGUJA,
    4,
  ),
];

const espejo = (lado: -1 | 1): readonly Pieza[] => [
  tubo(
    [
      [[lado * 0.14, ALTO + 0.01, ADELANTE], 0.007],
      [[lado * 0.2, ALTO + 0.15, ADELANTE - 0.03], 0.006],
    ],
    NEGRO,
    6,
  ),
  ovalo([lado * 0.23, ALTO + 0.18, ADELANTE - 0.03], [0.07, 0.045], 0.02, NEGRO),
  ovalo([lado * 0.23, ALTO + 0.18, ADELANTE - 0.028], [0.063, 0.039], 0.004, ESPEJO),
];

const direccion = (pintura: number): readonly Pieza[] => [
  // Las dos barras de adelante y la mesa que las junta.
  ...[-0.09, 0.09].map((x) =>
    tubo(
      [
        [[x, 0.3, -0.36], 0.026],
        [[x, ALTO - 0.03, ADELANTE + 0.02], 0.02],
      ],
      CROMO,
    ),
  ),
  {
    forma: 'caja',
    centro: [0, ALTO - 0.035, ADELANTE + 0.015],
    medidas: [0.17, 0.022, 0.045],
    color: GRAFITO,
  },
  // Las tapas de las barras y los dos mandos.
  ...[-0.09, 0.09].map((x) =>
    tubo(
      [
        [[x, ALTO - 0.05, ADELANTE + 0.018], 0.032],
        [[x, ALTO - 0.02, ADELANTE + 0.018], 0.032],
        [[x, ALTO - 0.012, ADELANTE + 0.018], 0.022],
      ],
      GRAFITO,
      12,
    ),
  ),
  ...[-0.17, 0.17].map(
    (x): Pieza => ({
      forma: 'caja',
      centro: [x, ALTO + 0.01, ADELANTE + 0.005],
      medidas: [0.045, 0.04, 0.045],
      tapa: [0.03, 0.03],
      color: NEGRO,
    }),
  ),
  tubo(
    [
      [[-ANCHO, ALTO, ADELANTE + 0.03], 0.013],
      [[-0.12, ALTO + 0.01, ADELANTE], 0.013],
      [[0.12, ALTO + 0.01, ADELANTE], 0.013],
      [[ANCHO, ALTO, ADELANTE + 0.03], 0.013],
    ],
    CROMO,
  ),
  ...reloj,
  ...espejo(-1),
  ...espejo(1),
  // Las manijas del freno y del embrague.
  ...[-1, 1].map((lado) =>
    tubo(
      [
        [[lado * 0.17, ALTO + 0.004, ADELANTE - 0.03], 0.008],
        [[lado * 0.24, ALTO, ADELANTE - 0.06], 0.006],
        [[lado * ANCHO, ALTO - 0.004, ADELANTE - 0.045], 0.006],
      ],
      CROMO,
      5,
    ),
  ),
  // La careta del farol, vista por detrás.
  {
    forma: 'casco',
    color: pintura,
    cortes: [
      [ADELANTE - 0.08, 0.1, 0.12],
      [ADELANTE - 0.15, 0.115, 0.13],
      [ADELANTE - 0.24, 0.07, 0.09],
    ].map(([z = 0, medio = 0, alto = 0]): Medida[] =>
      Array.from({ length: 10 }, (_, i): Medida => {
        const angulo = ((i + 0.5) / 10) * Math.PI * 2;
        return [Math.cos(angulo) * medio, ALTO - 0.07 + Math.sin(angulo) * alto, z];
      }),
    ),
  },
  // La llanta y su guardabarros.
  tubo(
    [
      [[-0.045, 0.3, -0.5], 0.2],
      [[-0.035, 0.3, -0.5], 0.3],
      [[0.035, 0.3, -0.5], 0.3],
      [[0.045, 0.3, -0.5], 0.2],
    ],
    NEGRO,
    18,
  ),
];

export const MOTO: PiezasDeMontura = {
  fijas: tanque,
  doblan: direccion,
  alTubo: TUBO_DE_DIRECCION,
  manubrio: MANUBRIO,
  puno: 0.255,
};
