import type { Medida, Modelo, Objeto, Pieza } from '@popatown/core';
import { HIERRO } from '../fachadas/colores.ts';
import { enPlanta } from '../fachadas/loteria.ts';
import { enElMapa } from '../fachadas/lotes-del-molino.ts';
import { enLaReja, FIN_DE_LA_REJA, PORTON } from '../suelo/loteria.ts';
import { arbol } from './arboleda.ts';
import { caja, torno } from './formas.ts';

// La reja, las palmas y lo demás del lote de la Lotería del Cauca, vistos en las fotos de Mapillary que se citan en
// `fachadas/loteria.ts` (2016 y 2017). Los puestos se sacaron de esas fotos (±2 m) y las medidas son estimadas. Las
// palmas del frente, de un video propio desde la glorieta (1-ene-2027).

/** El muro mira al occidente, corrido hacia el norte. */
const HACIA_LA_GLORIETA = 293.3;
const MURETE = 0xb7b0a0;

// --- La reja ---

const TRAMO = 2.75;
const ALTO_DE_LA_REJA = 2.2;
/** De platina: cada barrote es una sola cara. */
const barrote = (x: number, ancho: number): Pieza => ({
  forma: 'lamina',
  filas: [0.2, ALTO_DE_LA_REJA].map((y): Medida[] => [
    [x - ancho / 2, y, 0],
    [x + ancho / 2, y, 0],
  ]),
  color: HIERRO,
});
const reja = (barrotes: number, ancho: number): Pieza[] => [
  ...Array.from({ length: barrotes }, (_, i) =>
    barrote(((i + 0.5) / barrotes - 0.5) * TRAMO, ancho),
  ),
  ...[0.42, 1.85].map((y) => caja([0, y, 0], [TRAMO, 0.06, 0.04], HIERRO)),
];
const murete = caja([0, 0.05, 0], [TRAMO, 0.3, 0.22], MURETE);
const enFila = (cantidad: number, radio: number) =>
  Array.from({ length: cantidad }, (_, i) => ({
    en: [((i + 0.5) / cantidad - 0.5) * TRAMO, 0] as const,
    radio,
  }));

const tramoDeReja: Modelo = {
  piezas: [...reja(18, 0.055), murete, caja([-TRAMO / 2, 1.1, 0], [0.08, 2.3, 0.08], HIERRO)],
  lejos: [{ desde: 40, piezas: [...reja(9, 0.09), murete] }],
  solidos: enFila(6, 0.25),
};
/** Media puerta, abierta hacia adentro. */
const hojaDelPorton: Modelo = {
  piezas: reja(16, 0.055),
  lejos: [{ desde: 40, piezas: reja(8, 0.09) }],
  solidos: enFila(6, 0.2),
};

// --- Las palmas ---

const PALMA = 0x5d7038;
const PALMA_CLARA = 0x7a8748;
const SECA = 0x9a7f58;
const TRONCO = 0x7d6c58;

/** Una hoja que sale del cogollo y cae. */
const hoja = (
  giro: number,
  pie: number,
  [sube, largo, cae]: readonly [sube: number, largo: number, cae: number],
  ancho: number,
  color: number,
): Pieza => {
  const [dx, dz] = [Math.cos(giro), Math.sin(giro)];
  const fila = (lejos: number, y: number, medio: number): Medida[] => [
    [dx * lejos - dz * medio, y, dz * lejos + dx * medio],
    [dx * lejos + dz * medio, y, dz * lejos - dx * medio],
  ];
  return {
    forma: 'lamina',
    filas: [
      fila(0.1, pie, 0.05),
      fila(largo * 0.55, pie + sube, ancho / 2),
      fila(largo, pie + sube - cae, 0.06),
    ],
    color,
  };
};
const corona = (hojas: number, alto: number, ancho: number, largo = 1.9) =>
  Array.from({ length: hojas }, (_, i) => {
    const capa = i % 3;
    const sube = [1.1, 0.45, -0.25][capa] ?? 0;
    return hoja(
      i * 2.4,
      alto,
      [sube, largo - capa * 0.1, 0.5 + capa * 0.35],
      ancho,
      capa === 0 ? PALMA_CLARA : PALMA,
    );
  });

