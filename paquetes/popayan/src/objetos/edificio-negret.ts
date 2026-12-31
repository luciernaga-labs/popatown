import type { Medida, Modelo, Objeto, Pieza } from '@popatown/core';
import { ALTAS, ALTO, ANCHO, DE_LA_BASE, HONDO, PASO } from '../fachadas/edificio-negret.ts';
import { enElMapa } from '../fachadas/lotes-del-molino.ts';
import {
  BORDE_DE_LA_TERRAZA,
  enElNegret,
  enLaTorre,
  FONDO,
  RUMBO,
} from '../fachadas/negret-planta.ts';
import { caja, torno } from './formas.ts';

// Lo que rodea al Edificio Edgar Negret. La portería, el portón, la jardinera, el hidrante y la reja de la carrera 7 se
// vieron en fotos de Mapillary de kaxtillo (29-07-2016); la reja de la calle 1 y los apliques, en la de DavidSMSilva
// (30-05-2022). Los puestos y las medidas son estimados. De noche no hay fotos: cuáles ventanas se prenden es inventado.

const NEGRO = 0x1d1e20;
const PIEDRA = 0xe9e3d6;
const VIDRIO = 0x2b3238;

// --- La reja ---

const TRAMO = 2.4;
const reja = (cuantos: number, grueso: number): Pieza[] => [
  caja([0, 0.17, 0], [TRAMO, 0.34, 0.2], 0x2a2a2c),
  ...[0.7, 1.75].map((y) => caja([0, y, 0], [TRAMO, 0.05, 0.03], NEGRO)),
  ...Array.from({ length: cuantos }, (_, i): Pieza => {
    const x = ((i + 0.5) / cuantos - 0.5) * TRAMO;
    return {
      forma: 'tubo',
      puntos: [
        [[x, 0.34, 0], grueso],
        [[x, 2.05, 0], grueso],
      ],
      lados: 4,
      color: NEGRO,
    };
  }),
];

type Metros = readonly [x: number, z: number];
/** Tramos iguales a lo largo de una línea quebrada: se montan unos centímetros entre sí para llegar justo. */
function enLinea(id: string, puntas: readonly Metros[]): Objeto[] {
  const lados = puntas.slice(1).flatMap(([x1, z1], i) => {
    const [x0, z0] = puntas[i] ?? [x1, z1];
    return [{ x0, z0, dx: x1 - x0, dz: z1 - z0, largo: Math.hypot(x1 - x0, z1 - z0) }];
  });
  const total = lados.reduce((suma, { largo }) => suma + largo, 0);
  const cuantos = Math.ceil(total / TRAMO);
  const alAvanzar = (metros: number): Metros => {
    let faltan = metros;
    for (const { x0, z0, dx, dz, largo } of lados) {
      if (faltan <= largo) return [x0 + (dx * faltan) / largo, z0 + (dz * faltan) / largo];
      faltan -= largo;
    }
    return puntas.at(-1) ?? [0, 0];
  };
  return Array.from({ length: cuantos }, (_, i) => {
    const [x0, z0] = alAvanzar((i * total) / cuantos);
    const [x1, z1] = alAvanzar(((i + 1) * total) / cuantos);
    const [en] = enElMapa([[(x0 + x1) / 2, (z0 + z1) / 2]]);
    if (!en) throw new Error(`Falta un tramo de ${id}.`);
    return {
      id: `${id}-${i + 1}`,
      modelo: 'reja-del-negret',
      en,
      giro: (Math.atan2(x1 - x0, z0 - z1) * 180) / Math.PI + 90,
    };
  });
}

// --- La entrada: portería, portón y jardinera en un solo modelo, para que cuesten una llamada de dibujo ---

/** El pie de la caseta, sobre los ejes de la torre. */
const CASETA = { alOriente: 0.4, alNorte: 22.2 } as const;
/** De los ejes de la torre al modelo, que mira al occidente. El andén baja un poco hacia la calle 1. */
const enLaEntrada = (alOriente: number, alNorte: number, y: number): Medida => [
  CASETA.alNorte - alNorte,
  y,
  CASETA.alOriente - alOriente,
];

const ALTO_DE_LA_CASETA = 3;
/** La planta, con el frente curvo hacia la carrera 7. */
const PLANTA: readonly Metros[] = [
  [-2, -5],
  [-2, 0.9],
  [-1.5, 1.6],
  [-0.6, 2],
  [0.6, 2],
  [1.5, 1.6],
  [2, 0.9],
  [2, -5],
];
const enPlanta = (y: number, crece = 1): Medida[] =>
  PLANTA.map(([x, z]) => [x * crece, y, z * crece]);
