import type { Detalle } from '@popatown/core';
import { bajantes, faroles } from './adornos.ts';
import { alNorte, balcones, barandas, casona, franja, puertas, rejas, ventanas } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { conHoja, MADERA_OSCURA } from './hojas.ts';
import { adorno, caja } from './molduras.ts';
import { type Bajada, conLaCalle } from './pendiente.ts';
import { canal, conMarco, MADERA, plano, portadaDeArco, relieve, tabla } from './piezas.ts';
import type { Receta } from './receta.ts';

// Carrera 6, de la calle 5 a la 7. Los vanos se contaron en una serie de kaxtillo en Mapillary (29-07-2016), que va de
// sur a norte y mira de lado: el orden y la cantidad de balcones son los de las fotos; los puestos, ±2 m, y en la acera
// oriental ±3 m. Las alturas tienen ±0,7 m. Los vuelos, los fondos y las puertas que tapan la gente y los carros son
// estimados. Los avisos de esas fotos no van.

const BLANCO = 0xf4f2ec;
const PERSIANA = 0x8d9092;
const PERSIANA_OSCURA = 0x4b4d4e;
const PIEDRA_OSCURA = 0x6d6459;
const ROJO = 0x7d4640;
const VITRINA = 0x46525a;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;

/** La acera occidental se cuenta de sur a norte y la oriental de norte a sur: las dos quedan de izquierda a derecha. */
const alOccidente = alNorte;
const alOriente = alNorte;

/** Fila de balcones de hierro: los seguidos comparten medidas. */
const fila = (en: readonly number[], mensula = false) =>
  balcones(en, { piso: 4, ancho: 1.5, barrotes: 6, mensula });

// --- Acera occidental, de la calle 7 a la 6 ---

const enLaLarga = alOccidente(0, 47.3);

/** El costado de la botica, que tiene el frente en la calle 6. */
export const costadoDeLaBotica: readonly Detalle[] = conLaCalle(
  [
    franja(3.65, 0.2, 0.1),
    ...fila(enLaLarga([3.6, 9.4, 15.2, 21, 26.8, 32.4, 38.2, 43.8]), true),
    puertas(enLaLarga([2, 8.1, 14.6, 22.6, 29.4, 36]), 1.5, PERSIANA_OSCURA),
    puertas(enLaLarga([5, 11.4, 17.6, 19.9, 25.6, 32.6, 39.4]), 1.1),
    puertas(enLaLarga([42.4, 45.3]), 1.7, PERSIANA),
    faroles(enLaLarga([6.5, 23.9, 46.6]), 2.5, 0.7),
    bajantes(enLaLarga([12.3, 24, 35.3]), 7.5, 3.9),
    canal(47.3, 7.5),
  ],
  [
    [-21.6, 0.84],
    [21.6, 0.02],
  ],
);

/** Balcón ancho con dos puertas. */
const dePareja = (en: number, piso = 3.9): readonly Detalle[] => [
  ventanas([en - 0.85, en + 0.85], piso, 2.3, 0.95),
  { ...barandas([en], 3.6, piso, 1, 0.55), cantidad: 12 },
];

/** Cinco metros junto a la botica, con el mismo balcón ancho de la casa que sigue al sur. */
const angosta: Receta = casona(7.1, COLORES, {
  oriente: [
    franja(3.6, 0.16, 0.08),
    ...dePareja(0),
    puertas([-1.4, 1.2], 1.5, PERSIANA_OSCURA),
    canal(5.3, 7.1),
  ],
});

const enLaEsquina = alOccidente(6.8, 30.1);
const enLaCalle7 = alNorte(0, 25.7);
const ALERO = 7.2;
const PISO = 3.9;
const PUERTAS_ROJAS = enLaCalle7([2.4, 6.6, 10.8, 15, 19.2, 23.3]);

const puertasRojas = (en: readonly number[]) =>
  conMarco(en, { ancho: 1, base: PISO, alto: 2.3, marco: 0.14, piedra: ROJO });
