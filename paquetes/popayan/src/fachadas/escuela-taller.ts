import type { Coordenada, Cuerpo, Detalle, Pieza } from '@popatown/core';
import { bajantes, desagues } from './adornos.ts';
import { alSur, rejas, ventanas } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import {
  asomar,
  canal,
  conMarco,
  MADERA,
  plano,
  relieve,
  sobreLaCalle,
  type Trazo,
  tabla,
} from './piezas.ts';
import type { Receta } from './receta.ts';

// Escuela Taller de Popayán, en la antigua Imprenta Departamental. El frente de la plazoleta se midió en la
// panorámica de Jimmy Suárez Campo en Wikimedia Commons (30-12-2015): ±0,3 m. El de la carrera 9 se calculó con
// doce tomas seguidas de augusto_ibarra en Mapillary (6-08-2016): puestos ±1,5 m y alturas ±15 %. Los letreros
// que se ven en las fotos no van.

const BLANCO = 0xf4f2ec;
/** El yeso es del mismo blanco del muro. Va apenas más oscuro para que se lea también en la sombra. */
const YESO = 0xe6e3da;
const VENTANA = 0x5b3423;
const VIDRIO = 0x59605f;
const NEGRO = 0x211f1e;
const ADENTRO = 0x3a322d;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO, piedra: YESO } as const;

const LARGO = 26.8;
const ALTO = 8.4;
const ALTO_DEL_ALA = 7.3;
/** Hasta dónde llega, por la carrera 9, la parte que da a la plazoleta. */
const FONDO = 10.3;
const PUNTA: Coordenada = [-76.6082575, 2.443313];
const enLaPlazoleta = sobreLaCalle([-76.6084854, 2.4433903], PUNTA);

// --- La plazoleta: siete ejes parejos a lado y lado del centro ---

const PORTONES = [-10.75, 10.75] as const;
const REJAS = [-6.55, 6.55] as const;
const PUERTAS = [-2.75, 2.75] as const;
const TRES = [-2.75, 0, 2.75] as const;
const CUATRO = [...PORTONES, ...REJAS] as const;
const SIETE = [...CUATRO, ...TRES] as const;
const ALFEIZAR = 5;

const reflejo = (mitad: Trazo): Trazo => [
  ...mitad,
  ...mitad.toReversed().map(([x, y]) => [-x, y] as const),
];

/** Una moldura con su remate, que sale más. */
const cornisa = (
  en: readonly number[],
  ancho: number,
  base: number,
  alto: number,
  vuelo: number,
): readonly Detalle[] => [
  relieve(en, ancho - 0.12, base, alto * 0.55, vuelo * 0.5, YESO),
  relieve(en, ancho, base + alto * 0.55, alto * 0.45, vuelo, YESO),
];

/** Dos hojas de madera con cuatro vidrios cada una. */
const deDosHojas: Detalle = {
  tipo: 'vano',
  en: SIETE,
  ancho: 1.25,
  base: ALFEIZAR,
  alto: 1.95,
  fondo: 0.16,
  color: VIDRIO,
  dentro: [
    {
      tipo: 'relieve',
      en: [0],
      ancho: 1.25,
      base: ALFEIZAR,
      alto: 1.95,
      vuelo: 0.06,
      borde: 0.1,
      color: VENTANA,
    },
    plano([0], ALFEIZAR, 0.05, tabla(0.14, 1.95), VENTANA),
    ...[0.62, 1.03, 1.44].map((alto) =>
      plano([0], ALFEIZAR + alto, 0.045, tabla(1.25, 0.05), VENTANA),
    ),
  ],
};

/** El frontón partido de las cuatro ventanas de las puntas, con su óvalo en el medio. */
const frontonPartido: readonly Detalle[] = [
  relieve(CUATRO, 1.6, 7.08, 0.12, 0.12, YESO),
  relieve(
    CUATRO.flatMap((en) => [en - 0.72, en + 0.72]),
    0.16,
    6.72,
    0.36,
    0.09,
    YESO,
  ),
  {
    tipo: 'silueta',
    en: CUATRO,
    base: 7.4,
    puntos: reflejo([
      [-0.98, 0.13],
      [-0.98, 0],
      [0, 0.3],
    ]).concat([[0, 0.43]]),
    vuelo: 0.15,
    fondo: 0,
    color: YESO,
  },
  {
    tipo: 'silueta',
    en: CUATRO,
    base: 7.56,
    puntos: reflejo([
      [-0.13, 0],
      [-0.2, 0.22],
      [-0.12, 0.38],
      [-0.02, 0.5],
    ]),
    vuelo: 0.2,
    fondo: 0,
    color: YESO,
  },
];