/** Cuatro vidrios con su marco. `lleva` pone en su sitio lo ancho, lo alto y lo que sale. */
const ventana = (lleva: (lado: number, alto: number, sale: number) => Medida): Pieza[] => {
  const cara = (
    [x0, x1]: readonly [number, number],
    [y0, y1]: readonly [number, number],
    sale: number,
    color: number,
  ): Pieza => ({
    forma: 'lamina',
    filas: [y0, y1].map((y) => [lleva(x0, y, sale), lleva(x1, y, sale)]),
    color,
  });
  return [
    cara([-0.72, 0.72], [0.95, 2.4], 0.01, 0xc4bcac),
    cara([-0.6, 0.6], [1.05, 2.25], 0.02, VIDRIO),
    cara([-0.03, 0.03], [1.05, 2.25], 0.03, 0xc8cac6),
    cara([-0.6, 0.6], [1.62, 1.68], 0.03, 0xc8cac6),
  ];
};
const caseta: Pieza[] = [
  { forma: 'casco', cortes: [enPlanta(0), enPlanta(ALTO_DE_LA_CASETA)], color: PIEDRA },
  {
    forma: 'casco',
    cortes: [enPlanta(ALTO_DE_LA_CASETA - 0.2, 1.03), enPlanta(ALTO_DE_LA_CASETA + 0.04, 1.03)],
    color: PIEDRA,
  },
  ...ventana((lado, y, sale) => [lado * 0.95, y, 2 + sale]),
  // La que mira a la glorieta.
  ...ventana((lado, y, sale) => [-2 - sale, y, lado - 0.4]),
];

const PORTON = 5.4;
const [PORTON_X, PORTON_Y, PORTON_Z] = enLaEntrada(-1.2, 20.2 - PORTON / 2, -0.07);
const enElPorton = ([x, y, z]: Medida, medidas: Medida, color: number) =>
  caja([PORTON_X + x, PORTON_Y + y, PORTON_Z + z], medidas, color);
const porton: Pieza[] = [
  enElPorton([0, 1.1, 0], [PORTON, 1.9, 0.06], 0x27282b),
  ...[0.12, 2.08].map((y) => enElPorton([0, y, 0], [PORTON, 0.09, 0.12], NEGRO)),
  ...Array.from({ length: 10 }, (_, i) =>
    enElPorton([((i + 0.5) / 10 - 0.5) * PORTON, 1.1, 0.04], [0.06, 1.9, 0.06], NEGRO),
  ),
  // Cierra contra la torre.
  enElPorton([PORTON / 2, 1.1, -0.6], [0.1, 2.1, 1.2], NEGRO),
  // La raya amarilla de la entrada.
  enElPorton([-0.2, 0.01, 1.1], [PORTON - 0.6, 0.03, 0.14], 0xd0a52e),
];

/** En la esquina, debajo del voladizo. */
const jardinera = (y: number, orilla: number): Medida[] =>
  (
    [
      [-0.7 + orilla, 2.2 - orilla],
      [-0.7 + orilla, -0.7 + orilla],
      [3.2 - orilla, -0.7 + orilla],
      [3.2 - orilla, 0],
      [0, 2.2 - orilla],
    ] as const
  ).map(([alOriente, alNorte]) => enLaEntrada(alOriente, alNorte, y));
/** El piso de la esquina, contado desde el de la caseta. */
const EN_LA_ESQUINA = -0.35;
const HIDRANTE = enLaEntrada(-8, 4.7, EN_LA_ESQUINA);
const hidrante: Pieza[] = [
  torno(
    HIDRANTE,
    [
      [0.14, 0],
      [0.14, 0.06],
      [0.09, 0.08],
      [0.09, 0.55],
      [0.13, 0.57],
      [0.11, 0.68],
      [0.03, 0.78],
      [0, 0.8],
    ],
    8,
    0xb23a2c,
  ),
  caja([HIDRANTE[0], HIDRANTE[1] + 0.45, HIDRANTE[2]], [0.32, 0.11, 0.11], 0xb23a2c),
];

const entrada: Pieza[] = [
  ...caseta,
  ...porton,
  {
    forma: 'casco',
    cortes: [jardinera(-0.6, 0), jardinera(EN_LA_ESQUINA + 0.5, 0)],
    color: PIEDRA,
  },
  {
    forma: 'casco',
    cortes: [jardinera(0, 0.15), jardinera(EN_LA_ESQUINA + 0.52, 0.15)],
    color: 0x4c4a2c,
  },
  ...hidrante,
];
const redondel = (alOriente: number, alNorte: number, radio: number) => {
  const [x, , z] = enLaEntrada(alOriente, alNorte, 0);
  return { en: [x, z] as const, radio };
};

// --- La luz ---

/** Desde aquí se miden las luces: un punto de la terraza, para que queden a la altura del edificio. */
const [LUZ_ALLA, LUZ_ACA] = [20, 4];
const enLaLuz = (alOriente: number, haciaElNorte: number, y: number): Medida => [
  alOriente - LUZ_ALLA,
  y,
  -haciaElNorte - LUZ_ACA,
];
const [PRENDIDA, APLIQUE] = [0xe6dcbc, 0xf3efe2];
/** Un poco por delante de la cortina, y detrás de los listones. */
const HONDO_DE_LA_LUZ = HONDO - 0.025;
type Prendidas = readonly (readonly [columna: number, y: number])[];
const prendidas = (
  puestos: Prendidas,
  primera: number,
  paso: number,
  en: (alLargo: number, y: number) => Medida,
): Pieza[] =>
  puestos.map(([columna, y]) => {
    const centro = primera + columna * paso;
    return {
      forma: 'lamina',
      filas: [y + 0.03, y + ALTO - 0.28].map((alto) => [
        en(centro - ANCHO / 2 + 0.03, alto),
        en(centro + ANCHO / 2 - 0.03, alto),
      ]),
      color: PRENDIDA,
    };
  });
