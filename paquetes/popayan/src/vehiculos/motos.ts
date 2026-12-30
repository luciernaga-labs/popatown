import type { Medida, ModeloDeVehiculo, Pieza, PiezasDeVehiculo } from '@popatown/core';
import { caja, vara } from '../objetos/formas.ts';
import { aLosLados, casco, cilindro, FRENO, LLANTA, LUZ, NEGRO, PINTADO, RIN } from './formas.ts';

const ASIENTO = 0x232325;
const MOTOR = 0x55585b;
const ZAPATO = 0x2a2725;
/** Los cascos son casi todos negros, sin importar el color de la moto. */
const CASCO = 0x1a1b1e;
const VISERA = 0x46525c;

interface Ropa {
  readonly arriba: number;
  readonly abajo: number;
  readonly manos: number;
  /** El color del casco, si no es negro. */
  readonly casco?: number;
}

/** Un tubo con las puntas redondas: el tronco, un brazo, una pierna. */
const miembro = (
  puntos: readonly (readonly [en: Medida, radio: number])[],
  lados: number,
  color: number,
): Pieza => ({ forma: 'tubo', puntos, lados, redondo: true, color });

/** Alguien sentado, con el casco puesto. `atras` son metros desde el puesto de quien maneja. */
const sentado = (
  { arriba, abajo, manos, casco: color = CASCO }: Ropa,
  atras: number,
  fino: boolean,
): Pieza[] => {
  const z = -0.2 - atras;
  const maneja = atras === 0;
  const lados = fino ? 7 : 3;
  // Quien va atrás se agarra de quien maneja.
  const [codo, mano]: readonly [Medida, Medida] = maneja
    ? [
        [0.31, 1.1, z + 0.3],
        [0.3, 1.04, 0.42],
      ]
    : [
        [0.29, 1.1, z + 0.12],
        [0.17, 1.08, z + 0.34],
      ];
  const alLado = (lado: number, [x, y, w]: Medida): Medida => [x * lado, y, w];
  return [
    cascoDe(atras, color, fino),
    miembro(
      [
        [[0, 0.9, z], 0.15],
        [[0, 1.12, z + 0.04], 0.155],
        [[0, 1.34, z + 0.1], 0.14],
      ],
      fino ? 8 : 4,
      arriba,
    ),
    // De lejos, los brazos de quien va atrás no se ven.
    ...(!fino && !maneja
      ? []
      : aLosLados(1, (lado) =>
          miembro(
            [
              [alLado(lado, [0.18, 1.36, z + 0.1]), 0.06],
              [alLado(lado, codo), 0.05],
              [alLado(lado, mano), 0.038],
            ],
            lados,
            arriba,
          ),
        )),
    ...aLosLados(1, (lado) =>
      miembro(
        [
          [alLado(lado, [0.1, 0.86, z]), 0.085],
          [alLado(lado, [0.21, 0.74, z + 0.42]), 0.07],
          [alLado(lado, [0.2, 0.36, z + 0.24]), 0.05],
        ],
        lados,
        abajo,
      ),
    ),
    ...(fino
      ? [
          ...aLosLados(0.2, (x) => caja([x, 0.31, z + 0.3], [0.1, 0.09, 0.26], ZAPATO)),
          ...aLosLados(1, (lado) =>
            miembro(
              [
                [alLado(lado, mano), 0.045],
                [alLado(lado, [mano[0] - 0.03, mano[1], mano[2] + 0.03]), 0.04],
              ],
              5,
              manos,
            ),
          ),
          vara(
            [
              [0, 1.42, z + 0.12],
              [0, 1.54, z + 0.15],
            ],
            0.055,
            manos,
            6,
          ),
          // La visera.
          caja([0, 1.61, z + 0.25], [0.19, 0.1, 0.06], VISERA),
        ]
      : []),
  ];
};

const cascoDe = (atras: number, color: number, fino: boolean): Pieza =>
  miembro(
    [
      [[0, 1.575, -0.05 - atras], 0.13],
      [[0, 1.63, -0.06 - atras], 0.137],
    ],
    fino ? 10 : 5,
    color,
  );

