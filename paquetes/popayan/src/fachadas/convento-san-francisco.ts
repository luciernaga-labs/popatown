import type { Cuerpo, Detalle, Medida, Pieza } from '@popatown/core';
import { HIERRO } from './colores.ts';
import {
  ALTO,
  AZUL_NOCHE,
  BLANCO,
  CONTORNO,
  cuadroDelHotel,
  FONDO_DEL_ZAGUAN,
  FRENTE,
  LARGO,
  MEDIO_ZAGUAN,
  MURO,
  RETIRO,
  ROJO,
  ROJO_OSCURO,
  ROSADO,
} from './convento-planta.ts';
import {
  adorno,
  arco,
  caja,
  cuadro,
  type Linea,
  moldura,
  placa,
  quebrar,
  silueta,
  torno,
} from './molduras.ts';
import { relieve } from './piezas.ts';
import type { Receta } from './receta.ts';

// El antiguo convento de San Francisco, hoy el Hotel Dann Monasterio. Se midió en dos fotos de Bernard Gagnon
// (19-01-2020), una de frente y otra de lado: el largo es el del mapa y lo demás, estimado con ±0,2 m. Va sin las
// estrellas ni las banderas, y el escudo queda liso.

const PIEDRA = 0x9a9184;
const TEJA_OSCURA = 0x5d4437;
const SOMBRA = 0x3a332c;

/** Medio ancho del pabellón del medio, y lo que se adelanta. */
const MEDIO = 4.2;
const ADELANTE = 0.1;
/** Donde nacen los arcos, donde empieza la terraza y hasta dónde sube su antepecho. */
const IMPOSTA = 2.06;
const TERRAZA = 3.3;
const ANTEPECHO = 4.4;
const TOPE = 9.2;
const GRUESO = 0.6;

const CADA = (LARGO / 2 - MEDIO) / 5;
const PILAR = 0.75;
/** Los puestos van del pabellón hacia afuera. */
const [ARCOS, PILARES] = [0.5, 1].map((corrido) =>
  [0, 1, 2, 3, 4].map((i) => MEDIO + CADA * (i + corrido)),
) as [number[], number[]];
const VENTANAS = [0, 1, 2, 3, 4].map((i) => 6.2 + 2.84 * i);
const enLosDos = (puestos: readonly number[]) => puestos.flatMap((x) => [-x, x]);

const urna = (pie: Medida, alto: number) =>
  torno(
    pie,
    [
      [0.24, 0],
      [0.24, 0.2 * alto],
      [0.1, 0.32 * alto],
      [0.2, 0.55 * alto],
      [0.07, 0.8 * alto],
      [0, alto],
    ],
    BLANCO,
    6,
  );

/** El muro que queda sobre una fila de arcos, de la imposta a la terraza. */
const enjuta = (
  [desde, hasta]: readonly [number, number],
  arcos: readonly (readonly [centro: number, ancho: number])[],
  tope: number,
): Linea => [
  [desde, tope],
  [hasta, tope],
  [hasta, 0],
  ...arcos.toReversed().flatMap(([centro, ancho]) =>
    arco(ancho / 2, 0, 8)
      .toReversed()
      .map(([x, y]) => [centro + x, y] as const),
  ),
  [desde, 0],
];

const cornisa = (abajo: number, arriba: number, sale: number): Linea => [
  [0, abajo],
  [sale * 0.45, abajo + 0.04],
  [sale, arriba - 0.14],
  [sale, arriba],
  [0, arriba],
];

const recta = (desde: number, hasta: number): readonly Medida[] => [
  [desde, 0, 0],
  [hasta, 0, 0],
];

// --- El corredor de abajo y la terraza ---

const galeria: Cuerpo = {
  techo: 'plano',
  desde: TERRAZA,
  altura: 4,
  antepecho: ANTEPECHO - 4,
  // Se mete en el muro de atrás, para que el antepecho no se vea por ese lado.
  contorno: cuadroDelHotel([FRENTE, MURO + 0.35], [-LARGO / 2, LARGO / 2]),
  colores: { muro: ROSADO },
  frentes: [
    {
      mira: 'sur',
      pisos: [],
      detalles: [
        ...([-1, 1] as const).map((lado) => {
          const orillas = [lado * MEDIO, (lado * LARGO) / 2].toSorted((a, b) => a - b);
          const arcos = ARCOS.map((x) => [lado * x, CADA - PILAR] as const);
          return silueta(
            [0],
            IMPOSTA,
            enjuta(
              [orillas[0] ?? 0, orillas[1] ?? 0],
              arcos.toSorted(([a], [b]) => a - b),
              TERRAZA - IMPOSTA,
            ),
            0,
            ROSADO,
            GRUESO,
          );
        }),
        relieve(enLosDos(PILARES.slice(0, -1)), 0.42, 0, 3.64, 0.1, BLANCO),
        relieve(enLosDos(PILARES.slice(0, -1)), 0.62, IMPOSTA - 0.12, 0.14, 0.15, BLANCO),
        adorno([0], 0, [
          ...([-1, 1] as const).map((lado) => {
            const [a = 0, b = 0] = [lado * MEDIO, (lado * LARGO) / 2].toSorted((x, y) => x - y);
            return moldura(recta(a, b), cornisa(3.64, ANTEPECHO, 0.24), BLANCO);
          }),
          ...enLosDos(PILARES.slice(0, -1)).map((x) => urna([x, ANTEPECHO - 0.02, 0], 0.72)),
        ]),
      ],
    },
  ],
};

