import type { Medida, Modelo, Pieza } from '@popatown/core';
import { butaco, caja, disco, rueda, sombrilla, torno, vara } from './formas.ts';

/**
 * Los carros de los vendedores, como los que había en el parque el 29 de diciembre de 2026. No llevan
 * marcas ni nombres. Las medidas son estimadas. El frente, hacia +z, es donde se paran los clientes;
 * quien vende va detrás.
 */
const HIERRO = 0x26292b;
const ACERO = 0xa9afb2;
const BLANCO = 0xf0efea;
const ROJO = 0xb8323a;
const AZUL = 0x1f56a8;
const CELESTE = 0x86c3e2;
const AMARILLO = 0xe9bd2c;
const VERDE = 0x4fa35a;
const LIMA = 0x7fbf3a;
const MORADO = 0x5c4d82;
const OBLEA = 0xd8b27c;
const AREQUIPE = 0x8a4f28;
const MORA = 0x6d1f38;
const DE_GAJOS = [AMARILLO, VERDE, ROJO, 0x2f5aa8];

const palo = (x: number, desde: number, hasta: number, z = 0): Pieza =>
  vara(
    [
      [x, desde, z],
      [x, hasta, z],
    ],
    0.018,
    ACERO,
    4,
  );
const frasco = (pie: Medida, radio: number, alto: number, color: number, lados = 7): Pieza =>
  torno(
    pie,
    [
      [radio, 0],
      [radio, alto],
      [0, alto + 0.005],
    ],
    lados,
    color,
  );
const llantas = (x: number, z: number, radio: number, lados: number): Pieza[] =>
  [-x, x].flatMap((a) => [-z, z].map((b) => disco([a, radio, b], radio, 0.025, lados, HIERRO)));

/** Torres de obleas en fila, con sus tarros al lado. */
const obleas = (alto: number, xs: readonly number[], lados: number): Pieza[] =>
  xs.map((x) => frasco([x, alto, 0.12], 0.105, 0.27, OBLEA, lados));

const carroDeObleasAzul: Modelo = {
  piezas: [
    caja([0, 0.56, 0], [1.7, 0.76, 0.68], AZUL),
    caja([0, 0.16, 0], [1.74, 0.05, 0.72], 0x5a3a2a),
    caja([0, 0.95, 0], [1.72, 0.025, 0.7], ACERO),
    ...llantas(0.72, 0.28, 0.07, 8),
    // Una oblea pintada, sin letras.
    disco([-0.12, 0.57, 0.342], 0.25, 0.004, 14, OBLEA),
    disco([-0.12, 0.6, 0.35], 0.14, 0.004, 10, MORA),
    ...obleas(0.965, [-0.28, -0.05, 0.18, 0.41], 9),
    ...[AREQUIPE, BLANCO, MORA].map((color, i) =>
      frasco([-0.74 + i * 0.15, 0.965, 0.14 - (i % 2) * 0.18], 0.06, 0.15, color),
    ),
    palo(0, 0.96, 2.5, -0.1),
    ...sombrilla({
      en: [0, 2.58, -0.1],
      radio: 1.35,
      caida: 0.4,
      faldon: 0.2,
      gajos: 8,
      colores: [MORADO],
    }),
    // La manta que tapa el sol.
    {
      forma: 'lamina',
      filas: [2.05, 1.45, 0.86].map((y): Medida[] => [
        [0.48, y, 0.4],
        [0.7, y, 0.43],
        [0.92, y, 0.4],
      ]),
      color: BLANCO,
    },
  ],
  lejos: [
    {
      desde: 15,
      piezas: [
        caja([0, 0.54, 0], [1.72, 0.84, 0.7], AZUL),
        disco([-0.12, 0.57, 0.355], 0.25, 0.004, 7, OBLEA),
        caja([0.06, 1.1, 0.12], [0.88, 0.27, 0.2], OBLEA),
        caja([-0.6, 1.04, 0.06], [0.42, 0.15, 0.2], AREQUIPE),
        caja([0.7, 1.45, 0.41], [0.44, 1.18, 0.02], BLANCO),
        ...sombrilla({ en: [0, 2.58, -0.1], radio: 1.35, caida: 0.6, gajos: 6, colores: [MORADO] }),
      ],
    },
    {
      desde: 60,
      piezas: [
        caja([0, 0.6, 0], [1.72, 1.1, 0.7], AZUL),
        torno(
          [0, 1.98, -0.1],
          [
            [1.35, 0],
            [0, 0.6],
          ],
          5,
          MORADO,
        ),
      ],
    },
  ],
  solidos: [-0.55, 0, 0.55].map((x) => ({ en: [x, 0], radio: 0.45 })),
};