const ONDAS = 14;
const LARGO_DE_LAS_ONDAS = 7.2;

/** Las tres ventanas del medio van unidas: pilastras, una cornisa con ondas encima y un frontón en el centro. */
const enElMedio: readonly Detalle[] = [
  relieve(
    TRES.flatMap((en) => [en - 0.82, en + 0.82]),
    0.24,
    ALFEIZAR,
    2.12,
    0.08,
    YESO,
  ),
  ...cornisa([0], 7.5, 7.12, 0.26, 0.24),
  plano(
    [0],
    7.38,
    0.04,
    [
      [-LARGO_DE_LAS_ONDAS / 2, 0],
      ...Array.from({ length: ONDAS }, (_, i) => {
        const paso = LARGO_DE_LAS_ONDAS / ONDAS;
        const x = i * paso - LARGO_DE_LAS_ONDAS / 2;
        return [
          [x + paso * 0.2, 0.13],
          [x + paso * 0.8, 0.13],
          [x + paso, 0.05],
        ] as const;
      }).flat(),
      [LARGO_DE_LAS_ONDAS / 2, 0],
    ],
    YESO,
  ),
  {
    tipo: 'silueta',
    en: [0],
    base: 7.38,
    puntos: [
      [-1.25, 0],
      [0, 0.62],
      [1.25, 0],
    ],
    vuelo: 0.2,
    fondo: 0,
    color: YESO,
  },
  plano(
    [0],
    7.46,
    0.21,
    [
      [-0.82, 0],
      [0, 0.4],
      [0.82, 0],
    ],
    BLANCO,
  ),
];