/** Las dos del frente pasan por encima del edificio: tronco delgado, copa pequeña y poca hoja seca. */
const ALTO_DE_LA_PALMA = 17;
const palmaAlta = (hojas: number, lados: number, ancho: number): Pieza[] => [
  torno(
    [0, -0.3, 0],
    [
      [0.38, 0],
      [0.24, 1],
      [0.16, ALTO_DE_LA_PALMA - 1.2],
    ],
    lados,
    TRONCO,
  ),
  torno(
    [0, ALTO_DE_LA_PALMA - 2.4, 0],
    [
      [0.2, 0],
      [0.55, 0.9],
      [0.35, 2.3],
    ],
    lados,
    SECA,
  ),
  ...corona(hojas, ALTO_DE_LA_PALMA, ancho, 2.1),
];
/** Baja y gruesa, con la falda de hojas secas casi hasta el piso. */
const ALTO_CON_FALDA = 6;
const palmaDeFalda = (hojas: number, lados: number, ancho: number): Pieza[] => [
  torno(
    [0, -0.3, 0],
    [
      [0.45, 0],
      [0.3, 0.8],
      [0.28, 3.8],
    ],
    lados,
    TRONCO,
  ),
  torno(
    [0, 2.9, 0],
    [
      [0.5, 0],
      [0.78, 0.5],
      [0.72, 1.9],
      [0.35, ALTO_CON_FALDA - 2.9],
    ],
    lados,
    SECA,
  ),
  ...corona(hojas, ALTO_CON_FALDA, ancho, 2.7),
];
/** Varias palmas delgadas que salen de una misma mata. */
export const manojoDePalmas = (
  tallos: readonly (readonly [x: number, z: number, alto: number])[],
  hojas: number,
  ancho: number,
): Pieza[] =>
  tallos.flatMap(([x, z, alto]): Pieza[] => [
    torno(
      [x, 0, z],
      [
        [0.09, 0],
        [0.06, alto],
      ],
      4,
      0x8b8a55,
    ),
    ...corona(hojas, alto, ancho).map(
      (pieza): Pieza =>
        pieza.forma === 'lamina'
          ? {
              ...pieza,
              filas: pieza.filas.map((fila) => fila.map(([a, y, c]): Medida => [a + x, y, c + z])),
            }
          : pieza,
    ),
  ]);
/** La mata de palmas bajas contra el muro sur. */
const palmasDelMuro = (hojas: number): Pieza[] =>
  manojoDePalmas(
    [
      [0, 0, 2.5],
      [0.9, 0.3, 2],
      [-0.8, 0.4, 1.7],
    ],
    hojas,
    0.42,
  );

// --- Lo demás ---

const ROJO = 0xa23a30;
const caseta: Modelo = {
  piezas: [
    caja([0, 1.2, 0], [2, 2.4, 2], 0xeeebe2),
    caja([0, 0.35, 0], [2.06, 0.7, 2.06], ROJO),
    caja([0, 2.45, 0], [2.5, 0.16, 2.5], ROJO),
    caja([0, 1.55, 1], [1.3, 0.9, 0.06], 0x2b343a),
    caja([1, 1.55, 0], [0.06, 0.9, 1.1], 0x2b343a),
  ],
  solidos: (
    [
      [-0.5, -0.5],
      [0.5, -0.5],
      [-0.5, 0.5],
      [0.5, 0.5],
    ] as const
  ).map((en) => ({ en, radio: 0.7 })),
};
const ALTO_DEL_GLOBO = 3.1;
const farol: Modelo = {
  piezas: [
    torno(
      [0, 0, 0],
      [
        [0.1, 0],
        [0.045, 0.3],
        [0.04, ALTO_DEL_GLOBO],
        [0.14, ALTO_DEL_GLOBO + 0.04],
        [0, ALTO_DEL_GLOBO + 0.06],
      ],
      6,
      HIERRO,
    ),
  ],
  solidos: [{ en: [0, 0], radio: 0.12 }],
};
/** Va aparte porque es lo único que brilla de noche. */
const globo: Modelo = {
  piezas: [
    torno(
      [0, ALTO_DEL_GLOBO + 0.02, 0],
      [
        [0.1, 0],
        [0.23, 0.12],
        [0.25, 0.25],
        [0.18, 0.43],
        [0, 0.5],
      ],
      8,
      0xe8e4d4,
    ),
  ],
  brillo: 0.9,
  focos: [
    {
      grupo: 'calle',
      radio: 14,
      fuerza: 0.8,
      lampara: { altura: ALTO_DEL_GLOBO + 0.27, radio: 0.25 },
    },
  ],
};
/** Una de las lámparas cuadradas que van bajo la viga de la entrada. Es alta porque el piso baja unos centímetros. */
const lampara: Modelo = {
  piezas: [caja([0, 3.4, 0], [0.42, 0.36, 0.42], 0xe6e2d6)],
  brillo: 0.9,
  focos: [{ grupo: 'calle', radio: 8, fuerza: 0.7 }],
};
const poste: Modelo = {
  piezas: [
    torno(
      [0, 0, 0],
      [
        [0.17, 0],
        [0.1, 10],
        [0, 10],
      ],
      7,
      0xa9a69c,
    ),
    caja([0, 9.2, 0], [1.8, 0.1, 0.1], 0x8f8c84),
  ],
  solidos: [{ en: [0, 0], radio: 0.2 }],
};
const bordillo: Modelo = {
  piezas: [caja([0, 0.08, 0], [0.18, 0.24, 5], 0xd8b23a)],
};