const carroDeObleasDeAcero: Modelo = {
  piezas: [
    caja([0, 0.6, 0], [1.02, 0.72, 0.6], ACERO),
    caja([0, 0.98, 0], [1.26, 0.04, 0.7], 0xc3c8ca),
    ...[-0.255, 0.255].map((x) => caja([x, 0.6, -0.303], [0.48, 0.64, 0.01], 0x949b9f)),
    ...[-0.03, 0.03].map((x) => caja([x, 0.62, -0.315], [0.02, 0.1, 0.02], HIERRO)),
    ...llantas(0.42, 0.27, 0.12, 9),
    ...obleas(1, [-0.46, -0.22, 0.02], 8),
    ...[AREQUIPE, 0xe6d9b8, MORA, 0x2f6fa8, BLANCO].map((color, i) =>
      frasco([-0.44 + i * 0.2, 1, -0.17], 0.07, 0.12, color),
    ),
    frasco([0.4, 1, 0.12], 0.11, 0.2, 0xd8d3c4),
    palo(0.22, 1, 2.42),
    ...sombrilla({
      en: [0.22, 2.5, 0],
      radio: 1.25,
      caida: 0.5,
      faldon: 0.08,
      gajos: 8,
      colores: [0xdfe3e6, 0xd3d9de],
    }),
  ],
  lejos: [
    {
      desde: 15,
      piezas: [
        caja([0, 0.56, 0], [1.1, 0.88, 0.62], ACERO),
        caja([-0.22, 1.13, 0.1], [0.68, 0.27, 0.2], OBLEA),
        caja([-0.05, 1.06, -0.17], [0.9, 0.12, 0.13], AREQUIPE),
        ...sombrilla({
          en: [0.22, 2.5, 0],
          radio: 1.25,
          caida: 0.55,
          gajos: 6,
          colores: [0xdfe3e6],
        }),
      ],
    },
    {
      desde: 60,
      piezas: [
        caja([0, 0.6, 0], [1.1, 1.1, 0.62], ACERO),
        torno(
          [0.22, 1.95, 0],
          [
            [1.25, 0],
            [0, 0.55],
          ],
          5,
          0xdfe3e6,
        ),
      ],
    },
  ],
  solidos: [-0.3, 0.3].map((x) => ({ en: [x, 0], radio: 0.45 })),
};

const ruedaDeBicicleta = (en: Medida, lados: number): Pieza[] => [
  disco(en, 0.29, 0.02, lados, HIERRO),
  disco(en, 0.235, 0.022, lados, 0x5d6367),
  disco(en, 0.05, 0.035, 6, HIERRO),
];

