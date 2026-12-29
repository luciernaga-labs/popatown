import type { Medida, Modelo, Pieza } from '@popatown/core';

/**
 * Los puestos móviles del parque, según fotos de 2016 y 2022 y una nota de abril de 2026. Medidas y
 * colores son estimados.
 */
const caja = (centro: Medida, medidas: Medida, color: number): Pieza => ({
  forma: 'caja',
  centro,
  medidas,
  color,
});
const torno = (
  pie: Medida,
  perfil: readonly (readonly [radio: number, y: number])[],
  lados: number,
  color: number,
): Pieza => ({ forma: 'torno', pie, perfil, lados, color });
const vara = (puntos: readonly Medida[], radio: number, color: number, lados = 5): Pieza => ({
  forma: 'tubo',
  puntos: puntos.map((en) => [en, radio]),
  lados,
  color,
});
/** Una rueda con el eje a lo ancho del puesto. */
const rueda = ([x, y, z]: Medida, radio: number, lados: number, color: number): Pieza => ({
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

const AZUL = 0x2f6fa8;
const HIERRO = 0x26292b;
const LAMINA = 0x9aa0a2;
const ROJO = 0xb8323a;
const NARANJA = 0xe08a2e;
const BLANCO = 0xf0efea;

const sombrilla = (lados: number): Pieza =>
  torno(
    [0.5, 0, 0],
    [
      [0.02, 2.38],
      [0.9, 2.08],
      [0.9, 2.1],
      [0, 2.45],
    ],
    lados,
    AZUL,
  );

/** Quien vende se para detrás, a 0,62 m del centro, y gira la rueda con la mano derecha. */
const carroDeRaspados: Modelo = {
  piezas: [
    caja([0, 0.62, 0], [1.3, 0.56, 0.65], AZUL),
    caja([0, 0.925, 0], [1.36, 0.05, 0.71], LAMINA),
    ...[-0.5, 0.5].flatMap((x) => [
      rueda([x, 0.24, 0.34], 0.24, 12, HIERRO),
      vara(
        [
          [x, 0, -0.28],
          [x, 0.35, -0.28],
        ],
        0.025,
        HIERRO,
        4,
      ),
    ]),
    // La máquina que raspa el hielo.
    caja([-0.02, 1.13, -0.12], [0.2, 0.36, 0.24], LAMINA),
    torno(
      [-0.02, 1.31, -0.12],
      [
        [0.09, 0],
        [0.12, 0.14],
      ],
      8,
      0xd8e6ea,
    ),
    rueda([-0.2, 1.17, -0.16], 0.25, 14, ROJO),
    rueda([-0.23, 1.17, -0.16], 0.05, 8, HIERRO),
    ...[ROJO, NARANJA, ROJO].map((color, i) =>
      torno(
        [0.2 + i * 0.13, 0.95, 0.16],
        [
          [0.05, 0],
          [0.05, 0.17],
          [0.018, 0.23],
          [0.018, 0.27],
          [0, 0.28],
        ],
        8,
        color,
      ),
    ),
    ...[0, 1].map((i) =>
      torno(
        [-0.42 + i * 0.12, 0.95, 0.18],
        [
          [0.03, 0],
          [0.042, 0.11],
        ],
        7,
        BLANCO,
      ),
    ),
    vara(
      [
        [0.5, 0.95, 0],
        [0.5, 2.42, 0],
      ],
      0.018,
      BLANCO,
    ),
    sombrilla(10),
  ],
  lejos: [
    {
      desde: 15,
      piezas: [
        caja([0, 0.63, 0], [1.3, 0.64, 0.65], AZUL),
        rueda([-0.5, 0.24, 0.34], 0.24, 6, HIERRO),
        rueda([0.5, 0.24, 0.34], 0.24, 6, HIERRO),
        caja([-0.02, 1.15, -0.12], [0.2, 0.4, 0.24], LAMINA),
        rueda([-0.2, 1.17, -0.16], 0.25, 8, ROJO),
        caja([0.33, 1.06, 0.16], [0.36, 0.22, 0.1], ROJO),
        vara(
          [
            [0.5, 0.95, 0],
            [0.5, 2.42, 0],
          ],
          0.02,
          BLANCO,
          3,
        ),
        sombrilla(6),
      ],
    },
    { desde: 60, piezas: [caja([0, 0.5, 0], [1.3, 0.95, 0.65], AZUL), sombrilla(5)] },
  ],
  solidos: [-0.4, 0, 0.4].map((x) => ({ en: [x, 0], radio: 0.42 })),
};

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

const butaco = ([x, , z]: Medida, alto: number, color: number, lados: number) =>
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

export const modelosDePuestos = {
  'carro-raspados': carroDeRaspados,
  'silla-lustrabotas': sillaDeLustrabotas,
  'puesto-maiz': puestoDeMaiz,
} satisfies Record<string, Modelo>;
