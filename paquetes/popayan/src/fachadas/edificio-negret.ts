import type { Cuerpo, Detalle, Frente, Pieza } from '@popatown/core';
import { alNorte, desdeLaIzquierda } from './casona.ts';
import { enElMapa } from './lotes-del-molino.ts';
import { plano, tabla } from './piezas.ts';
import type { Receta } from './receta.ts';

// Edificio Edgar Negret, carrera 7 # 1N-28, al lado de la Lotería. Lleva el nombre del escultor; ninguna fuente dice
// quién lo diseñó. El frente sur se miró en un folleto de hacia 2000 y el norte y el occidente, en tres fotos de
// Mapillary de kaxtillo (26 y 29-07-2016). Vistos: el blanco, las filas de ventanas hundidas y cuántas hay al sur, los
// seis ventanales altos, la ranura del norte, el ala baja y la caja de remate. Las medidas son estimadas (±1,5 m) y el
// oriente no se ve en ninguna foto.

const BLANCO = 0xf3f2ee;
const VENTANA = 0x4a525a;
/** La sombra del dintel: el vano está hundido, y así se ve sin hacer el hueco. */
const DINTEL = 0x8f8f8c;
const TECHO = 0xa5a29a;
const RANURA = 0x55565a;

const PISO = 3.3;
/** Donde termina la base de dos pisos. */
const BASE = 6.8;
const PISOS_ALTOS = 5;
const TORRE = BASE + PISOS_ALTOS * PISO + 0.9;
const [LARGO, FONDO] = [38.47, 19.47];
const PASO = LARGO / 21.6;

/** Metros desde la esquina suroccidental de la torre: a lo largo del frente sur y hacia el norte. */
const enPlanta = (alOriente: number, haciaElNorte: number): readonly [x: number, z: number] => [
  71.5 + 0.921 * alOriente - 0.39 * haciaElNorte,
  -350.4 - 0.39 * alOriente - 0.921 * haciaElNorte,
];

/** Una fila de ventanas cuadradas por cada altura. */
const filas = (en: readonly number[], alturas: readonly number[], ancho = 1.1): Detalle[] =>
  alturas.flatMap((base) => [
    plano(en, base, 0.05, tabla(ancho, 1.3), VENTANA),
    plano(en, base + 1.3, 0.05, tabla(ancho, 0.32), DINTEL),
  ]);
const ALTAS = Array.from({ length: PISOS_ALTOS }, (_, i) => BASE + 0.9 + i * PISO);
const seguidas = (desde: number, cuantas: number) =>
  Array.from({ length: cuantas }, (_, i) => desde + i * PASO);

const frente = (mira: Frente['mira'], detalles: readonly Detalle[], muro?: number): Frente => ({
  mira,
  pisos: [],
  detalles,
  ...(muro !== undefined && { muro }),
});

const alSurDeLaTorre = alNorte(0, LARGO);
/** Quien mira el norte tiene el oriente a la izquierda. */
const alNorteDeLaTorre = (puestos: readonly number[]) => desdeLaIzquierda(LARGO, puestos);
const alCostado = (puestos: readonly number[]) => desdeLaIzquierda(FONDO, puestos);

const torre: Cuerpo = {
  contorno: enElMapa([
    enPlanta(0, 0),
    enPlanta(LARGO, 0),
    enPlanta(LARGO, FONDO),
    enPlanta(0, FONDO),
  ]),
  desde: BASE,
  altura: TORRE,
  techo: 'plano',
  colores: { muro: BLANCO, techo: TECHO },
  frentes: [
    frente('sur', filas(alSurDeLaTorre(seguidas(1.4, 21)), ALTAS)),
    frente('norte', [
      ...filas(alNorteDeLaTorre([3, 3 + PASO, ...seguidas(8.4, 17)]), ALTAS),
      plano(alNorteDeLaTorre([1.5]), BASE, 0.05, tabla(0.5, TORRE - BASE), RANURA),
    ]),
    frente('occidente', filas(alCostado(seguidas(1.9, 10)), ALTAS)),
    frente('oriente', filas(alCostado(seguidas(1.9, 10)), ALTAS)),
  ],
};

const caja: Cuerpo = {
  contorno: enElMapa([
    enPlanta(25.5, 2.5),
    enPlanta(37, 2.5),
    enPlanta(37, 15),
    enPlanta(25.5, 15),
  ]),
  desde: TORRE,
  altura: TORRE + 3,
  techo: 'plano',
  colores: { muro: BLANCO, techo: TECHO },
  frentes: [],
};

// --- La escultura ---
// «Homenaje a Juan Tama: Tierradentro Doble Soporte», de Edgar Negret (hacia 2000), en la terraza que da al Puente del
// Humilladero. Se miró en el mismo folleto: dos torres negras de cuatro niveles plegados, con aspas grises, rombos
// rojos y un pedestal redondo. El alto sale de una persona que está al pie; el puesto exacto es estimado.

