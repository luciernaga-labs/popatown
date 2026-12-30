import type { Medida, Modelo } from '@popatown/core';
import { modelosDeCarros } from './carros.ts';
import { modelosDeChuzos } from './chuzos.ts';
import { butaco, caja, torno, vara } from './formas.ts';

/** La silla del lustrabotas y el puesto de maíz, según fotos de 2016 y 2022. Medidas y colores son estimados. */
const HIERRO = 0x26292b;
const BLANCO = 0xf0efea;

const VERDE = 0x2f5a3c;
const COJIN = 0xb99468;
const BANQUITO = 0x7a4636;
const lustrador: Medida = [0, 0, 1.12];
/** Alto de la silla del cliente y del banquito, en metros. */
export const ALTOS = { cliente: 0.75, lustrador: 0.3, maiz: 0.42 } as const;

/** La silla mira al frente y quien lustra se sienta delante, en un banquito a 1,12 m. */
const sillaDeLustrabotas: Modelo = {
  piezas: [
    caja([0, 0.445, 0], [0.65, 0.45, 0.6], VERDE),
    ...[-0.155, 0.155].map((x) => caja([x, 0.445, 0.303], [0.27, 0.37, 0.012], 0x274c33)),
    caja([0, 0.71, 0.01], [0.56, 0.08, 0.54], COJIN),
    ...[-0.28, 0.28].flatMap((x) =>
      [-0.25, 0.25].map((z) =>
        vara(
          [
            [x, 0.24, z],
            [x * 1.05, 0.1, z * 1.12],
            [x, 0, z * 1.2],
          ],
          0.018,
          HIERRO,
        ),
      ),
    ),
    // Espaldar de varilla curva.
    vara(
      [
        [-0.27, 0.67, -0.27],
        [-0.25, 1.1, -0.33],
        [-0.13, 1.31, -0.35],
        [0, 1.35, -0.35],
        [0.13, 1.31, -0.35],
        [0.25, 1.1, -0.33],
        [0.27, 0.67, -0.27],
      ],
      0.014,
      HIERRO,
    ),
    ...[-0.1, 0, 0.1].map((x) =>
      vara(
        [
          [x, 0.67, -0.27],
          [x, 1.1, -0.33],
          [x, 1.32, -0.35],
        ],
        0.009,
        HIERRO,
        4,
      ),
    ),
    ...[-0.31, 0.31].flatMap((x) => [
      vara(
        [
          [x, 0.67, 0.18],
          [x, 0.93, 0.18],
        ],
        0.012,
        HIERRO,
        4,
      ),
      vara(
        [
          [x, 0.94, -0.29],
          [x, 0.94, 0.24],
        ],
        0.032,
        VERDE,
        6,
      ),
    ]),
    // Apoyapiés a 0,3 m.
    caja([0, 0.285, 0.47], [0.28, 0.03, 0.34], HIERRO),
    vara(
      [
        [0, 0.3, 0.29],
        [0, 0.27, 0.62],
      ],
      0.015,
      HIERRO,
      4,
    ),
    // Banquito y caja de betunes.
    caja([lustrador[0], 0.28, lustrador[2]], [0.34, 0.04, 0.26], BANQUITO),
    ...[-0.13, 0.13].map((x) => caja([x, 0.13, lustrador[2]], [0.03, 0.26, 0.22], BANQUITO)),
    caja([-0.42, 0.13, 0.78], [0.2, 0.26, 0.34], 0x5a3a2a),
    ...[0x15160f, 0x7a3a22].map((color, i) =>
      torno(
        [-0.42, 0.26, 0.7 + i * 0.14],
        [
          [0.045, 0],
          [0.045, 0.035],
          [0, 0.036],
        ],
        7,
        color,
      ),
    ),
  ],
  lejos: [
    {
      desde: 15,
      piezas: [
        caja([0, 0.445, 0], [0.65, 0.45, 0.6], VERDE),
        caja([0, 0.71, 0.01], [0.56, 0.08, 0.54], COJIN),
        caja([0, 1, -0.32], [0.5, 0.66, 0.02], HIERRO),
        caja([0, 0.285, 0.47], [0.28, 0.03, 0.34], HIERRO),
        caja([0, 0.15, lustrador[2]], [0.34, 0.3, 0.26], BANQUITO),
        caja([-0.42, 0.13, 0.78], [0.2, 0.26, 0.34], 0x5a3a2a),
      ],
    },
    {
      desde: 60,
      piezas: [
        caja([0, 0.4, 0], [0.65, 0.7, 0.6], VERDE),
        caja([0, 0.15, lustrador[2]], [0.34, 0.3, 0.26], BANQUITO),
      ],
    },
  ],
  solidos: [
    { en: [0, 0], radio: 0.45 },
    { en: [-0.1, 0.65], radio: 0.45 },
  ],
};

const mesita: Medida = [-0.5, 0, 0.22];

