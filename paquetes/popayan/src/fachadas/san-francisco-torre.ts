import type { Cuerpo, Detalle, Medida, Pieza } from '@popatown/core';
import { HIERRO } from './colores.ts';
import {
  adorno,
  caja,
  columna,
  cuadro,
  type Linea,
  moldura,
  placa,
  quebrar,
  torno,
} from './molduras.ts';
import { relieve } from './piezas.ts';
import { cornisaBaja, rombos } from './san-francisco-frente.ts';
import {
  ALTO_BAJO,
  CREMA,
  CREMA_CLARA,
  HUECO,
  LADO_DE_LA_TORRE,
  lote,
  MEDIO_FRENTE,
  NEGRUZCA,
  PIEDRA,
  PIEDRA_GRIS,
  PIEDRA_OSCURA,
  rectangulo,
} from './san-francisco-planta.ts';

// La torre de San Francisco, a la derecha del frente. Las alturas salen de una foto tomada de lejos (MariacamilaT,
// 2011), en proporción al ancho del frente.

const SUR = MEDIO_FRENTE * 2;
const MEDIO = LADO_DE_LA_TORRE / 2;
const MADERA = 0x3f2a20;

const PILASTRAS = [-2.16, 0.02, 2.16];
/** La cruz grande de madera, con la lanza y la caña de la esponja a los lados. */
const cruz: Detalle = adorno([-0.1], 0.95, [
  caja([0, 2.35, 0.36], [0.2, 4.7, 0.16], MADERA),
  caja([0, 3.85, 0.36], [1.75, 0.2, 0.16], MADERA),
  ...[-1, 1].map(
    (lado): Pieza => ({
      forma: 'tubo',
      puntos: [
        [[lado * 0.12, 0.7, 0.46], 0.03],
        [[lado * 0.62, 4.1, 0.46], 0.03],
      ],
      lados: 4,
      color: MADERA,
    }),
  ),
  caja([-0.65, 4.25, 0.46], [0.13, 0.32, 0.05], HIERRO, [0.02, 0.05]),
]);

const pie: readonly Detalle[] = [
  relieve([0], LADO_DE_LA_TORRE, 0, 0.6, 0.12, PIEDRA_GRIS),
  relieve(PILASTRAS, 0.66, 0.6, 5.15, 0.12, CREMA_CLARA),
  relieve(PILASTRAS, 0.76, 5.72, 0.16, 0.2, CREMA_CLARA),
  {
    tipo: 'vano',
    en: [-1.07, 1.1],
    ancho: 0.5,
    base: 3,
    alto: 1.35,
    forma: 'arco',
    fondo: 0.2,
    color: HUECO,
    marco: { ancho: 0.08, color: CREMA_CLARA },
  },
  ...[-1.07, 1.1].flatMap((x) => [
    placa([x - 0.12, x + 0.04, x + 0.18], 3, cuadro(0.03, 1.2), 0.03, NEGRUZCA),
    placa([x], 3.5, cuadro(0.5, 0.03), 0.03, NEGRUZCA),
  ]),
  // Las aspilleras.
  placa(
    [-1.07, 1.1],
    6.1,
    [
      [-0.1, 0],
      [-0.1, 0.45],
      [0, 0.55],
      [0.1, 0.45],
      [0.1, 0],
    ],
    0.01,
    HUECO,
  ),
  cruz,
  adorno(
    [0],
    0,
    cornisaBaja(quebrar(-MEDIO, MEDIO, PILASTRAS, { ancho: 0.78, muro: 0.04, sale: 0.2 })),
  ),
];

/** Donde empieza y termina el segundo cuerpo, y donde termina el campanario. */
const SEGUNDO = [ALTO_BAJO, 15.1] as const;
const CAMPANARIO = 19.35;
const ENTRADO = 0.12;
const MEDIO_SEGUNDO = MEDIO - ENTRADO;
/** Las esquinas van redondeadas: aquí, en ochave. */
const OCHAVE = 0.3;

/** Un cuadrado sin esquinas alrededor del centro de la torre: metros a lo ancho y hacia el fondo. */
const sinEsquinas = (medio: number, ochave: number): Linea => {
  const corto = medio - ochave;
  return [
    [-corto, -medio],
    [corto, -medio],
    [medio, -corto],
    [medio, corto],
    [corto, medio],
    [-corto, medio],
    [-medio, corto],
    [-medio, -corto],
  ];
};
const planta = (medio: number, ochave: number) =>
  lote(sinEsquinas(medio, ochave).map(([x, z]) => [SUR + MEDIO + x, MEDIO + z] as const));

/** El mismo cuadrado como camino de una moldura, visto desde el frente de un cuerpo de ese medio lado. */
const vuelta = (medio: number, ochave: number, frente: number): readonly Medida[] =>
  sinEsquinas(medio, ochave)
    .map(([x, z]): Medida => [x, 0, -frente - z])
    .toReversed();

