import type { Medida, Modelo, Objeto, Pieza } from '@popatown/core';
import { HIERRO } from '../fachadas/colores.ts';
import {
  ALTO,
  AZUL_NOCHE,
  BLANCO,
  CORREDOR,
  enElHotel,
  FRENTE,
  PASO,
  PATIO,
  ROJO,
  ROJO_OSCURO,
  ROSADO,
} from '../fachadas/convento-planta.ts';
import { caja, torno } from './formas.ts';

// El claustro y el antejardín del Hotel Dann Monasterio. El claustro se vio en fotos de Bernard Gagnon (19-01-2020),
// Burkhard Mücke (14-01-2020) y FotoyennybejaranoHotelMonasterio (30-12-2022); el antejardín, en las del primero.
// Las medidas y el puesto de cada cosa son estimados.

const RUMBO = { norte: 18.8, oriente: 108.8, sur: 198.8, occidente: 288.8 } as const;

// --- El claustro: un arco de dos pisos que se repite ---

const PISO_ALTO = 3.6;
const RADIO = (PASO - 0.5) / 2;
const GRUESO = 0.36;
const [ORILLA, NACE_ABAJO, NACE_ARRIBA] = [-PASO / 2, 2.15, 5.25];
const PENDIENTE = 0.42;
/** El mismo del techo de la ciudad. */
const TEJA = 0x8c6350;
/** Queda un poco por debajo del alero del edificio, para que no se confundan. */
const tejaEn = (z: number) => ALTO - PENDIENTE * (CORREDOR + z) - 0.03;
const BAJO_LA_TEJA = tejaEn(0) - 0.05;

/** El muro sobre un arco, con su canto. Se ve por los dos lados. */
const sobreElArco = (nace: number, tope: number, tramos: number): Pieza[] => {
  const curva = Array.from({ length: tramos + 1 }, (_, i) => {
    const giro = Math.PI * (1 - i / tramos);
    return [Math.cos(giro) * RADIO, nace + Math.sin(giro) * RADIO] as const;
  });
  const borde = [[ORILLA, nace], ...curva, [-ORILLA, nace]] as const;
  const fila = (z: number): Medida[] => borde.map(([x, y]) => [x, y, z]);
  return [
    { forma: 'lamina', filas: [fila(0), borde.map(([x]) => [x, tope, 0])], color: ROSADO },
    { forma: 'lamina', filas: [fila(0), fila(-GRUESO)], color: ROSADO },
  ];
};
const techo: Pieza = {
  forma: 'casco',
  cortes: [-PASO / 2, PASO / 2].map((x): Medida[] => [
    [x, tejaEn(-1.6) - 0.1, -1.6],
    [x, tejaEn(0.55) - 0.1, 0.55],
    [x, tejaEn(0.55), 0.55],
    [x, tejaEn(-1.6), -1.6],
  ]),
  color: TEJA,
};
const cuerpo = (tramos: number): Pieza[] => [
  ...[
    [0, NACE_ABAJO],
    [PISO_ALTO, NACE_ARRIBA],
  ].map(([pie = 0, tope = 0]) =>
    caja([ORILLA, (pie + tope) / 2, -GRUESO / 2], [0.5, tope - pie, GRUESO], ROSADO),
  ),
  ...sobreElArco(NACE_ABAJO, PISO_ALTO, tramos),
  ...sobreElArco(NACE_ARRIBA, BAJO_LA_TEJA, tramos),
  caja([0, PISO_ALTO - 0.1, -CORREDOR / 2], [PASO, 0.16, CORREDOR], BLANCO),
  techo,
];
const pilastras = [
  caja([ORILLA, 1.7, 0.03], [0.26, 3.4, 0.1], BLANCO),
  caja([ORILLA, 5.1, 0.03], [0.26, 3, 0.1], BLANCO),
  caja([0, PISO_ALTO - 0.05, 0.07], [PASO, 0.26, 0.16], BLANCO),
];
const pasamanos = caja([0, PISO_ALTO + 0.95, -0.16], [RADIO * 2, 0.06, 0.06], AZUL_NOCHE);