/** Quien vende se para detrás, a 0,62 m del centro, y gira la rueda con la mano derecha. */
const tricicloDeRaspados: Modelo = {
  piezas: [
    caja([0.1, 0.66, 0], [1, 0.56, 0.6], CELESTE),
    caja([0.1, 0.95, 0], [1.04, 0.025, 0.64], ACERO),
    ...ruedaDeBicicleta([0.32, 0.29, 0.35], 14),
    ...ruedaDeBicicleta([0.32, 0.29, -0.35], 14),
    ...ruedaDeBicicleta([-1.05, 0.29, 0], 14),
    // El marco de la bicicleta, el sillín y el manubrio.
    ...(
      [
        [
          [0.1, 0.34, 0],
          [-0.55, 0.3, 0],
          [-1.05, 0.29, 0],
        ],
        [
          [-0.55, 0.3, 0],
          [-0.72, 0.82, 0],
          [-1.05, 0.29, 0],
        ],
      ] satisfies Medida[][]
    ).map((puntos) => vara(puntos, 0.024, AMARILLO)),
    caja([-0.74, 0.86, 0], [0.24, 0.06, 0.14], HIERRO),
    vara(
      [
        [-0.46, 0.93, -0.26],
        [-0.46, 0.93, 0.26],
      ],
      0.016,
      ACERO,
      4,
    ),
    // La máquina que raspa el hielo.
    ...[-0.1, 0.06].flatMap((x) =>
      [-0.22, -0.02].map((z) =>
        vara(
          [
            [x, 0.96, z],
            [x, 1.24, z],
          ],
          0.012,
          0x2f78b8,
          4,
        ),
      ),
    ),
    caja([-0.02, 1.3, -0.12], [0.18, 0.2, 0.24], 0x2f78b8),
    frasco([-0.02, 1.4, -0.12], 0.09, 0.12, AMARILLO, 8),
    torno(
      [-0.02, 0.97, -0.12],
      [
        [0.08, 0],
        [0.13, 0.09],
      ],
      9,
      ROJO,
    ),
    // Un aro abierto con sus radios.
    vara(
      Array.from({ length: 13 }, (_, i): Medida => {
        const angulo = (i * Math.PI) / 6;
        return [-0.2, 1.17 + Math.sin(angulo) * 0.21, -0.16 + Math.cos(angulo) * 0.21];
      }),
      0.022,
      AMARILLO,
      4,
    ),
    ...[0, 1, 2].map((i) => {
      const angulo = (i * Math.PI) / 3;
      const [y, z] = [Math.sin(angulo) * 0.2, Math.cos(angulo) * 0.2];
      return vara(
        [
          [-0.2, 1.17 - y, -0.16 - z],
          [-0.2, 1.17 + y, -0.16 + z],
        ],
        0.014,
        AMARILLO,
        4,
      );
    }),
    ...[ROJO, 0xd9601f, MORA].map((color, i) =>
      frasco([0.24 + i * 0.14, 0.965, 0.14], 0.055, 0.22, color, 8),
    ),
    caja([0.46, 1.05, -0.14], [0.22, 0.17, 0.2], 0xcfe0e4),
    palo(0.2, 0.96, 2.42),
    ...sombrilla({ en: [0.2, 2.5, 0], radio: 1.1, caida: 0.42, gajos: 8, colores: DE_GAJOS }),
  ],
  lejos: [
    {
      desde: 15,
      piezas: [
        caja([0.1, 0.66, 0], [1.02, 0.6, 0.62], CELESTE),
        ...(
          [
            [0.32, 0.29, 0.35],
            [0.32, 0.29, -0.35],
            [-1.05, 0.29, 0],
          ] satisfies Medida[]
        ).map((en) => disco(en, 0.29, 0.02, 7, HIERRO)),
        vara(
          [
            [0.1, 0.34, 0],
            [-0.72, 0.84, 0],
            [-1.05, 0.29, 0],
          ],
          0.024,
          AMARILLO,
          3,
        ),
        caja([-0.02, 1.2, -0.12], [0.18, 0.46, 0.22], 0x2f78b8),
        rueda([-0.2, 1.17, -0.16], 0.23, 7, AMARILLO),
        caja([0.38, 1.08, 0.14], [0.4, 0.22, 0.1], ROJO),
        ...sombrilla({ en: [0.2, 2.5, 0], radio: 1.1, caida: 0.42, gajos: 8, colores: DE_GAJOS }),
      ],
    },
    {
      desde: 60,
      piezas: [
        caja([0, 0.6, 0], [1.2, 0.8, 0.62], CELESTE),
        ...sombrilla({ en: [0.2, 2.5, 0], radio: 1.1, caida: 0.42, gajos: 4, colores: DE_GAJOS }),
      ],
    },
  ],
  solidos: [
    { en: [-0.9, 0], radio: 0.4 },
    { en: [-0.25, 0], radio: 0.42 },
    { en: [0.3, 0], radio: 0.45 },
  ],
};