const ARCOS = [-0.8, 0.8];
const carasDelSegundo: readonly Detalle[] = [
  // Pilastras jónicas, y otra más angosta en cada orilla.
  relieve([-1.56, 0, 1.56], 0.44, 9.05, 4.95, 0.09, CREMA_CLARA),
  relieve([-1.56, 0, 1.56], 0.6, 13.95, 0.24, 0.17, CREMA_CLARA),
  relieve([-1.56, 0, 1.56], 0.58, 8.9, 0.3, 0.16, CREMA_CLARA),
  {
    tipo: 'vano',
    en: ARCOS,
    ancho: 0.82,
    base: 11.75,
    alto: 2.1,
    forma: 'arco',
    fondo: 0.5,
    color: HUECO,
  },
  // La ménsula en punta que cuelga de cada arco.
  placa(
    ARCOS,
    11,
    [
      [-0.34, 0.6],
      [0.34, 0.6],
      [0.2, 0.42],
      [0.06, 0],
      [-0.06, 0],
      [-0.2, 0.42],
    ],
    0.05,
    CREMA_CLARA,
  ),
];

const redondeada = (en: readonly number[], perfil: Linea, color: number): Detalle =>
  adorno(en, 0, [moldura(vuelta(MEDIO_SEGUNDO, OCHAVE, MEDIO_SEGUNDO), perfil, color, true)]);

const BALAUSTRES = Array.from({ length: 9 }, (_, i) => (i - 4) * 0.42);
/** El antepecho del campanario. Los huecos entre balaustres van pintados. */
const antepecho: readonly Detalle[] = [
  redondeada(
    [0],
    [
      [-0.5, 15.1],
      [0.16, 15.1],
      [0.16, 15.86],
      [-0.5, 15.86],
    ],
    CREMA,
  ),
  redondeada(
    [0],
    [
      [-0.5, 15.86],
      [0.24, 15.86],
      [0.24, 15.98],
      [-0.5, 16],
    ],
    PIEDRA_GRIS,
  ),
];
const huecosDelAntepecho = placa(BALAUSTRES, 15.26, cuadro(0.16, 0.5), 0.2, PIEDRA_OSCURA);

const cornisaDelSegundo: readonly Detalle[] = [
  redondeada(
    [0],
    [
      [-0.2, 8.1],
      [0.14, 8.1],
      [0.14, 8.8],
      [-0.2, 8.9],
    ],
    CREMA_CLARA,
  ),
  redondeada(
    [0],
    [
      [-0.1, 14.25],
      [0.08, 14.25],
      [0.3, 14.72],
      [-0.1, 14.8],
    ],
    CREMA_CLARA,
  ),
  redondeada(
    [0],
    [
      [-0.1, 14.8],
      [0.42, 14.8],
      [0.42, 15],
      [-0.1, 15.12],
    ],
    PIEDRA_GRIS,
  ),
];
const dientes = placa(
  Array.from({ length: 12 }, (_, i) => (i - 5.5) * 0.36),
  14.5,
  cuadro(0.17, 0.2),
  0.31,
  CREMA,
);

// --- El campanario ---

const MEDIO_CAMPANARIO = 1.88;
const OCHAVE_CAMPANARIO = 0.55;
const COLUMNAS = [-1.56, 0, 1.56];
const LEJOS = MEDIO_CAMPANARIO + 0.32;

const campanario: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: [-0.78, 0.78],
    ancho: 0.78,
    base: 15.3,
    alto: 2.6,
    forma: 'arco',
    abierto: true,
  },
  relieve([-0.78, 0.78], 1, 17.42, 0.1, 0.05, CREMA_CLARA),
];

/** Lleva un punto de la cara del frente a cada una de las cuatro. */
const enLaCara =
  (cual: number) =>
  (x: number, y: number, lejos: number): Medida => {
    const giro = (cual * Math.PI) / 2;
    const [seno, coseno] = [Math.round(Math.sin(giro)), Math.round(Math.cos(giro))];
    return [x * coseno + lejos * seno, y, lejos * coseno - x * seno - MEDIO_CAMPANARIO];
  };