const arcoDelClaustro: Modelo = {
  piezas: [
    ...cuerpo(8),
    ...pilastras,
    caja([ORILLA, NACE_ABAJO, 0.02], [0.6, 0.1, 0.14], BLANCO),
    caja([ORILLA, NACE_ARRIBA, 0.02], [0.6, 0.1, 0.14], BLANCO),
    pasamanos,
    caja([0, PISO_ALTO + 0.12, -0.16], [RADIO * 2, 0.05, 0.05], AZUL_NOCHE),
    ...Array.from({ length: 11 }, (_, i) =>
      caja(
        [((i + 1) / 12 - 0.5) * RADIO * 2, PISO_ALTO + 0.53, -0.16],
        [0.025, 0.82, 0.025],
        AZUL_NOCHE,
      ),
    ),
    // Los canes del alero.
    ...[-0.86, -0.29, 0.29, 0.86].map((x) =>
      caja([x, tejaEn(0.25) - 0.17, 0.22], [0.1, 0.12, 0.5], ROJO),
    ),
    // El farol del pilar.
    caja([ORILLA, 2.72, 0.16], [0.04, 0.04, 0.2], HIERRO),
    torno(
      [ORILLA, 2.32, 0.26],
      [
        [0.06, 0],
        [0.11, 0.26],
        [0.02, 0.38],
      ],
      4,
      HIERRO,
    ),
  ],
  lejos: [
    { desde: 28, piezas: [...cuerpo(6), ...pilastras, pasamanos] },
    { desde: 55, piezas: cuerpo(4) },
  ],
  solidos: [{ en: [ORILLA, -GRUESO / 2], radio: 0.3 }],
};

/** Lo que va donde se encuentran dos corredores: el piso de arriba y las dos aguas del techo. */
const esquina: Modelo = {
  piezas: [
    caja([-CORREDOR / 2, PISO_ALTO - 0.1, -CORREDOR / 2], [CORREDOR, 0.16, CORREDOR], BLANCO),
    // Cada agua es un triángulo: el punto de la mitad completa la fila.
    ...(
      [
        [0, -CORREDOR],
        [-CORREDOR, 0],
      ] as const
    ).map(([x, z]): Pieza => {
      const alto = tejaEn(-CORREDOR);
      return {
        forma: 'lamina',
        filas: [
          [
            [-CORREDOR, alto, -CORREDOR],
            [(x - CORREDOR) / 2, alto, (z - CORREDOR) / 2],
          ],
          [
            [0, tejaEn(0), 0],
            [x, alto, z],
          ],
        ],
        color: TEJA,
      };
    }),
  ],
};

/** Las puertas rojas de los cuartos, en los dos pisos. Van contra el muro del corredor. */
const puertas: Modelo = {
  piezas: [0, PISO_ALTO].flatMap((pie) => [
    caja([0, pie + 1.18, 0.02], [1.3, 2.36, 0.06], BLANCO),
    caja([0, pie + 1.1, 0.05], [1, 2.2, 0.06], ROJO),
    caja([0, pie + 1.1, 0.09], [0.04, 2.2, 0.02], ROJO_OSCURO),
  ]),
};

const { sur, norte, occidente, oriente } = PATIO;
const LADOS = [
  {
    lado: 'sur',
    cuantos: 10,
    giro: RUMBO.norte,
    en: (i: number, h: number) => enElHotel(sur - h, oriente - i),
  },
  {
    lado: 'occidente',
    cuantos: 11,
    giro: RUMBO.oriente,
    en: (i: number, h: number) => enElHotel(sur + i, occidente - h),
  },
  {
    lado: 'norte',
    cuantos: 10,
    giro: RUMBO.sur,
    en: (i: number, h: number) => enElHotel(norte + h, occidente + i),
  },
  {
    lado: 'oriente',
    cuantos: 11,
    giro: RUMBO.occidente,
    en: (i: number, h: number) => enElHotel(norte - i, oriente + h),
  },
] as const;
/** El arco del lado sur por donde se entra. */
const ENTRADA = 5;