// --- El pabellón del medio ---

const COLUMNAS = [-MEDIO + 0.47, MEDIO - 0.47];
const ANCHO_COLUMNA = 0.95;
const camino = (sale: number) =>
  quebrar(-MEDIO, MEDIO, COLUMNAS, { ancho: ANCHO_COLUMNA + 0.14, muro: 0, sale });

const FRONTON: Linea = [
  [-2.82, 0],
  [-2.82, 0.2],
  [0, 1.12],
  [2.82, 0.2],
  [2.82, 0],
];

const pabellon: Cuerpo = {
  techo: 'plano',
  // Un poco más alto que la terraza, para que los dos cielos rasos no queden en el mismo plano.
  desde: TERRAZA + 0.05,
  altura: TOPE,
  // Llega hasta donde la teja ya subió.
  contorno: cuadroDelHotel([FRENTE - ADELANTE, MURO + 3], [-MEDIO, MEDIO]),
  colores: { muro: ROSADO },
  frentes: [
    {
      mira: 'sur',
      pisos: [],
      detalles: [
        silueta(
          [0],
          IMPOSTA,
          enjuta(
            [-MEDIO, MEDIO],
            [
              [-2.42, 0.93],
              [0, 2.38],
              [2.42, 0.93],
            ],
            TERRAZA + 0.05 - IMPOSTA,
          ),
          0,
          ROSADO,
          GRUESO,
        ),
        relieve([-1.57, 1.57], 0.78, IMPOSTA - 0.12, 0.14, 0.06, BLANCO),
        relieve(COLUMNAS, ANCHO_COLUMNA, 0, 9.05, 0.2, BLANCO),
        // La puerta del balcón, con su frontoncito.
        {
          tipo: 'vano',
          en: [0],
          ancho: 1.21,
          base: ANTEPECHO,
          alto: 1.64,
          fondo: 0.16,
          color: ROJO,
          marco: { ancho: 0.32, color: BLANCO },
        },
        placa([-0.3, 0, 0.3], ANTEPECHO, cuadro(0.04, 1.64), -0.13, ROJO_OSCURO),
        silueta(
          [0],
          6.36,
          [
            [-1.15, 0],
            [-1.15, 0.13],
            [0, 0.55],
            [1.15, 0.13],
            [1.15, 0],
          ],
          0.2,
          BLANCO,
        ),
        relieve([-1.2, 1.2], 0.4, ANTEPECHO, 0.62, 0.3, BLANCO),
        // El escudo de piedra, liso.
        silueta(
          [0],
          6.98,
          [[-0.33, 0.76], [0.33, 0.76], ...arco(0.33, 0.33, 4, -0.33).toReversed()],
          0.1,
          PIEDRA,
        ),
        {
          tipo: 'letrero',
          en: [0],
          base: 8.36,
          alto: 0.4,
          ancho: 5,
          texto: 'Hotel Dann Monasterio',
          color: AZUL_NOCHE,
        },
        silueta([0], TOPE, FRONTON, 0.05, ROSADO, 0.7),
        adorno([0], 0, [
          moldura(camino(0.24), cornisa(3.64, ANTEPECHO, 0.2), BLANCO),
          moldura(camino(0.24), cornisa(7.93, 8.15, 0.12), BLANCO),
          moldura(camino(0.24), cornisa(8.98, TOPE + 0.1, 0.24), BLANCO),
          ...[-1.2, 1.2].map((x) => urna([x, ANTEPECHO + 0.62, 0.15], 0.6)),
          ...COLUMNAS.flatMap((x) => [
            caja([x, TOPE + 0.2, 0], [0.62, 0.3, 0.62], BLANCO),
            urna([x, TOPE + 0.35, 0], 0.72),
          ]),
          // El filo del frontón.
          ...[-1, 1].map(
            (lado): Pieza => ({
              forma: 'casco',
              cortes: (
                [
                  [lado * 3, 0.14],
                  [0, 1.12],
                ] as const
              ).map(([x, y]): Medida[] => [
                [x, TOPE + y, -0.75],
                [x, TOPE + y, 0.22],
                [x, TOPE + y + 0.17, 0.28],
                [x, TOPE + y + 0.17, -0.75],
              ]),
              color: BLANCO,
            }),
          ),
        ]),
      ],
    },
  ],
};