const carroVerde: Modelo = {
  piezas: [
    caja([0, 0.56, 0], [0.92, 0.62, 0.56], LIMA),
    caja([0.21, 0.56, 0.283], [0.42, 0.5, 0.01], BLANCO),
    // Un reloj de arena verde sobre el blanco.
    ...[1, -1].map(
      (lado): Pieza => ({
        forma: 'lamina',
        filas: [
          [
            [0.02, 0.56 + lado * 0.24, 0.291],
            [0.4, 0.56 + lado * 0.24, 0.291],
          ],
          [
            [0.2, 0.56, 0.291],
            [0.22, 0.56, 0.291],
          ],
        ],
        color: 0x1f6b52,
      }),
    ),
    caja([0, 0.885, 0], [0.96, 0.03, 0.6], ACERO),
    ...llantas(0.36, 0.24, 0.1, 9),
    ...[ROJO, 0xe08a2e, AMARILLO].map((color, i) =>
      frasco([-0.3 + i * 0.2, 0.9, 0.08], 0.075, 0.26, color, 8),
    ),
    caja([0.32, 0.98, 0.02], [0.18, 0.16, 0.2], BLANCO),
    palo(0.1, 0.9, 2.3, -0.12),
    ...sombrilla({
      en: [0.1, 2.38, -0.12],
      radio: 1,
      caida: 0.38,
      gajos: 8,
      colores: [ROJO, 0x2f5aa8, AMARILLO, VERDE],
    }),
  ],
  lejos: [
    {
      desde: 15,
      piezas: [
        caja([0, 0.5, 0], [0.94, 0.8, 0.58], LIMA),
        caja([0.21, 0.56, 0.295], [0.42, 0.5, 0.01], BLANCO),
        caja([-0.1, 1.03, 0.08], [0.56, 0.26, 0.14], ROJO),
        ...sombrilla({
          en: [0.1, 2.38, -0.12],
          radio: 1,
          caida: 0.38,
          gajos: 8,
          colores: [ROJO, 0x2f5aa8, AMARILLO, VERDE],
        }),
      ],
    },
    {
      desde: 60,
      piezas: [
        caja([0, 0.55, 0], [0.94, 0.95, 0.58], LIMA),
        ...sombrilla({
          en: [0.1, 2.38, -0.12],
          radio: 1,
          caida: 0.38,
          gajos: 4,
          colores: [ROJO, 0x2f5aa8, AMARILLO, VERDE],
        }),
      ],
    },
  ],
  solidos: [-0.25, 0.25].map((x) => ({ en: [x, 0], radio: 0.42 })),
};

const DULCES = [0xe8c04a, 0xd6603a, 0x8a4f28, 0xe07a86, VERDE, BLANCO, 0xb8323a, 0xe6d9b8];