/** Un butaco para sentarse y otro, a su derecha, con los vasos de maíz. */
const puestoDeMaiz: Modelo = {
  piezas: [
    butaco([0, 0, 0], ALTOS.maiz, 0x6a4f96, 4),
    butaco(mesita, 0.45, 0x3a62a8, 4),
    ...[-0.07, 0.07].flatMap((x) =>
      [-0.07, 0.07].flatMap((z) => {
        const pie: Medida = [mesita[0] + x, 0.45, mesita[2] + z];
        return [
          torno(
            pie,
            [
              [0.026, 0],
              [0.036, 0.09],
            ],
            6,
            BLANCO,
          ),
          torno(
            pie,
            [
              [0.034, 0.085],
              [0, 0.1],
            ],
            6,
            0xe8c04a,
          ),
        ];
      }),
    ),
  ],
  lejos: [
    {
      desde: 15,
      piezas: [
        caja([0, ALTOS.maiz / 2, 0], [0.3, ALTOS.maiz, 0.3], 0x6a4f96),
        caja([mesita[0], 0.225, mesita[2]], [0.3, 0.45, 0.3], 0x3a62a8),
        caja([mesita[0], 0.5, mesita[2]], [0.22, 0.09, 0.22], BLANCO),
      ],
    },
  ],
  solidos: [
    { en: [0, 0], radio: 0.3 },
    { en: [mesita[0], mesita[2]], radio: 0.3 },
  ],
};

const ROJO = 0x8e2f2b;
const TEJADO = 0xa94a42;
const PAPEL = [0xe9e6dc, 0xd9d4c6, 0xc9b9a6, 0xb9c3cc] as const;
const FONDO_DE_CASETA = 0x2b2624;

/** Lámina de cuatro aguas: el alero primero y la cumbrera después. */
const tejadoDeCaseta: Modelo['piezas'][number] = {
  forma: 'lamina',
  filas: [
    [
      [-1.4, 2.12, -0.75],
      [1.4, 2.12, -0.75],
      [1.4, 2.12, 0.9],
      [-1.4, 2.12, 0.9],
      [-1.4, 2.12, -0.75],
    ],
    [
      [-0.65, 2.55, 0],
      [0.65, 2.55, 0],
      [0.65, 2.55, 0.1],
      [-0.65, 2.55, 0.1],
      [-0.65, 2.55, 0],
    ],
  ],
  color: TEJADO,
};
const cuerpoDeCaseta = [
  caja([0, 0.45, 0], [2.3, 0.9, 1.3], ROJO),
  caja([0, 1.52, 0], [2.26, 1.24, 1.26], BLANCO),
  tejadoDeCaseta,
];

/**
 * La caseta de periódicos junto a la Gobernación, blanca y roja. Se ve en una foto propia del 29-12-2026 y
 * Alejandro contó que vende periódicos. Las medidas son estimadas, y los papeles no dicen nada.
 */
const casetaDePeriodicos: Modelo = {
  piezas: [
    ...cuerpoDeCaseta,
    caja([0, 2.55, 0.05], [1.3, 0.03, 0.12], TEJADO),
    // La ventana por donde atiende, con su marco y su repisa.
    caja([0, 1.5, 0.632], [1.3, 0.9, 0.02], FONDO_DE_CASETA),
    ...[-0.67, 0.67].map((x) => caja([x, 1.5, 0.645], [0.07, 1, 0.05], ROJO)),
    ...[1.03, 1.97].map((y) => caja([0, y, 0.645], [1.4, 0.07, 0.05], ROJO)),
    caja([0, 1, 0.75], [1.4, 0.04, 0.24], ROJO),
    ...[-0.45, 0, 0.45].map((x, i) =>
      caja([x, 1.04, 0.76], [0.32, 0.05, 0.2], PAPEL[i % PAPEL.length] ?? BLANCO),
    ),
    // El exhibidor de al lado.
    ...[1.45, 2.05].map((x) =>
      vara(
        [
          [x, 0, 0.1],
          [x, 1.65, -0.1],
        ],
        0.015,
        HIERRO,
        4,
      ),
    ),
    ...[0.27, 0.67, 1.07, 1.45].map((y) =>
      caja([1.75, y, 0.085 - y * 0.12], [0.62, 0.03, 0.05], HIERRO),
    ),
    ...[0.45, 0.85, 1.25].flatMap((y, fila) =>
      [1.6, 1.9].map((x, i) =>
        caja(
          [x, y, 0.1 - y * 0.12],
          [0.26, 0.34, 0.02],
          PAPEL[(fila + i) % PAPEL.length] ?? BLANCO,
        ),
      ),
    ),
  ],
  lejos: [{ desde: 25, piezas: cuerpoDeCaseta }],
  solidos: [
    { en: [-0.6, 0], radio: 0.65 },
    { en: [0, 0], radio: 0.65 },
    { en: [0.6, 0], radio: 0.65 },
    { en: [1.75, 0], radio: 0.3 },
  ],
};

export const modelosDePuestos = {
  ...modelosDeCarros,
  ...modelosDeChuzos,
  'silla-lustrabotas': sillaDeLustrabotas,
  'puesto-maiz': puestoDeMaiz,
  'caseta-periodicos': casetaDePeriodicos,
} satisfies Record<string, Modelo>;
