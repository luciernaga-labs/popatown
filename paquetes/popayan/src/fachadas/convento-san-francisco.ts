import type { Detalle, Medida, Pieza } from '@popatown/core';
import { HIERRO } from './colores.ts';
import {
  adorno,
  arco,
  caja,
  cuadro,
  moldura,
  pasos,
  placa,
  quebrar,
  silueta,
  torno,
} from './molduras.ts';
import { relieve } from './piezas.ts';
import type { Receta } from './receta.ts';

// El antiguo convento de San Francisco, hoy un hotel. Su frente se miró en dos fotos de Bernard Gagnon (19-01-2020).
// Va sin el letrero, las estrellas ni las banderas. Las medidas son estimadas: el largo es el del mapa.

const LARGO = 39.2;
const ROSADO = 0xd9cdc2;
const BLANCO = 0xf6f4ef;
const ROJO = 0x7a2a22;
const SOMBRA = 0xb9a99b;
const PIEDRA = 0x9a9184;
const TEJA_OSCURA = 0x5d4437;

/** Medio ancho del cuerpo del medio, y hasta dónde sube antes del frontón. */
const MEDIO = 4.6;
const TOPE = 9.35;
const TERRAZA = 4.7;
const CADA = (LARGO / 2 - MEDIO) / 4;
const enLosDos = (puestos: readonly number[]) => puestos.flatMap((x) => [-x, x]);
const ARCOS = enLosDos([0, 1, 2, 3].map((i) => MEDIO + CADA * (i + 0.5)));
const PILARES = enLosDos([1, 2, 3].map((i) => MEDIO + CADA * i));

const urna = (pie: Medida, alto: number) =>
  torno(
    pie,
    [
      [0.3, 0],
      [0.3, 0.2 * alto],
      [0.14, 0.32 * alto],
      [0.24, 0.55 * alto],
      [0.08, 0.8 * alto],
      [0, alto],
    ],
    BLANCO,
    6,
  );

const portal = (en: readonly number[], ancho: number, alto: number, dentro: readonly Detalle[]) =>
  ({
    tipo: 'vano',
    en,
    ancho,
    base: 0,
    alto,
    forma: 'arco',
    fondo: 2.2,
    color: SOMBRA,
    dentro,
  }) satisfies Detalle;

const ventanaDe = (en: readonly number[], base: number, alto: number): readonly Detalle[] => [
  {
    tipo: 'vano',
    en,
    ancho: 1.05,
    base,
    alto,
    fondo: 0.16,
    color: ROJO,
    marco: { ancho: 0.24, color: BLANCO },
  },
  relieve(en, 1.8, base + alto + 0.24, 0.16, 0.24, BLANCO),
  placa(
    en.flatMap((x) => [x - 0.26, x, x + 0.26]),
    base,
    cuadro(0.04, alto),
    -0.13,
    0x3b1713,
  ),
];

/** Una matera de barro con una palma baja. */
const matera = ([x, , z]: Medida): readonly Pieza[] => [
  torno(
    [x, 0, z],
    [
      [0.22, 0],
      [0.36, 0.55],
      [0.4, 0.6],
      [0, 0.56],
    ],
    0xa5573a,
    6,
  ),
  ...Array.from({ length: 6 }, (_, i): Pieza => {
    const giro = (i / 6) * Math.PI * 2;
    const [dx, dz] = [Math.cos(giro), Math.sin(giro)];
    return {
      forma: 'lamina',
      filas: (
        [
          [0, 0.55, 0.03],
          [0.45, 1.45, 0.13],
          [0.95, 1.3, 0.02],
        ] as const
      ).map(([lejos, y, medio]): Medida[] => [
        [x + dx * lejos - dz * medio, y, z + dz * lejos + dx * medio],
        [x + dx * lejos + dz * medio, y, z + dz * lejos - dx * medio],
      ]),
      color: 0x4f6b35,
    };
  }),
];