/** Mesa larga con bandejas inclinadas hacia el cliente y techo de lona. */
const puestoDeDulces: Modelo = {
  piezas: [
    caja([0, 0.4, 0], [1.9, 0.78, 0.8], ROJO),
    caja([0, 0.8, 0], [1.94, 0.03, 0.84], BLANCO),
    ...DULCES.flatMap((color, i): Pieza[] => {
      const x = -0.72 + (i % 4) * 0.48;
      const fila = Math.floor(i / 4);
      const [y, z] = [0.87 + fila * 0.13, 0.2 - fila * 0.4];
      return [
        caja([x, y, z], [0.44, 0.1 + fila * 0.16, 0.36], 0x9a6b42),
        caja([x, y + 0.075 + fila * 0.08, z], [0.38, 0.06, 0.3], color),
      ];
    }),
    ...[-0.9, 0.9].flatMap((x) => [palo(x, 0.8, 2.1, 0.36), palo(x, 0.8, 2.3, -0.36)]),
    {
      forma: 'lamina',
      filas: [
        [-0.5, 2.36],
        [0.5, 2.12],
        [0.52, 1.96],
      ].map(([z = 0, y = 0]) => [-1.05, 0, 1.05].map((x): Medida => [x, y, z])),
      color: 0xc23b34,
    },
  ],
  lejos: [
    {
      desde: 15,
      piezas: [
        caja([0, 0.4, 0], [1.9, 0.8, 0.8], ROJO),
        ...[AMARILLO, 0x8a4f28, 0xe07a86].map((color, i) =>
          caja([-0.6 + i * 0.6, 0.92, 0], [0.55, 0.24, 0.7], color),
        ),
        caja([0, 2.2, 0], [2.1, 0.06, 1], 0xc23b34),
      ],
    },
  ],
  solidos: [-0.6, 0, 0.6].map((x) => ({ en: [x, 0], radio: 0.52 })),
};

/** Una mesita con mercancía bajo una sombrilla: la forma se repite y cambian los colores. */
const puestoDeSombrilla = (
  tela: readonly number[],
  mantel: number,
  mercancia: readonly number[],
): Modelo => {
  const techo = (gajos: number) =>
    sombrilla({
      en: [0, 2.35, -0.05],
      radio: 1.15,
      caida: 0.4,
      gajos,
      colores: tela,
    });
  return {
    piezas: [
      caja([0, 0.62, 0], [1.1, 0.24, 0.6], mantel),
      ...[-0.48, 0.48].flatMap((x) =>
        [-0.24, 0.24].map((z) => caja([x, 0.25, z], [0.05, 0.5, 0.05], 0x6b4a32)),
      ),
      caja([0, 0.2, 0], [0.94, 0.03, 0.5], 0x6b4a32),
      ...[-0.28, 0.2].map((x) => caja([x, 0.33, 0], [0.38, 0.24, 0.36], 0x9a6b42)),
      ...mercancia.map((color, i) =>
        caja([-0.41 + (i % 4) * 0.27, 0.8, i < 4 ? 0.14 : -0.14], [0.22, 0.12, 0.22], color),
      ),
      palo(0, 0.74, 2.3, -0.05),
      ...techo(8),
    ],
    lejos: [
      {
        desde: 15,
        piezas: [
          caja([0, 0.45, 0], [1.05, 0.6, 0.56], mantel),
          caja([0, 0.8, 0], [1, 0.12, 0.5], mercancia[0] ?? mantel),
          ...techo(8),
        ],
      },
      { desde: 60, piezas: [caja([0, 0.45, 0], [1.05, 0.8, 0.56], mantel), ...techo(4)] },
    ],
    solidos: [-0.3, 0.3].map((x) => ({ en: [x, 0], radio: 0.42 })),
  };
};

/** Alto del butaco, en metros. */
export const ALTO_BUTACO = 0.4;
const butacoPlastico = (color: number): Modelo => ({
  piezas: [
    caja([0, ALTO_BUTACO - 0.02, 0], [0.3, 0.04, 0.3], color),
    ...[-0.13, 0.13].flatMap((x) =>
      [-0.13, 0.13].map((z) =>
        vara(
          [
            [x, ALTO_BUTACO - 0.03, z],
            [x * 1.35, 0, z * 1.35],
          ],
          0.03,
          color,
          4,
        ),
      ),
    ),
    ...[-0.155, 0.155].map((z) => caja([0, 0.15, z], [0.28, 0.05, 0.02], color)),
  ],
  lejos: [{ desde: 15, piezas: [butaco([0, 0, 0], ALTO_BUTACO, color, 4)] }],
  solidos: [{ en: [0, 0], radio: 0.25 }],
});