const llantas = (radio: number, ejes: readonly number[], ancho: number, fino: boolean): Pieza[] =>
  ejes.flatMap((z) => [
    cilindro([0, radio, z], radio, ancho, fino ? 14 : 8, LLANTA),
    ...(fino
      ? [
          cilindro([0, radio, z], radio * 0.7, ancho + 0.012, 14, RIN),
          cilindro([0, radio, z], radio * 0.6, ancho + 0.02, 14, NEGRO),
          cilindro([0, radio, z], radio * 0.24, ancho + 0.07, 8, MOTOR),
        ]
      : []),
  ]);

const lucesDe = (alto: number, adelante: number, atras: number): Pieza[] => [
  caja([0, alto, adelante + 0.035], [0.17, 0.15, 0.02], LUZ),
  caja([0, 0.8, atras], [0.14, 0.09, 0.06], FRENO),
];

/** La concha tapa la luz: por detrás el farol no se ve prendido. */
const conchaDelFarol = (alto: number, adelante: number): Pieza =>
  caja([0, alto, adelante - 0.03], [0.21, 0.19, 0.11], NEGRO);

const manubrio = (y: number, z: number): Pieza =>
  vara(
    [
      [-0.35, y, z],
      [0, y + 0.02, z + 0.04],
      [0.35, y, z],
    ],
    0.017,
    NEGRO,
    4,
  );

const espejos: readonly Pieza[] = [
  ...aLosLados(0.32, (x) => caja([x, 1.2, 0.4], [0.12, 0.07, 0.02], NEGRO)),
  ...aLosLados(0.3, (x) =>
    vara(
      [
        [x * 0.8, 1.04, 0.41],
        [x, 1.18, 0.4],
      ],
      0.009,
      NEGRO,
      3,
    ),
  ),
];

interface Moto {
  readonly ropa: Ropa;
  /** La de quien va atrás, si van dos. */
  readonly pareja?: Ropa;
  /** Una caja de domicilios, sin avisos. */
  readonly caja?: number;
  readonly pinturas: readonly number[];
}

function deCalle({ ropa, pareja, caja: baul, pinturas }: Moto): ModeloDeVehiculo {
  const version = (fino: boolean): PiezasDeVehiculo => ({
    fijas: [
      ...llantas(0.3, [-0.66, 0.66], 0.1, fino),
      conchaDelFarol(0.92, 0.55),
      caja([0, 0.44, 0.02], [0.24, 0.32, 0.4], MOTOR),
      casco(
        [
          [-0.98, 0.07, 0.86],
          [-0.6, 0.13, 0.84],
          [0.02, 0.1, 0.78],
        ].map(([z = 0, medio = 0, y = 0]): Medida[] => [
          [-medio, y - 0.09, z],
          [medio, y - 0.09, z],
          [medio, y, z],
          [-medio, y, z],
        ]),
        ASIENTO,
      ),
      ...aLosLados(0.09, (x) =>
        vara(
          [
            [x, 0.3, 0.68],
            [x, 0.98, 0.42],
          ],
          0.024,
          RIN,
          fino ? 5 : 3,
        ),
      ),
      ...sentado(ropa, 0, fino),
      ...(pareja ? sentado(pareja, 0.36, fino) : []),
      ...(baul === undefined ? [] : [caja([0, 1.08, -0.8], [0.44, 0.42, 0.42], baul)]),
      ...(fino
        ? [
            manubrio(1.03, 0.4),
            vara(
              [
                [0.15, 0.3, 0.12],
                [0.17, 0.3, -0.4],
                [0.18, 0.42, -0.86],
              ],
              0.04,
              RIN,
              6,
            ),
            ...aLosLados(0.1, (x) =>
              vara(
                [
                  [x, 0.3, -0.66],
                  [x, 0.74, -0.52],
                ],
                0.025,
                MOTOR,
                4,
              ),
            ),
            caja([0, 0.63, 0.7], [0.12, 0.03, 0.44], NEGRO),
            caja([0, 0.66, -0.98], [0.2, 0.14, 0.02], 0xe6b92e),
            ...espejos,
          ]
        : []),
    ],
    pintadas: [
      // El tanque.
      casco(
        [
          [0.0, 0.09, 0.8, 0.9],
          [0.14, 0.14, 0.72, 0.98],
          [0.34, 0.12, 0.72, 0.96],
          [0.42, 0.06, 0.78, 0.88],
        ].map(([z = 0, medio = 0, abajo = 0, arriba = 0]): Medida[] => [
          [-medio * 0.7, abajo, z],
          [-medio, (abajo + arriba) / 2, z],
          [-medio * 0.6, arriba, z],
          [medio * 0.6, arriba, z],
          [medio, (abajo + arriba) / 2, z],
          [medio * 0.7, abajo, z],
        ]),
        PINTADO,
      ),
      ...aLosLados(0.12, (x) => caja([x, 0.68, -0.32], [0.04, 0.16, 0.34], PINTADO)),
    ],
    luces: lucesDe(0.92, 0.55, -1.0),
  });
  return { cerca: version(true), lejos: version(false), pinturas };
}