/** Bajo cada ventana, unos balaustres entre dos pedestales; y las dos molduras que recorren el frente. */
const antepecho: readonly Detalle[] = [
  ...cornisa([0], LARGO, 3.78, 0.26, 0.26),
  ...cornisa([0], LARGO, 4.8, 0.2, 0.2),
  relieve(
    SIETE.flatMap((en) => [en - 0.82, en + 0.82]),
    0.34,
    4.04,
    0.76,
    0.12,
    YESO,
  ),
  // El fondo en sombra: sin él, los balaustres blancos se pierden contra el muro.
  plano(SIETE, 4.2, 0.006, tabla(1.3, 0.55), 0xbdb8ac),
  // Con `baranda` y sin vuelo, los balaustres quedan metidos en el muro. Planos pesan menos y dejan ver la silueta.
  plano(
    SIETE.flatMap((en) => [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((i) => en + i * 0.205)),
    4.2,
    0.05,
    reflejo([
      [-0.065, 0],
      [-0.035, 0.08],
      [-0.075, 0.2],
      [-0.03, 0.42],
      [-0.065, 0.55],
    ]),
    BLANCO,
  ),
];

const barra = (centro: readonly [number, number], medidas: readonly [number, number]): Pieza => ({
  forma: 'caja',
  centro: [centro[0], centro[1], 0],
  medidas: [medidas[0], medidas[1], 0.03],
  color: NEGRO,
});

const ANCHO_DEL_PORTON = 1.85;
const ALTO_DEL_PORTON = 3.35;

/** Portón de hierro: barrotes, una franja calada arriba y, en cada hoja, un medio arco que sube hacia la otra. */
const portones: readonly Detalle[] = [
  ventanas(PORTONES, 0, ALTO_DEL_PORTON, ANCHO_DEL_PORTON, ADENTRO),
  {
    tipo: 'adorno',
    en: PORTONES,
    base: 0,
    separacion: 0.02,
    piezas: [
      ...[-0.9, -0.68, -0.45, -0.23, 0, 0.23, 0.45, 0.68, 0.9].map((x) =>
        barra([x, 1.4], [Math.abs(x) === 0.9 || x === 0 ? 0.07 : 0.03, 2.8]),
      ),
      ...[0.1, 0.95, 1.15, 2.8, 3.28].map((y) => barra([0, y], [ANCHO_DEL_PORTON, 0.05])),
      {
        forma: 'tubo',
        puntos: [
          [[-0.88, 2.05, 0.02], 0.03],
          [[-0.62, 2.42, 0.02], 0.03],
          [[0, 2.62, 0.02], 0.03],
          [[0.62, 2.42, 0.02], 0.03],
          [[0.88, 2.05, 0.02], 0.03],
        ],
        lados: 3,
        color: NEGRO,
      },
      // La franja de arriba, de anillos alargados: aquí son rombos.
      ...[-0.69, -0.23, 0.23, 0.69].map(
        (x): Pieza => ({
          forma: 'tubo',
          puntos: [
            [[x, 2.82, 0], 0.018],
            [[x - 0.16, 3.04, 0], 0.018],
            [[x, 3.26, 0], 0.018],
            [[x + 0.16, 3.04, 0], 0.018],
            [[x, 2.82, 0], 0.018],
          ],
          lados: 3,
          color: NEGRO,
        }),
      ),
    ],
  },
  relieve(
    PORTONES.flatMap((en) => [en - 1.22, en + 1.22]),
    0.5,
    0,
    3.3,
    0.1,
    YESO,
  ),
  ...cornisa(
    PORTONES.flatMap((en) => [en - 1.22, en + 1.22]),
    0.66,
    3.3,
    0.2,
    0.2,
  ),
];

const VANO_DE_ABAJO = { marco: 0.2, piedra: YESO } as const;

/** Lo que sostiene la marquesina de hierro de cada puerta: dos ménsulas y la varilla que las une. */
const marquesina: Detalle = {
  tipo: 'adorno',
  en: PUERTAS,
  base: 3.05,
  piezas: [
    ...([-1, 1] as const).map(
      (lado): Pieza => ({
        forma: 'tubo',
        puntos: [
          [[lado * 0.92, 0, 0.03], 0.02],
          [[lado * 0.92, 0.16, 0.24], 0.02],
          [[lado * 0.92, 0.42, 0.34], 0.02],
        ],
        lados: 3,
        color: NEGRO,
      }),
    ),
    { forma: 'caja', centro: [0, 0.42, 0.34], medidas: [1.86, 0.04, 0.04], color: NEGRO },
  ],
};

const abajo: readonly Detalle[] = [
  ...portones,
  conMarco(REJAS, { ancho: 1, base: 0.98, alto: 2.1, hoja: 0x4a2c20, ...VANO_DE_ABAJO }),
  rejas(REJAS, 0.98, 2.1, 1),
  conMarco(PUERTAS, { ancho: 1, base: 0, alto: 3.1, hoja: MADERA, ...VANO_DE_ABAJO }),
  // El montante, más claro que la hoja.
  relieve(PUERTAS, 1, 2.5, 0.08, 0.02, VENTANA),
  ...cornisa([...REJAS, ...PUERTAS], 1.75, 3.44, 0.2, 0.24),
  marquesina,
];

/** La piedra de la esquina, a la vista donde falta el pañete. `hacia` dice para dónde se aleja de la esquina. */
const piedraDeLaEsquina = (en: number, hacia: 1 | -1, ancho = 1): Detalle =>
  plano(
    [en],
    0,
    0.06,
    (
      [
        [0, 0],
        [0.75, 0],
        [0.75, 1.35],
        [0.56, 1.35],
        [0.56, 2],
        [0.28, 2],
        [0.28, 2.45],
        [0, 2.45],
      ] as const
    ).map(([lado, alto]) => [hacia * lado * ancho, alto] as const),
    0xb5aa97,
  );

/** Ventana poco hundida: si se hunde más, de lado se ve el canto blanco y no la sombra. */
const deReja = (
  en: readonly number[],
  base: number,
  alto: number,
  ancho: number,
): readonly Detalle[] => [
  { tipo: 'vano', en, ancho, base, alto, fondo: 0.1, color: ADENTRO },
  rejas(en, base, alto, ancho),
];

/** El zócalo se corta en cada puerta. */
const ZOCALO = [
  [-13.4, -12.22],
  [-9.28, -3.45],
  [-2.05, 2.05],
  [3.45, 9.28],
] as const;

/** Los reflectores cálidos bajo el alero, en un video de Alejandro (31-12-2026). Van entre ventana y ventana. */
const reflectores: Detalle = {
  tipo: 'adorno',
  en: [-8.65, -4.65, 4.65, 8.65],
  base: ALTO - 0.8,
  separacion: 0.45,
  piezas: [{ forma: 'caja', centro: [0, 0, 0], medidas: [0.24, 0.14, 0.16], color: NEGRO }],
  foco: { grupo: 'iglesias', radio: 5, fuerza: 0.75, lampara: { altura: 0.05, radio: 0.11 } },
};

const frente: readonly Detalle[] = [
  reflectores,
  deDosHojas,
  ...frontonPartido,
  ...enElMedio,
  ...antepecho,
  ...abajo,
  ...ZOCALO.flatMap(([desde, hasta]) => {
    const en = [(desde + hasta) / 2];
    return [
      relieve(en, hasta - desde, 0, 0.82, 0.05, YESO),
      relieve(en, hasta - desde, 0.82, 0.1, 0.1, YESO),
    ];
  }),
  // Las pilastras que separan las puntas del tramo del medio.
  relieve([-13.08, -8.65, 8.65, 13.08], 0.5, 4.04, ALTO - 4.4, 0.1, YESO),
  relieve([-13.08, -8.65, 8.65, 13.08], 0.62, ALTO - 0.62, 0.16, 0.16, YESO),
  // La esquina con la carrera 9 tiene la piedra a la vista, escalonada.
  piedraDeLaEsquina(LARGO / 2, -1),
  canal(LARGO, ALTO),
  desagues([4.7], ALTO),
  bajantes([-13.3], ALTO, 0.2),
];

/** La casa que mira a la plazoleta. Por la carrera 9 es un muro casi liso. */
const casaDeLaPlazoleta: Cuerpo = {
  // La mitad de lo normal: es un cuerpo largo y con 6 mm las partes suman de más.
  contorno: asomar(
    [
      enLaPlazoleta(0, 0),
      enLaPlazoleta(LARGO, 0),
      enLaPlazoleta(LARGO, -FONDO),
      enLaPlazoleta(0, -FONDO),
    ],
    0.003,
  ),
  altura: ALTO,
  techo: 'teja',
  colores: COLORES,
  frentes: [
    { mira: 'sur', pisos: [], detalles: frente },
    {
      mira: 'oriente',
      pisos: [],
      detalles: [
        ...deReja([-1.15], 3.1, 2.1, 0.7),
        ...deReja([4], 5.7, 1.5, 0.8),
        // En la foto se ve la cara de la plazoleta. Que la piedra dé la vuelta es estimado.
        piedraDeLaEsquina(-FONDO / 2, 1, 0.6),
        canal(FONDO, ALTO),
        bajantes([4.9], ALTO, 0.2),
      ],
    },
  ],
};

// --- La carrera 9: un ala larga y más baja. Se mide desde su punta norte ---

const LARGO_DEL_ALA = 53.6 - FONDO;
const enElAla = alSur(0, LARGO_DEL_ALA);
const ALTAS = enElAla([7.2, 11.1, 15.2, 20.1, 24.5, 28.4, 32.6, 36.7, 40.9]);
const [ANCHA, ANGOSTA] = [enElAla([11]), enElAla([15.1])];
const PORTON = enElAla([6.4]);
/** Ahí el andén va 2,37 m por debajo del piso de la casa y el portón baja hasta él: en la foto mide unos 3 m en total. */
const ALTO_SOBRE_EL_PISO = 3 - 2.37;
/** Las dos ventanas de abajo también llegan casi al andén. A cada una se le resta lo que él baja en su puesto. */
const ALTO_DE_LAS_BAJAS = 2.35;

const carrera9: readonly Detalle[] = [
  ...deReja(ALTAS, 3.6, 2.1, 0.95),
  ...deReja(ANCHA, 0, ALTO_DE_LAS_BAJAS - 2.14, 1.05),
  ...deReja(ANGOSTA, 0, ALTO_DE_LAS_BAJAS - 1.96, 0.7),
  ventanas(PORTON, 0, ALTO_SOBRE_EL_PISO, 2.5, 0x5a4030),
  relieve(PORTON, 0.05, 0, ALTO_SOBRE_EL_PISO, 0.012, 0x33241c),
  // No es un canal: es el borde de los canes, que en esta parte son oscuros.
  canal(LARGO_DEL_ALA, ALTO_DEL_ALA, 0x3b2c22),
];

export const escuelaTaller: Receta = {
  altura: ALTO_DEL_ALA,
  fachada: {
    techo: 'teja',
    colores: COLORES,
    // Los otros dos lados son medianeras: una casa por el norte y la iglesia por el occidente.
    ciegos: ['norte', 'occidente'],
    frentes: [{ mira: 'oriente', pisos: [], detalles: carrera9 }],
    cuerpos: [casaDeLaPlazoleta],
  },
};