/** Lo que tapa el zaguán por arriba. */
const sobreElZaguan: Cuerpo = {
  techo: 'plano',
  desde: 3,
  altura: ALTO - 0.1,
  contorno: cuadroDelHotel([MURO, FONDO_DEL_ZAGUAN], [-MEDIO_ZAGUAN, MEDIO_ZAGUAN]),
  colores: { muro: ROSADO },
  frentes: [],
};

// --- El muro de atrás, a los dos lados del zaguán ---

const vano = (en: readonly number[], ancho: number, base: number, alto: number, color: number) =>
  ({
    tipo: 'vano',
    en,
    ancho,
    base,
    alto,
    color,
    marco: { ancho: 0.16, color: BLANCO },
    soloCara: true,
  }) satisfies Detalle;

/** Las de arriba: el marco blanco baja hasta la terraza. */
const ventanas = (
  en: readonly number[],
  ancho: number,
  [base, tope]: readonly [number, number],
  marco: number,
  volada: number,
): readonly Detalle[] => [
  placa(en, 4, cuadro(marco, 2.5), 0.03, BLANCO),
  placa(en, base, cuadro(ancho, tope - base), 0.04, ROJO),
  placa(
    en.flatMap((x) => (ancho > 0.8 ? [x - ancho / 4, x, x + ancho / 4] : [x])),
    base,
    cuadro(0.035, tope - base),
    0.05,
    ROJO_OSCURO,
  ),
  adorno(en, 0, [moldura(recta(-volada / 2, volada / 2), cornisa(6.47, 6.86, 0.28), BLANCO)]),
];

const deAtras = (lado: -1 | 1): readonly Detalle[] => {
  // El frente de este lado va del zaguán a la punta.
  const centro = (LARGO / 2 + MEDIO_ZAGUAN) / 2;
  const mio = (puestos: readonly number[]) => puestos.map((x) => lado * (x - centro));
  const grandes = mio(VENTANAS.filter((_, i) => i % 2 === 0));
  const chicas = mio(VENTANAS.filter((_, i) => i % 2 === 1));
  const largo = LARGO / 2 - MEDIO;
  const medio = mio([MEDIO + largo / 2]);
  return [
    // El muro que pasa la teja, y su cornisa.
    silueta(medio, ALTO - 0.1, cuadro(largo, 0.75), 0.01, ROSADO, 0.4),
    adorno(medio, 0, [moldura(recta(-largo / 2, largo / 2), cornisa(8.51, 8.77, 0.16), BLANCO)]),
    relieve(medio, largo, ALTO - 0.5, 0.12, 0.93, TEJA_OSCURA),
    ...ventanas(grandes, 1.03, [4.3, 5.96], 1.62, 2.21),
    ...ventanas(chicas, 0.65, [4.99, 5.86], 1.14, 1.67),
    vano(mio(ARCOS.filter((_, i) => i % 2 === 0)), 1.3, 0, 2.5, SOMBRA),
    vano(mio(ARCOS.filter((_, i) => i % 2 === 1)), 1.1, 0.8, 1.6, SOMBRA),
    // Los pilares del corredor. En la punta va medio.
    ...(
      [
        [[1.57, MEDIO - 0.47, ...PILARES.slice(0, -1)], PILAR],
        [[(LARGO - PILAR / 2) / 2], PILAR / 2],
      ] as const
    ).map(
      ([en, ancho]): Detalle => ({
        tipo: 'columna',
        forma: 'cuadrada',
        en: mio(en),
        ancho,
        base: 0,
        alto: IMPOSTA,
        separacion: RETIRO - GRUESO / 2,
      }),
    ),
    // Los faroles negros entre las ventanas.
    adorno(mio(VENTANAS.slice(0, -1).map((x) => x + 1.42)), 0, [
      caja([0, 6, 0.14], [0.05, 0.05, 0.28], HIERRO),
      torno(
        [0, 5.55, 0.28],
        [
          [0.07, 0],
          [0.14, 0.32],
          [0.03, 0.46],
        ],
        HIERRO,
        4,
      ),
    ]),
  ];
};

export const conventoDeSanFrancisco: Receta = {
  contorno: CONTORNO,
  patios: [],
  altura: ALTO,
  fachada: {
    techo: 'teja',
    colores: { muro: ROSADO, piedra: ROSADO },
    frentes: [
      { mira: 'sur', muro: 6, pisos: [], detalles: deAtras(1) },
      { mira: 'sur', muro: 8, pisos: [], detalles: deAtras(-1) },
    ],
    cuerpos: [sobreElZaguan, galeria, pabellon],
  },
};