const columnasYCupula: Detalle = adorno([0], 0, [
  ...[0, 1, 2, 3].flatMap((cual) =>
    COLUMNAS.flatMap((x): Pieza[] => {
      const p = enLaCara(cual);
      const cubo = (y: number, alto: number, lado: number, color: number) =>
        caja(p(x, y + alto / 2, LEJOS - 0.18), [lado, alto, lado], color);
      return [
        ...columna({
          pie: p(x, 15.95, LEJOS),
          alto: 2.6,
          radio: 0.15,
          color: PIEDRA_OSCURA,
          capitel: NEGRUZCA,
          lados: 5,
        }),
        // Cada una carga su pedazo de cornisa.
        cubo(18.55, 0.5, 0.66, CREMA_CLARA),
        cubo(19.05, 0.24, 0.86, PIEDRA_GRIS),
      ];
    }),
  ),
  ...(
    [
      [
        [
          [-0.1, 18.55],
          [0.08, 18.55],
          [0.14, 19.05],
          [-0.1, 19.05],
        ],
        CREMA_CLARA,
      ],
      [
        [
          [-0.1, 19.05],
          [0.3, 19.05],
          [0.3, 19.25],
          [-0.1, 19.4],
        ],
        PIEDRA_GRIS,
      ],
    ] as const
  ).map(([perfil, color]) =>
    moldura(vuelta(MEDIO_CAMPANARIO, OCHAVE_CAMPANARIO, MEDIO_CAMPANARIO), perfil, color, true),
  ),
  torno(
    [0, 19.3, -MEDIO_CAMPANARIO],
    [
      [1.86, 0],
      [1.86, 0.22],
      ...[0, 0.2, 0.4, 0.6, 0.8].map((parte) => {
        const giro = parte * (Math.PI / 2);
        return [1.76 * Math.cos(giro), 0.24 + 1.75 * Math.sin(giro)] as const;
      }),
    ],
    CREMA,
    16,
  ),
  // El cupulín en bulbo, la bola negra y el pararrayos.
  torno(
    [0, 21.1, -MEDIO_CAMPANARIO],
    [
      [0.62, 0],
      [0.62, 0.16],
      [0.78, 0.24],
      [0.78, 0.4],
      [0.6, 0.62],
      [0.24, 0.86],
    ],
    CREMA_CLARA,
    12,
  ),
  torno(
    [0, 21.95, -MEDIO_CAMPANARIO],
    [
      [0.3, 0],
      [0.14, 0.16],
      [0.2, 0.36],
      [0, 0.62],
    ],
    NEGRUZCA,
    6,
  ),
  caja([0, 23.1, -MEDIO_CAMPANARIO], [0.035, 1.3, 0.035], HIERRO),
  // Las costillas de la cúpula.
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i): Pieza => {
    const vueltaDeOchavo = ((i + 0.5) * Math.PI) / 4;
    return {
      forma: 'tubo',
      puntos: [0, 0.28, 0.56, 0.8].map((parte) => {
        const giro = parte * (Math.PI / 2);
        const lejos = 1.76 * Math.cos(giro);
        return [
          [
            Math.sin(vueltaDeOchavo) * lejos,
            19.54 + 1.75 * Math.sin(giro),
            Math.cos(vueltaDeOchavo) * lejos - MEDIO_CAMPANARIO,
          ],
          0.07,
        ] as const;
      }),
      lados: 3,
      color: CREMA_CLARA,
    };
  }),
  // La campana y su viga.
  torno(
    [0, 16.45, -MEDIO_CAMPANARIO],
    [
      [0.66, 0],
      [0.5, 0.3],
      [0.4, 0.85],
      [0.2, 1.05],
      [0, 1.1],
    ],
    0x6f8a78,
  ),
  caja([0, 17.65, -MEDIO_CAMPANARIO], [3, 0.18, 0.18], MADERA),
]);

const colores = { muro: CREMA, piedra: PIEDRA, techo: PIEDRA_GRIS } as const;
const RUMBOS = ['norte', 'sur', 'occidente'] as const;

export const torre: readonly Cuerpo[] = [
  {
    contorno: rectangulo([SUR, SUR + LADO_DE_LA_TORRE], [0, LADO_DE_LA_TORRE]),
    altura: ALTO_BAJO,
    techo: 'plano',
    colores,
    frentes: [{ mira: 'oriente', pisos: [], detalles: [...pie, rombos([-1.07, 1.1], 0.1)] }],
  },
  {
    contorno: planta(MEDIO_SEGUNDO, OCHAVE),
    desde: SEGUNDO[0],
    altura: SEGUNDO[1],
    techo: 'plano',
    colores,
    frentes: [
      {
        mira: 'oriente',
        pisos: [],
        detalles: [
          ...carasDelSegundo,
          ...cornisaDelSegundo,
          ...antepecho,
          dientes,
          huecosDelAntepecho,
        ],
      },
      ...RUMBOS.map((mira) => ({
        mira,
        pisos: [],
        detalles: [...carasDelSegundo, dientes, huecosDelAntepecho],
      })),
    ],
  },
  {
    contorno: planta(MEDIO_CAMPANARIO, OCHAVE_CAMPANARIO),
    desde: SEGUNDO[1],
    altura: CAMPANARIO,
    techo: 'plano',
    colores,
    frentes: [
      { mira: 'oriente', pisos: [], detalles: [...campanario, columnasYCupula] },
      ...RUMBOS.map((mira) => ({ mira, pisos: [], detalles: campanario })),
    ],
  },
];