const lados: readonly Detalle[] = [
  portal(ARCOS, 2.7, 3.75, [
    placa([0], 0, cuadro(1.2, 2.4), 0.03, ROJO),
    placa([0], 0, cuadro(0.05, 2.35), 0.04, 0x3b1713),
  ]),
  relieve(PILARES, 0.5, 0, 4.2, 0.12, BLANCO),
  relieve(PILARES, 0.62, 2.35, 0.14, 0.18, BLANCO),
  ...ventanaDe(ARCOS, 5.65, 1.4),
  adorno([0], 0, [
    ...([-1, 1] as const).flatMap((lado) => {
      const [desde, hasta] = lado < 0 ? [-LARGO / 2, -MEDIO] : [MEDIO, LARGO / 2];
      const recta: readonly Medida[] = [
        [desde, 0, 0],
        [hasta, 0, 0],
      ];
      return [
        moldura(
          recta,
          [
            [0, 4.15],
            [0.12, 4.2],
            [0.26, 4.6],
            [0, TERRAZA],
          ],
          BLANCO,
        ),
        // El filo de tejas y el muro que lo pasa.
        moldura(
          recta,
          [
            [-0.05, 7.95],
            [0.32, 7.95],
            [0.32, 8.05],
            [-0.05, 8.2],
          ],
          TEJA_OSCURA,
        ),
        moldura(
          recta,
          [
            [-0.05, 8.98],
            [0.14, 9],
            [0.14, 9.12],
            [-0.05, 9.16],
          ],
          BLANCO,
        ),
      ];
    }),
    ...[...PILARES, -MEDIO - 0.5, MEDIO + 0.5].flatMap((x) => matera([x, 0, 1.1])),
    ...PILARES.map((x) => urna([x, TERRAZA - 0.05, 0.1], 0.85)),
    // Los faroles negros entre las ventanas.
    ...PILARES.flatMap((x) => [
      caja([x, 6.75, 0.16], [0.05, 0.05, 0.3], HIERRO),
      torno(
        [x, 6.3, 0.3],
        [
          [0.07, 0],
          [0.14, 0.32],
          [0.03, 0.46],
        ],
        HIERRO,
        4,
      ),
    ]),
  ]),
];

const COLUMNAS = [-MEDIO + 0.5, MEDIO - 0.5];
const camino = quebrar(-MEDIO, MEDIO, COLUMNAS, { ancho: 1, muro: 0.12, sale: 0.34 });
const centro: readonly Detalle[] = [
  portal([0], 2.4, 3.85, [placa([0], 0, cuadro(1.7, 2.7), 0.03, 0x3a332c)]),
  portal([-2.3, 2.3], 1.1, 2.9, []),
  relieve([-1.45, 1.45], 0.5, 2.2, 0.16, 0.08, BLANCO),
  relieve([0], MEDIO * 2, TERRAZA - 0.3, 0.3, 0.2, BLANCO),
  relieve(COLUMNAS, 0.9, 0, 9.4, 0.3, BLANCO),
  relieve(COLUMNAS, 1.1, 9.4, 0.5, 0.42, BLANCO),
  adorno(COLUMNAS, 9.9, [caja([0, 0.2, 0], [0.8, 0.4, 0.8], BLANCO), urna([0, 0.4, 0], 1)]),
  // La puerta del balcón, con su frontoncito y el balcón.
  ...ventanaDe([0], 5.1, 2),
  silueta(
    [0],
    7.48,
    [
      [-0.95, 0],
      [0, 0.42],
      [0.95, 0],
    ],
    0.2,
    BLANCO,
  ),
  relieve([0], 2.9, TERRAZA, 0.16, 0.5, BLANCO),
  relieve([-1.25, 1.25], 0.42, TERRAZA, 1, 0.48, BLANCO),
  adorno([-1.25, 1.25], TERRAZA + 1, [urna([0, 0, 0.24], 0.7)]),
  // El escudo de piedra, liso.
  silueta(
    [0],
    8.1,
    [[-0.3, 0.55], [0.3, 0.55], ...arco(0.3, 0.15, 4, -0.3).toReversed()],
    0.1,
    PIEDRA,
  ),
  adorno([0], 0, [
    moldura(
      camino,
      [
        [0, 8.75],
        [0.1, 8.75],
        [0.24, 9.2],
        [0, TOPE],
      ],
      BLANCO,
    ),
  ]),
  silueta(
    [0],
    TOPE,
    [
      [-3.35, 0],
      [-3.35, 0.9],
      [0, 2.15],
      [3.35, 0.9],
      [3.35, 0],
    ],
    0.1,
    ROSADO,
    0.7,
  ),
  adorno([0], 0, [
    ...pasos(1).map((parte) => {
      const lado = parte * 2 - 1;
      return {
        forma: 'casco' as const,
        cortes: (
          [
            [lado * 3.55, TOPE + 0.82],
            [0, TOPE + 2.14],
          ] as const
        ).map(([x, y]): Medida[] => [
          [x, y, -0.75],
          [x, y, 0.3],
          [x, y + 0.24, 0.36],
          [x, y + 0.24, -0.75],
        ]),
        color: BLANCO,
      };
    }),
  ]),
];

export const conventoDeSanFrancisco: Receta = {
  altura: 7.7,
  fachada: {
    techo: 'teja',
    colores: { muro: ROSADO },
    frentes: [
      {
        mira: 'sur',
        pisos: [],
        detalles: [
          // El muro que tapa el techo, por detrás del cuerpo del medio.
          silueta([0], 7.65, cuadro(LARGO, 1.4), 0.01, ROSADO, 0.4),
          silueta([0], 7.65, cuadro(MEDIO * 2, TOPE - 7.65), 0.1, ROSADO, 0.8),
          ...lados,
          ...centro,
        ],
      },
    ],
  },
};