const claustro: readonly Objeto[] = LADOS.flatMap(({ lado, cuantos, giro, en }) => [
  { id: `esquina-del-claustro-${lado}`, modelo: 'esquina-del-claustro', en: en(0, 0), giro },
  ...Array.from({ length: cuantos }, (_, i) => ({
    id: `arco-del-claustro-${lado}-${i + 1}`,
    modelo: 'arco-del-claustro',
    en: en((i + 0.5) * PASO, 0),
    giro,
  })),
  ...Array.from({ length: cuantos }, (_, i) => i)
    .filter((i) => i % 2 === 1 && (lado !== 'sur' || i !== ENTRADA))
    .map((i) => ({
      id: `puertas-del-claustro-${lado}-${i + 1}`,
      modelo: 'puertas-del-claustro',
      en: en((i + 0.5) * PASO, CORREDOR - 0.02),
      giro,
    })),
]);

// --- El patio ---

const PIEDRA = 0xa39d92;
const PIEDRA_VIEJA = 0x8d8878;
const AGUA = 0x6f8a90;
const HOJAS = 0x4a6a35;
const disco = (y: number, radio: number, lados: number): Pieza =>
  torno(
    [0, y, 0],
    [
      [radio, 0],
      [0, 0.02],
    ],
    lados,
    AGUA,
  );
const fuente: Modelo = {
  piezas: [
    torno(
      [0, 0, 0],
      [
        [1.75, 0],
        [1.75, 0.5],
        [1.85, 0.52],
        [1.85, 0.62],
        [1.55, 0.62],
        [1.55, 0.42],
        [0, 0.42],
      ],
      14,
      PIEDRA,
    ),
    disco(0.5, 1.56, 14),
    torno(
      [0, 0.4, 0],
      [
        [0.4, 0],
        [0.22, 0.2],
        [0.18, 0.6],
        [0.35, 0.75],
        [0.85, 0.95],
        [0.85, 1.02],
        [0.2, 0.98],
        [0.13, 1.4],
        [0.45, 1.6],
        [0.45, 1.66],
        [0.08, 1.62],
        [0.1, 1.85],
        [0, 1.95],
      ],
      10,
      PIEDRA_VIEJA,
    ),
  ],
  solidos: [{ en: [0, 0], radio: 1.85 }],
};
const arbusto: Modelo = {
  piezas: [
    torno(
      [0, 0, 0],
      [
        [0.28, 0],
        [0.46, 0.24],
        [0.42, 0.5],
        [0.24, 0.68],
        [0, 0.74],
      ],
      7,
      HOJAS,
    ),
  ],
  solidos: [{ en: [0, 0], radio: 0.42 }],
};

/** Donde se cruzan los caminos del patio, sobre el eje de la puerta. */
export const CENTRO = { norte: (sur + norte) / 2, oriente: 0.6 };
/** Los cuatro jardines, de sur a norte y de occidente a oriente. */
export const JARDINES = ([-1, 1] as const).flatMap((alNorte) =>
  ([-1, 1] as const).map((alOriente) => {
    const lados = [
      CENTRO.norte + alNorte * 2.6,
      alNorte < 0 ? sur + 2 : norte - 2,
      CENTRO.oriente + alOriente * 2.6,
      alOriente < 0 ? occidente + 2 : oriente - 2,
    ] as const;
    return {
      norte: [Math.min(lados[0], lados[1]), Math.max(lados[0], lados[1])] as const,
      oriente: [Math.min(lados[2], lados[3]), Math.max(lados[2], lados[3])] as const,
    };
  }),
);
const arbustos: readonly Objeto[] = JARDINES.flatMap((jardin, i) =>
  [0.14, 0.5, 0.86].flatMap((n) =>
    [0.2, 0.8].map((o) => ({
      id: `arbusto-del-claustro-${i + 1}-${n}-${o}`,
      modelo: 'arbusto-del-claustro',
      en: enElHotel(
        jardin.norte[0] + n * (jardin.norte[1] - jardin.norte[0]),
        jardin.oriente[0] + o * (jardin.oriente[1] - jardin.oriente[0]),
      ),
    })),
  ),
);

// --- El antejardín ---