/** Balcón corrido de losa blanca con el borde rojizo. */
const corrido = (en: number, ancho: number): readonly Detalle[] => [
  { ...barandas([en], ancho, PISO, 1, 0.7), cantidad: Math.round(ancho / 0.5) },
  relieve([en], ancho + 0.06, PISO - 0.16, 0.14, 0.73, ROJO),
];

/**
 * La esquina de la calle 7, con su balcón rojo por los dos lados. Por la carrera 6 siguen, en el mismo contorno, la casa
 * del balcón de madera y una de balcón ancho.
 */
const esquina: Receta = {
  altura: ALERO,
  fachada: {
    techo: 'teja',
    colores: { ...COLORES, carpinteria: 0x2a211d, piedra: 0xf8f7f3 },
    frentes: [
      {
        mira: 'sur',
        pisos: [],
        detalles: conLaCalle(
          [
            puertasRojas(PUERTAS_ROJAS),
            ...corrido(0, 24.6),
            ventanas(enLaCalle7([2.6, 6.2, 9.8]), 0, 2.7, 2.2, PERSIANA),
            puertas(enLaCalle7([13.2, 24.2]), 1.4, PERSIANA),
            puertas(enLaCalle7([16.3]), 1.1),
            // La portada de piedra, con su frontón.
            ...portadaDeArco(enLaCalle7([20.3])[0] ?? 0, {
              ancho: 1.5,
              alto: 2.55,
              marco: 0.2,
              pilastra: 0.35,
              friso: 0.18,
              piedra: 0x8b877f,
              hoja: MADERA_OSCURA,
            }),
            faroles(enLaCalle7([18.2]), 2.4, 0.7),
            canal(25.7, ALERO),
          ],
          [
            [-10.3, 0.72],
            [11.3, 0.54],
          ],
        ),
      },
      {
        mira: 'oriente',
        muro: 1,
        pisos: [],
        detalles: conLaCalle(
          [
            puertasRojas([-1.3, 1.9]),
            ...corrido(0, 6.4),
            ventanas([-1.2], 0, 2.7, 2.2, PERSIANA),
            puertas([2], 1.3, PERSIANA),
          ],
          [
            [-1.2, 0.5],
            [2, 0.46],
          ],
        ),
      },
      {
        mira: 'oriente',
        pisos: [],
        detalles: conLaCalle(
          [
            puertasRojas(enLaEsquina([9.2, 12.4])),
            ...corrido(enLaEsquina([10.6])[0] ?? 0, 7),
            ventanas(enLaEsquina([9, 12.4]), 0, 2.7, 2.1, PERSIANA_OSCURA),
            // El balcón de madera.
            ventanas(enLaEsquina([16.3, 18.6]), PISO, 2.2, 0.95, MADERA),
            ...deMadera(enLaEsquina([17.4])[0] ?? 0, 4.6),
            ventanas(enLaEsquina([16.2, 18.7]), 0, 2.7, 1.8, VITRINA),
            ...conHoja('dos-hojas', [puertas(enLaEsquina([21]), 1)], MADERA),
            ventanas(enLaEsquina([21]), 3.2, 0.6, 0.6, ROJO),
            ...dePareja(enLaEsquina([25.6])[0] ?? 0),
            puertas(enLaEsquina([24, 27.4]), 1.8, PERSIANA_OSCURA),
            faroles(enLaEsquina([22.3]), 2.5, 0.7),
            canal(23.3, ALERO),
          ],
          [
            [-9.4, 0.4],
            [8.9, 0.02],
          ],
        ),
      },
    ],
  },
};

/** Balcón de tablas oscuras sobre una viga, con baranda de palos parados. */
function deMadera(en: number, ancho: number): readonly Detalle[] {
  const color = 0x3b2a22;
  return [
    adorno([en], PISO, [
      caja([0, -0.13, 0.35], [ancho, 0.26, 0.7], color),
      caja([0, 0.95, 0.66], [ancho, 0.09, 0.08], color),
      ...Array.from({ length: 7 }, (_, i) =>
        caja([((i + 0.5) / 7 - 0.5) * ancho, 0.45, 0.66], [0.07, 0.92, 0.06], color),
      ),
    ]),
  ];
}

// --- Acera occidental, de la calle 6 a la 5 ---