export const modelosDeLaLoteria: Readonly<Record<string, Modelo>> = {
  'reja-de-la-loteria': tramoDeReja,
  'porton-de-la-loteria': hojaDelPorton,
  'palma-alta': {
    piezas: palmaAlta(30, 8, 0.85),
    lejos: [
      { desde: 60, piezas: palmaAlta(16, 5, 1.1) },
      { desde: 130, piezas: palmaAlta(9, 4, 1.5) },
    ],
    solidos: [{ en: [0, 0], radio: 0.4 }],
  },
  'palma-de-falda': {
    piezas: palmaDeFalda(30, 8, 1.1),
    lejos: [
      { desde: 45, piezas: palmaDeFalda(16, 5, 1.5) },
      { desde: 110, piezas: palmaDeFalda(9, 4, 1.9) },
    ],
    solidos: [{ en: [0, 0], radio: 0.5 }],
  },
  'palmas-del-muro': {
    piezas: palmasDelMuro(16),
    lejos: [{ desde: 45, piezas: palmasDelMuro(7) }],
    solidos: [{ en: [0, 0.2], radio: 0.9 }],
  },
  'pino-de-la-loteria': arbol({
    alto: 9,
    bolas: [
      [0, 0.88, 0, 0.09],
      [0, 0.7, 0, 0.13],
      [0, 0.5, 0, 0.17],
      [0, 0.3, 0, 0.19],
    ],
  }),
  'caseta-de-la-loteria': caseta,
  'farol-de-la-loteria': farol,
  'globo-de-la-loteria': globo,
  'lampara-de-la-loteria': lampara,
  'poste-de-la-loteria': poste,
  'bordillo-de-la-loteria': bordillo,
};

/** `giro` se suma al del edificio. */
type Puesto = readonly [alNorte: number, atras: number, giro?: number];
const poner = (modelo: string, puestos: readonly Puesto[]): readonly Objeto[] =>
  puestos.map(([alNorte, atras, giro = 0], i) => {
    const [en = [0, 0]] = enElMapa([enPlanta(alNorte, atras)]);
    return { id: `${modelo}-${i + 1}`, modelo, en, giro: (HACIA_LA_GLORIETA + giro) % 360 };
  });

/** La reja se va acercando al muro: ese es su ángulo. */
const SESGO = 2.6;
const tramosDeReja = (desde: number, hasta: number): readonly Puesto[] => {
  const cuantos = Math.round((hasta - desde) / TRAMO);
  return Array.from({ length: cuantos }, (_, i) => {
    const alNorte = desde + ((i + 0.5) * (hasta - desde)) / cuantos;
    return [alNorte, enLaReja(alNorte), SESGO] as const;
  });
};
const FAROLES: readonly Puesto[] = [
  [44, -7.6],
  [15.5, -8.8],
];

export const objetosDeLaLoteria: readonly Objeto[] = [
  ...poner('reja-de-la-loteria', [
    ...tramosDeReja(0, PORTON.desde),
    ...tramosDeReja(PORTON.hasta, FIN_DE_LA_REJA),
  ]),
  ...poner('porton-de-la-loteria', [
    [PORTON.desde, enLaReja(PORTON.desde) + TRAMO / 2, 90],
    [PORTON.hasta, enLaReja(PORTON.hasta) + TRAMO / 2, 90],
  ]),
  // De norte a sur, las dos altas y la baja: así pasan por la ventana del carro en el video.
  ...poner('palma-alta', [
    [42.5, -11.6],
    [33.5, -12, 100],
  ]),
  ...poner('palma-de-falda', [[30.5, -12.8]]),
  ...poner('palmas-del-muro', [
    [3, -2.6],
    [6.2, -2.8, 130],
  ]),
  ...poner('pino-de-la-loteria', [[53, -5]]),
  ...poner('caseta-de-la-loteria', [[48, -7]]),
  ...poner('farol-de-la-loteria', FAROLES),
  ...poner('globo-de-la-loteria', FAROLES),
  ...poner('lampara-de-la-loteria', [
    [30.5, -0.45],
    [36.7, -0.45],
    [43, -0.45],
  ]),
  ...poner('poste-de-la-loteria', [
    [32.5, -14.5],
    [8, -23],
  ]),
  ...poner('bordillo-de-la-loteria', [
    [PORTON.desde - 0.45, -6.5],
    [PORTON.hasta + 0.45, -6.5],
  ]),
];