/** Blancas y bajas, como en un video de Alejandro (31-12-2026). */
const matera: Modelo = {
  piezas: [
    torno(
      [0, 0, 0],
      [
        [0.24, 0],
        [0.42, 0.16],
        [0.44, 0.34],
        [0.36, 0.44],
        [0, 0.4],
      ],
      8,
      0xe9e5da,
    ),
    ...Array.from({ length: 7 }, (_, i): Pieza => {
      const giro = (i / 7) * Math.PI * 2;
      const [dx, dz] = [Math.cos(giro), Math.sin(giro)];
      return {
        forma: 'lamina',
        filas: (
          [
            [0, 0.4, 0.03],
            [0.4, 1.1, 0.13],
            [0.85, 0.95, 0.02],
          ] as const
        ).map(([lejos, y, medio]): Medida[] => [
          [dx * lejos - dz * medio, y, dz * lejos + dx * medio],
          [dx * lejos + dz * medio, y, dz * lejos - dx * medio],
        ]),
        color: 0x4f6b35,
      };
    }),
  ],
  solidos: [{ en: [0, 0], radio: 0.42 }],
};
const banco: Modelo = {
  piezas: [caja([0, 0.24, 0], [0.55, 0.48, 0.55], BLANCO)],
  solidos: [{ en: [0, 0], radio: 0.36 }],
};
const VIDRIO = [2.62, 3] as const;
const farol: Modelo = {
  piezas: [
    torno(
      [0, 0, 0],
      [
        [0.16, 0],
        [0.16, 0.25],
        [0.07, 0.4],
        [0.05, 2.45],
        [0.12, 2.55],
        [0.12, 2.62],
        [0, 2.62],
      ],
      6,
      HIERRO,
    ),
    torno(
      [0, VIDRIO[1], 0],
      [
        [0.22, 0],
        [0.05, 0.18],
        [0, 0.3],
      ],
      6,
      HIERRO,
    ),
  ],
  solidos: [{ en: [0, 0], radio: 0.2 }],
};
/** Va aparte porque es lo único que brilla de noche. */
const vidrio: Modelo = {
  piezas: [
    torno(
      [0, VIDRIO[0], 0],
      [
        [0.11, 0],
        [0.18, VIDRIO[1] - VIDRIO[0]],
      ],
      6,
      0xe8e0c8,
    ),
  ],
  brillo: 0.9,
  focos: [
    {
      grupo: 'parque',
      radio: 9,
      fuerza: 0.7,
      lampara: { altura: (VIDRIO[0] + VIDRIO[1]) / 2, radio: 0.17 },
    },
  ],
};

export const modelosDelHotel: Readonly<Record<string, Modelo>> = {
  'arco-del-claustro': arcoDelClaustro,
  'esquina-del-claustro': esquina,
  'puertas-del-claustro': puertas,
  'fuente-del-claustro': fuente,
  'arbusto-del-claustro': arbusto,
  'matera-del-hotel': matera,
  'banco-del-hotel': banco,
  'farol-del-hotel': farol,
  'vidrio-del-hotel': vidrio,
};

const enLosDos = (puestos: readonly number[]) => puestos.flatMap((x) => [-x, x]);
const poner = (
  modelo: string,
  metrosAlNorte: number,
  puestos: readonly number[],
): readonly Objeto[] =>
  puestos.map((x) => ({
    id: `${modelo}-${x}`,
    modelo,
    en: enElHotel(metrosAlNorte, x),
    giro: RUMBO.sur,
  }));

export const objetosDelHotel: readonly Objeto[] = [
  ...claustro,
  {
    id: 'fuente-del-claustro',
    modelo: 'fuente-del-claustro',
    en: enElHotel(CENTRO.norte, CENTRO.oriente),
  },
  ...arbustos,
  ...poner('matera-del-hotel', FRENTE - 0.75, enLosDos([4.7, 7.28, 10.36, 13.44, 16.52])),
  ...poner('banco-del-hotel', FRENTE - 3.4, enLosDos([5.6, 8.8, 12])),
  ...poner('farol-del-hotel', FRENTE - 4.6, enLosDos([3, 11])),
  ...poner('vidrio-del-hotel', FRENTE - 4.6, enLosDos([3, 11])),
];