const PISO_DEL_VOLADO = 3.9;
const SALE = 0.85;
const AZUL = 0x3d4a63;
const VENTANAS_DEL_VOLADO = [-4.2, -1.4, 1.4, 4.2] as const;

/** Edificio de los años sesenta: el segundo piso sale sobre el andén, con ventanas altas de marco azul. */
const volado: Receta = casona(8, COLORES, {
  oriente: [
    relieve([0], 12.1, PISO_DEL_VOLADO, 4, SALE),
    relieve([0], 12.14, PISO_DEL_VOLADO, 0.16, SALE + 0.03, 0x8b93a6),
    plano(VENTANAS_DEL_VOLADO, 4.5, SALE + 0.01, tabla(1.3, 2.7), AZUL),
    plano(VENTANAS_DEL_VOLADO, 4.6, SALE + 0.02, tabla(1.1, 2.5), VITRINA),
    plano([-4.2, -1.4, 1.4, 4.2], 4.6, SALE + 0.03, tabla(0.06, 2.5), AZUL),
    ventanas([-4.4, -0.9], 0, 2.6, 2.2, PERSIANA),
    puertas([1.5, 5.3], 1),
    ventanas([3.3], 0, 2.6, 1.7, PERSIANA_OSCURA),
    // Los calados del entrepiso.
    plano([-3.5, 1.3], 2.95, 0.02, tabla(3.6, 0.7), 0x4a423b),
    faroles([2.2], 2.4, 0.7),
  ],
});

const enLaBajaDelSur = alOccidente(0, 19.1);
const ALERO_BAJO = 4.3;

/** Casa de un piso repartida en locales. */
const bajaDelSur: Receta = casona(ALERO_BAJO, COLORES, {
  oriente: conLaCalle(
    [
      ventanas(enLaBajaDelSur([1.4]), 0.5, 2.2, 1.1, VITRINA),
      puertas(enLaBajaDelSur([3.2]), 1.2),
      ventanas(enLaBajaDelSur([6.3]), 0, 2.7, 3, VITRINA),
      ventanas(enLaBajaDelSur([10.2, 12.2]), 0, 2.9, 1.7, PERSIANA_OSCURA),
      puertas(enLaBajaDelSur([14.6, 16.1]), 1.1, PERSIANA_OSCURA),
      puertas(enLaBajaDelSur([18]), 1),
      faroles(enLaBajaDelSur([13.5]), 2.4, 0.7),
      bajantes(enLaBajaDelSur([8.6]), ALERO_BAJO, 3.3),
      canal(19.1, ALERO_BAJO),
    ],
    [
      [-8.2, 0.38],
      [6.6, 0],
    ],
  ),
});

const enLaBajaDelNorte = alOccidente(0, 21.8);

const bajaDelNorte: Receta = casona(ALERO_BAJO - 0.2, COLORES, {
  oriente: [
    ventanas(enLaBajaDelNorte([1.6]), 0.9, 1.9, 1.3),
    // La puerta de arco, entre dos pilastras blancas.
    ...portadaDeArco(enLaBajaDelNorte([4.6])[0] ?? 0, {
      ancho: 1.5,
      alto: 2.75,
      marco: 0.16,
      pilastra: 0.3,
      friso: 0.1,
      piedra: 0xf8f7f3,
      hoja: 0x2a211d,
    }),
    ventanas(enLaBajaDelNorte([7.6]), 0.5, 2.3, 1),
    rejas(enLaBajaDelNorte([7.6]), 0.5, 2.3, 1),
    puertas(enLaBajaDelNorte([9.3]), 1.1),
    ventanas(enLaBajaDelNorte([12.1, 15]), 0, 2.6, 2, VITRINA),
    puertas(enLaBajaDelNorte([17.8]), 1.2, PERSIANA_OSCURA),
    puertas(enLaBajaDelNorte([20.3]), 1.5),
    rejas(enLaBajaDelNorte([20.3]), 0, 2.7, 1.5),
    faroles(enLaBajaDelNorte([6.5]), 2.3, 0.7),
    bajantes(enLaBajaDelNorte([10.6, 16.5]), ALERO_BAJO - 0.2, 3.1),
    canal(21.8, ALERO_BAJO - 0.2),
  ],
});