const NEGRO = 0x1b1b1d;
const ROJO = 0xa52a26;
const GRIS = 0x8b8d90;
const NIVEL = 2.35;
const PEDESTAL = 0.9;

/** Lo que lleva cada nivel en una cara: un rombo rojo sobre un aspa gris. */
function dibujo(x: number, y: number, cara: 1 | -1): readonly Pieza[] {
  const z = cara * 0.93;
  const lamina = (puntos: readonly (readonly [number, number])[], fuera: number, color: number) => {
    const [a, b, c, d] = puntos.map(
      ([lado, alto]) => [x + lado, y + alto, z + cara * fuera] as const,
    );
    return a && b && c && d
      ? [
          {
            forma: 'lamina',
            filas: [
              [a, b],
              [d, c],
            ],
            color,
          } as const,
        ]
      : [];
  };
  return [
    ...([1, -1] as const).flatMap((lado) =>
      lamina(
        [
          [-0.8 * lado, 0.5],
          [-0.62 * lado, 0.42],
          [0.8 * lado, 1.8],
          [0.62 * lado, 1.88],
        ],
        0.01,
        GRIS,
      ),
    ),
    ...lamina(
      [
        [-0.36, 1.15],
        [0, 0.72],
        [0.36, 1.15],
        [0, 1.58],
      ],
      0.04,
      ROJO,
    ),
  ];
}

const soporte = (x: number, niveles: number): readonly Pieza[] =>
  Array.from({ length: niveles }, (_, i) => PEDESTAL + i * NIVEL).flatMap((y): Pieza[] => [
    {
      forma: 'torno',
      pie: [x, y, 0],
      // El radio llega a las esquinas: 1,3 son 1,84 m de lado.
      perfil: [
        [0.92, 0],
        [1.3, 0.38],
        [1.3, 1.95],
        [0.92, NIVEL],
      ],
      lados: 4,
      color: NEGRO,
    },
    ...dibujo(x, y, 1),
    ...dibujo(x, y, -1),
  ]);

const escultura: Detalle = {
  tipo: 'adorno',
  en: alSurDeLaTorre([24.5]),
  base: 0,
  separacion: 14,
  piezas: [
    {
      forma: 'torno',
      pie: [0, 0, 0],
      perfil: [
        [3.1, 0],
        [3.1, PEDESTAL],
        [0, PEDESTAL],
      ],
      lados: 14,
      color: 0xbdb9b0,
    },
    ...soporte(-1.25, 4),
    ...soporte(1.25, 4),
  ],
};

const DOS_FILAS = [1, 4.4] as const;
const deLaBase = (largo: number, cuantas: number) =>
  filas(
    desdeLaIzquierda(
      largo,
      Array.from({ length: cuantas }, (_, i) => ((i + 0.5) * largo) / cuantas),
    ),
    DOS_FILAS,
  );
const VENTANALES = alSurDeLaTorre([2.2, 5, 7.8, 10.6, 13.4, 16.2]);

const edificio: Receta = {
  altura: BASE,
  fachada: {
    techo: 'plano',
    colores: { muro: BLANCO, techo: TECHO },
    ciegos: ['norte', 'sur', 'oriente', 'occidente'],
    cuerpos: [torre, caja],
    frentes: [
      frente(
        'sur',
        [
          // Seis ventanales de dos pisos y, a la derecha, ventanas como las de arriba.
          plano(VENTANALES, 0.6, 0.05, tabla(1.7, 5.2), VENTANA),
          plano(VENTANALES, 0.6, 0.09, tabla(0.08, 5.2), BLANCO),
          ...[1.9, 3.2, 4.5].map((y) => plano(VENTANALES, y, 0.09, tabla(1.7, 0.08), BLANCO)),
          ...filas(alSurDeLaTorre(seguidas(19.6, 10)), DOS_FILAS),
          escultura,
        ],
        1,
      ),
      // El ala baja.
      frente('sur', deLaBase(17.6, 8), 0),
      frente('norte', deLaBase(31.83, 12), 5),
      // Lo que mira a la carrera 7 y a la glorieta.
      frente('norte', deLaBase(6.9, 3), 0),
      frente('norte', deLaBase(14.34, 6), 3),
      frente('norte', deLaBase(16.12, 7), 4),
      frente('occidente', deLaBase(FONDO, 9), 0),
      frente('occidente', deLaBase(16.19, 7), 1),
      frente('oriente', deLaBase(18.11, 7), 1),
    ],
  },
};

export const edificioNegret: Readonly<Record<string, Receta>> = { 'edificio-556832998': edificio };