function automatica({ ropa, pinturas }: Moto): ModeloDeVehiculo {
  const version = (fino: boolean): PiezasDeVehiculo => ({
    fijas: [
      ...llantas(0.24, [-0.62, 0.64], 0.11, fino),
      caja([0, 0.84, -0.42], [0.24, 0.09, 0.72], ASIENTO),
      conchaDelFarol(0.86, 0.53),
      caja([0, 0.33, 0.12], [0.3, 0.06, 0.42], NEGRO),
      ...sentado(ropa, 0, fino),
      ...(fino
        ? [manubrio(1.03, 0.4), caja([0, 0.62, -0.9], [0.2, 0.14, 0.02], 0xe6b92e), ...espejos]
        : []),
    ],
    pintadas: [
      casco(
        [
          [-0.86, 0.09, 0.62, 0.8],
          [-0.55, 0.16, 0.42, 0.8],
          [-0.08, 0.15, 0.36, 0.78],
        ].map(([z = 0, medio = 0, abajo = 0, arriba = 0]): Medida[] => [
          [-medio, abajo, z],
          [medio, abajo, z],
          [medio, arriba, z],
          [-medio, arriba, z],
        ]),
        PINTADO,
      ),
      // El escudo de adelante y el guardabarros.
      casco(
        [
          [0.34, 0.16, 0.42],
          [0.7, 0.19, 0.46],
          [1.0, 0.11, 0.36],
        ].map(([y = 0, medio = 0, z = 0]): Medida[] => [
          [-medio, y, z - 0.05],
          [medio, y, z - 0.05],
          [medio * 0.6, y, z + 0.08],
          [-medio * 0.6, y, z + 0.08],
        ]),
        PINTADO,
      ),
      caja([0, 0.5, 0.66], [0.15, 0.05, 0.4], PINTADO),
    ],
    luces: lucesDe(0.86, 0.53, -0.88),
  });
  return { cerca: version(true), lejos: version(false), pinturas };
}

const PIEL = 0xa9764f;
const PINTURAS = [0x1d1f22, 0x1d1f22, 0xa3201f, 0x1f4a8a, 0x6d7276, 0xd9d8d3];

export const modelosDeMoto = {
  moto: deCalle({
    ropa: { arriba: 0x2e3a4a, abajo: 0x34404f, manos: PIEL },
    pinturas: PINTURAS,
  }),
  motoDeDos: deCalle({
    ropa: { arriba: 0x6b7178, abajo: 0x4d463c, manos: PIEL },
    pareja: { arriba: 0x2f6b6e, abajo: 0x26282d, manos: 0x8b5a3a },
    pinturas: PINTURAS,
  }),
  domicilio: deCalle({
    ropa: { arriba: 0x4d5a46, abajo: 0x2b2d31, manos: 0x8b5a3a },
    caja: 0xc8641e,
    pinturas: PINTURAS,
  }),
  automatica: automatica({
    ropa: { arriba: 0xb9b2a4, abajo: 0x3b4a61, manos: PIEL, casco: 0xd9d8d3 },
    pinturas: [0xa3201f, 0xd9d8d3, 0x1d1f22, 0x2f6f7a],
  }),
};