const enLaDelParque = alOccidente(0, 29.3);

/** Son dos casas: una de dos balcones y otra de cuatro. */
const costadoDeLaEsquinaDelParque: readonly Detalle[] = [
  franja(3.7, 0.2, 0.1),
  ...fila(enLaDelParque([2.6, 7, 12.4, 17, 21.6, 26.2])),
  puertas(enLaDelParque([1.4, 11, 20.2, 27.6]), 1.2),
  puertas(enLaDelParque([4.3, 7.4, 15, 24]), 1.5, PERSIANA_OSCURA),
  faroles(enLaDelParque([5.8, 18]), 2.5, 0.7),
  canal(29.3, 7.8),
];

// --- Acera oriental, de la calle 5 a la 6 ---

const ALERO_DEL_ORIENTE = 7.6;
const enLaAsamblea = alOriente(0, 31.6);

/** La casa larga de la portada de piedra. */
const casaDeLaPortada: Receta = casona(ALERO_DEL_ORIENTE, COLORES, {
  occidente: [
    franja(3.7, 0.24, 0.13),
    ...fila(enLaAsamblea([2.6, 10.2, 15.2, 20.2, 25.2, 28.8])),
    ...portadaDeArco(enLaAsamblea([6.4])[0] ?? 0, {
      ancho: 1.6,
      alto: 3,
      marco: 0.3,
      pilastra: 0.55,
      friso: 0.55,
      piedra: PIEDRA_OSCURA,
      hoja: 0x2f3a35,
    }),
    puertas(enLaAsamblea([1.4, 3.6, 12.6, 16.6, 27]), 1.15),
    puertas(enLaAsamblea([10, 21.6, 24.4]), 1.5, PERSIANA_OSCURA),
    ventanas(enLaAsamblea([19, 30]), 0.9, 1.7, 0.9),
    faroles(enLaAsamblea([14.3, 23]), 2.5, 0.7),
    bajantes(enLaAsamblea([0.4, 12.6, 22.8]), ALERO_DEL_ORIENTE, 4),
    canal(31.6, ALERO_DEL_ORIENTE),
  ],
});

/** Nueve metros con una puerta de cornisa oscura. */
const casaDeLaCornisa: Receta = casona(ALERO_DEL_ORIENTE, COLORES, {
  occidente: [
    franja(3.7, 0.24, 0.13),
    ...fila([0.9]),
    puertas([-2.6], 1.4),
    relieve([-3.55, -1.65], 0.35, 0, 2.9, 0.12, PIEDRA_OSCURA),
    relieve([-2.6], 2.6, 2.9, 0.35, 0.24, PIEDRA_OSCURA),
    ventanas([0.4], 0.9, 1.7, 0.9),
    puertas([2.9], 1.6, PERSIANA_OSCURA),
    canal(9.1, ALERO_DEL_ORIENTE),
  ],
});

const enLaNororiental = alOriente(0, 24.1);

/** El costado de la esquina nororiental, que tiene el frente en la calle 6. */
export const costadoDeLaNororiental: readonly Detalle[] = conLaCalle(
  [
    ...fila(enLaNororiental([3.4, 8.2, 12.8, 17.2, 21.4])),
    puertas(enLaNororiental([2.2, 7]), 1.4, PERSIANA_OSCURA),
    puertas(enLaNororiental([4.6, 9.4, 12]), 1.15),
    puertas(enLaNororiental([15.4, 18.2, 21.4]), 1.5, PERSIANA),
    faroles(enLaNororiental([10.7]), 2.6, 0.7),
    canal(24.1, 7.8),
  ],
  [
    [-9.9, 0.02],
    [9.3, 0.43],
  ],
);

// --- Acera oriental, de la calle 6 a la 7 ---

const LADRILLO = 0x7d5148;
const MARQUESINA = 3.5;
/** Vidrieras y persianas casi sin fondo, como las de un edificio moderno. */
const aRas = (
  en: readonly number[],
  base: number,
  alto: number,
  ancho: number,
  color: number,
): Detalle => ({ tipo: 'vano', en, base, alto, ancho, color, soloCara: true });
const TRAMOS = [-13, -6.5, 0, 6.5, 13] as const;