const [P1 = 0, P2 = 0, P3 = 0, P4 = 0, P5 = 0] = ALTAS;
const [B1, B2] = DE_LA_BASE;
/** Las «tortugas» del muro de la terraza, una en la mitad de cada paño. */
const apliques = BORDE_DE_LA_TERRAZA.slice(4).map(([x1, z1], i): Pieza => {
  const [x0, z0] = BORDE_DE_LA_TERRAZA[i + 3] ?? [x1, z1];
  const [cx, cz] = enLaTorre(0, 0);
  const [dx, dz] = [(x0 + x1) / 2 - cx, (z0 + z1) / 2 - cz];
  const en = enLaLuz(dx * 0.921 - dz * 0.39, -dx * 0.39 - dz * 0.921, -0.65);
  return {
    forma: 'tubo',
    puntos: [
      [en, 0.17],
      [en, 0.17],
    ],
    lados: 8,
    redondo: true,
    color: APLIQUE,
  };
});
const luces: Pieza[] = [
  ...prendidas(
    [
      [2, P1],
      [3, P1],
      [9, P1],
      [16, P1],
      [6, P2],
      [12, P2],
      [13, P2],
      [18, P3],
      [1, P3],
      [8, P4],
      [15, P4],
      [4, P5],
      [19, P5],
    ],
    3.48,
    PASO,
    (u, y) => enLaLuz(u, HONDO_DE_LA_LUZ, y),
  ),
  ...prendidas(
    [
      [1, B2],
      [2, B2],
      [5, B1],
    ],
    26.2,
    1.87,
    (u, y) => enLaLuz(u, HONDO_DE_LA_LUZ, y),
  ),
  // Los de la carrera 7 se cuentan desde la esquina de la portería.
  ...prendidas(
    [
      [1, P1],
      [6, P1],
      [4, P2],
      [8, P3],
      [2, P4],
      [5, B2],
      [6, B1],
    ],
    1.75,
    1.775,
    (desde, y) => enLaLuz(HONDO_DE_LA_LUZ, FONDO - desde, y),
  ),
  ...prendidas(
    [
      [1, P1],
      [7, P1],
      [8, P1],
      [4, P2],
      [14, P2],
      [10, P3],
      [2, P4],
      [16, P5],
    ],
    1.76,
    PASO,
    (u, y) => enLaLuz(u, FONDO - HONDO_DE_LA_LUZ, y),
  ),
  ...apliques,
];

export const modelosDelNegret: Readonly<Record<string, Modelo>> = {
  'reja-del-negret': {
    piezas: reja(12, 0.028),
    lejos: [{ desde: 35, piezas: reja(6, 0.036).slice(1) }],
    solidos: [-0.9, -0.3, 0.3, 0.9].map((x) => ({ en: [x, 0], radio: 0.32 })),
  },
  'entrada-del-negret': {
    piezas: entrada,
    solidos: [
      { en: [0, 0], radio: 2 },
      ...[-1.2, 1.2].flatMap((x) => [-1.6, -3.2].map((z) => ({ en: [x, z] as const, radio: 0.9 }))),
      ...Array.from({ length: 10 }, (_, i) =>
        redondel(-1.2, 20.2 - ((i + 0.5) / 10) * PORTON, 0.32),
      ),
      redondel(0, 0, 0.85),
      redondel(0, 1.2, 0.8),
      redondel(1.4, 0, 0.8),
      redondel(2.6, -0.2, 0.7),
      { en: [HIDRANTE[0], HIDRANTE[2]], radio: 0.18 },
    ],
  },
  'luz-del-negret': { piezas: luces, brillo: 0.85 },
};

export const objetosDelNegret: readonly Objeto[] = [
  {
    id: 'luz-del-negret',
    modelo: 'luz-del-negret',
    en: enElNegret(LUZ_ALLA, -LUZ_ACA),
    giro: RUMBO.sur,
  },
  {
    id: 'entrada-del-negret',
    modelo: 'entrada-del-negret',
    en: enElNegret(CASETA.alOriente, CASETA.alNorte),
    giro: RUMBO.occidente,
  },
  // Al norte de la portería, hasta donde empieza el frente de la Lotería.
  ...enLinea('reja-de-la-carrera-7', [
    [60.6, -372.9],
    [57.8, -379.5],
    [54.6, -386.4],
  ]),
  // De la entrada del parqueadero a la calle 1 y la carrera 6, por delante de la terraza.
  ...enLinea('reja-de-la-calle-1', [
    [94.4, -341.8],
    [97, -335.2],
    [103.6, -332.6],
    [110.4, -332.2],
    [115.4, -335.2],
    [120.2, -343],
    [124.6, -353.6],
    [128, -363],
    [132.4, -374.4],
  ]),
];