/** Lo empuja quien vende: el pie es donde va parado y la manija queda a 1 m del piso y 0,42 m adelante. */
const carritoDeTinto: Modelo = {
  piezas: [
    // Bandeja de los termos y marco.
    caja([0, 0.46, 0.94], [0.5, 0.1, 0.86], BLANCO),
    ...[-0.23, 0.23].flatMap((x) =>
      [0.53, 1.35].map((z) => caja([x, 0.72, z], [0.03, 0.44, 0.03], BLANCO)),
    ),
    ...[0.62, 0.78, 0.94, 1.1, 1.26].flatMap((z) =>
      [-0.12, 0.12].flatMap((x) => [
        frasco([x, 0.51, z], 0.065, 0.24, ACERO, 7),
        frasco([x, 0.75, z], 0.055, 0.07, HIERRO, 6),
      ]),
    ),
    // La vitrina: marco blanco, panes adentro y vidrio claro a los lados.
    caja([0, 0.95, 0.94], [0.52, 0.03, 0.88], BLANCO),
    ...[0xd9a55c, 0xc98a45, 0xe0b878, 0xc07a3a].map((color, i) =>
      caja([0, 1.01, 0.62 + i * 0.21], [0.4, 0.08, 0.17], color),
    ),
    ...[-0.25, 0.25].flatMap((x) =>
      [0.51, 0.8, 1.08, 1.37].map((z) => caja([x, 1.09, z], [0.02, 0.26, 0.02], BLANCO)),
    ),
    caja([0, 1.225, 0.94], [0.52, 0.02, 0.88], 0xdfeaec),
    ...[-0.2, 0.2].map((x) =>
      vara(
        [
          [x, 0.97, 0.52],
          [x, 1, 0.42],
        ],
        0.014,
        BLANCO,
        4,
      ),
    ),
    vara(
      [
        [-0.25, 1, 0.42],
        [0.25, 1, 0.42],
      ],
      0.016,
      BLANCO,
      5,
    ),
    ...[-0.31, 0.31].flatMap((x) => [
      rueda([x, 0.26, 0.72], 0.26, 14, HIERRO),
      rueda([x * 1.015, 0.26, 0.72], 0.215, 12, 0x5d6367),
      rueda([x * 1.03, 0.26, 0.72], 0.04, 6, HIERRO),
    ]),
    rueda([0, 0.12, 1.24], 0.12, 10, HIERRO),
    caja([0, 0.32, 1.24], [0.06, 0.2, 0.06], BLANCO),
  ],
};

export const modelosDeCarros = {
  'obleas-azul': carroDeObleasAzul,
  'obleas-acero': carroDeObleasDeAcero,
  'triciclo-raspados': tricicloDeRaspados,
  'carro-verde': carroVerde,
  'puesto-dulces': puestoDeDulces,
  'puesto-rojo': puestoDeSombrilla([0xc8343f], 0x35557f, DULCES),
  'puesto-azul': puestoDeSombrilla([0x2f4f8f, 0x284680], 0xd8d3c4, [
    ROJO,
    AMARILLO,
    VERDE,
    0xe08a2e,
    MORA,
    LIMA,
    ROJO,
    AMARILLO,
  ]),
  'puesto-verde': puestoDeSombrilla([0x2f8a55], ROJO, [
    BLANCO,
    0x35557f,
    0xe07a86,
    HIERRO,
    0x3f9aa0,
    AMARILLO,
    MORADO,
    BLANCO,
  ]),
  'puesto-gajos': puestoDeSombrilla(DE_GAJOS, BLANCO, [LIMA, 0xe08a2e, AMARILLO, ROJO]),
  'butaco-gris': butacoPlastico(0x4d5a66),
  'butaco-blanco': butacoPlastico(0xd9d3c5),
  'carrito-tinto': carritoDeTinto,
} satisfies Record<string, Modelo>;