/** Marquesina de concreto con una hilera de teja encima. */
const marquesina = (ancho: number): Detalle =>
  adorno([0], MARQUESINA, [
    caja([0, 0.16, 0.65], [ancho, 0.32, 1.3], 0xd9d5cb),
    {
      forma: 'lamina',
      filas: [
        [
          [-ancho / 2, 0.34, 1.38],
          [ancho / 2, 0.34, 1.38],
        ],
        [
          [-ancho / 2, 0.75, 0],
          [ancho / 2, 0.75, 0],
        ],
      ],
      color: TEJA,
    },
  ]);

/**
 * La mitad de un edificio comercial de los años sesenta: locales, marquesina corrida y una franja de ventanas. El techo
 * es estimado.
 */
const comercial = (
  machones: readonly number[],
  baja: Bajada,
  costado: Receta['fachada']['frentes'][number],
): Receta => ({
  altura: 6.9,
  fachada: {
    techo: 'teja',
    colores: { ...COLORES, muro: 0xefece4, carpinteria: 0x3a3c3d, piedra: 0xf8f7f3 },
    frentes: [
      {
        mira: 'occidente',
        pisos: [],
        detalles: conLaCalle(
          [
            marquesina(32.5),
            aRas(TRAMOS, 4.75, 1.3, 5.6, VITRINA),
            plano(
              TRAMOS.flatMap((x) => [x - 1.4, x + 1.4]),
              4.75,
              0.05,
              tabla(0.09, 1.3),
              0xf8f7f3,
            ),
            relieve(machones, 0.7, 0, MARQUESINA, 0.08, LADRILLO),
            aRas([-13, 0, 6.5], 0, 2.5, 3.6, VITRINA),
            aRas([-6.5, 13], 0, 2.5, 3, PERSIANA),
          ],
          baja,
        ),
      },
      costado,
    ],
  },
});

const comercialDelNorte = comercial(
  [-15.9, -3.25, 9.75],
  [
    [-13, 0.1],
    [13, 0.7],
  ],
  {
    mira: 'norte',
    pisos: [],
    detalles: [
      marquesina(16.4),
      aRas([-4, 4], 4.75, 1.3, 1.9, VITRINA),
      aRas([-4, 3.6], 0, 2.5, 3.2, VITRINA),
    ],
  },
);

const comercialDelSur = comercial(
  [-9.75, 3.25, 15.9],
  [
    [-13, 0.1],
    [13, 0.65],
  ],
  {
    mira: 'sur',
    pisos: [],
    detalles: conLaCalle(
      [
        marquesina(16.4),
        aRas([-5.2, 0.2, 5.4], 4.75, 1.3, 1.9, VITRINA),
        aRas([-5, 0], 0, 2.5, 3, PERSIANA),
        aRas([5.4], 0, 2.5, 2.6, VITRINA),
      ],
      [
        [-5, 0.7],
        [5, 0.7],
      ],
    ),
  },
);

const conFrente = (
  receta: Receta,
  mira: 'oriente' | 'occidente',
  detalles: readonly Detalle[],
): Receta => ({
  ...receta,
  fachada: {
    ...receta.fachada,
    frentes: [...receta.fachada.frentes, { mira, pisos: [], detalles }],
  },
});

export const esquinaDelParqueConCarrera6 = (receta: Receta) =>
  conFrente(receta, 'oriente', costadoDeLaEsquinaDelParque);

export const carrera6Sur: Readonly<Record<string, Receta>> = {
  'edificio-750591218': angosta,
  'edificio-750591219': esquina,
  'edificio-706175550': volado,
  'edificio-706175551': bajaDelSur,
  'edificio-706175552': bajaDelNorte,
  'conjunto-9820278': casaDeLaPortada,
  'edificio-706175535': casaDeLaCornisa,
  'carrera-6-edificio-comercial': comercialDelNorte,
  'carrera-6-edificio-comercial-sur': comercialDelSur,
};
