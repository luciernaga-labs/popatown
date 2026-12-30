import type { Coordenada, Detalle } from '@popatown/core';
import { bajantes, desagues, faroles, materas } from './adornos.ts';
import {
  alNorte,
  alSur,
  balcones,
  barandas,
  casona,
  entre,
  PIEDRA,
  parejos,
  puertas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import type { Receta } from './receta.ts';

// Calle 5, de la carrera 4 a la 3. Los puestos salen de catorce fotos seguidas de augusto_ibarra
// (06-08-2016), ajustadas con la posición de cada foto y las esquinas de OpenStreetMap: ±1,5 m en los
// linderos y ±0,5 m entre un vano y el siguiente. La esquina sur se miró en cuatro de kaxtillo
// (29-07-2016) y los remates en una de Bernard Gagnon (19-01-2020). Las alturas salen de la misma cuenta,
// con ±10 %. Los vuelos y los fondos son estimados.
// Los muros de la calle se corrieron a lo ancho, hasta 3,6 m, para dejarla derecha y de 10 m: ver `cuadras`.

const BLANCO = 0xf4f3ef;
const HIERRO = 0x1e1c1c;
const TEJA = 0x7a5545;
const MADERA = 0x3b2a22;

// --- Edificio de la esquina norte con la carrera 4 ---

const ALERO_NUEVO = 10;
const EJES_NUEVOS = parejos(34, 10);
const EJES_CARRERA_4 = parejos(21, 6);

const pisosNuevos = (en: readonly number[]): readonly Detalle[] => [
  ventanas(en, 0, 2.7, 1.1),
  { tipo: 'relieve', base: 3.65, alto: 0.25, vuelo: 0.12 },
  // Puertas altas y angostas, cada una con su cornisa.
  ventanas(en, 4, 2.6, 0.95),
  { ...barandas(en, 1.5, 4, 0.95, 0.3), cantidad: 5 },
  { tipo: 'relieve', en, ancho: 1.6, base: 6.75, alto: 0.2, vuelo: 0.2 },
  // La hilera de rendijas bajo el alero.
  ventanas(en, 7.7, 1.35, 0.4),
  { tipo: 'relieve', base: 9.2, alto: 0.2, vuelo: 0.12 },
  { tipo: 'relieve', base: 9.4, alto: 0.2, vuelo: 0.28 },
];

/**
 * En 2016 era una obra de concreto; en 2020 ya está terminado. OpenStreetMap deja el lote vacío y le da
 * a este edificio un patio de la casa vecina. De la foto de 2020 son el volumen, las puertas angostas con
 * cornisa, la hilera de arriba y el alero. La cantidad de ejes, el primer piso y el costado de la
 * carrera 4 son estimados.
 */
const edificioNuevo: Receta = {
  ...casona(
    ALERO_NUEVO,
    { muro: 0xf6f5f1, techo: 0x80583f, hierro: HIERRO },
    {
      sur: [
        ...pisosNuevos(EJES_NUEVOS),
        desagues(entre(EJES_NUEVOS, [0, 2, 4, 6, 8]), ALERO_NUEVO),
      ],
      occidente: pisosNuevos(EJES_CARRERA_4),
    },
  ),
  contorno: [
    [-76.6042043, 2.440791],
    [-76.6041423, 2.4409692],
    [-76.6038561, 2.4408738],
    [-76.6038734, 2.4408189],
    [-76.6039121, 2.4407018],
  ],
};

// --- Dos casas de un piso, acera norte ---

const ALERO_BAJO = 4.5;
/** Donde se ve la junta entre las dos casas. */
const JUNTA = 49.8;
const enLaPrimera = alNorte(38.7, JUNTA);
const enLaSegunda = alNorte(JUNTA, 66.9);
const [PORTON = 0] = enLaSegunda([52.1]);
const [ARCO = 0] = enLaSegunda([65.2]);

const PRIMERA: readonly Coordenada[] = [
  [-76.6039121, 2.4407018],
  [-76.6038166, 2.4406727],
  [-76.6037798, 2.4407867],
  [-76.6038154, 2.4407994],
  [-76.6038734, 2.4408189],
];

/**
 * OpenStreetMap las dibuja en un solo contorno, que empieza 4 m más al oriente que en las fotos. La
 * primera es un cuerpo aparte para que se note dónde termina.
 */
const casasBajas: Receta = {
  contorno: [
    [-76.6039121, 2.4407018],
    [-76.6038734, 2.4408189],
    [-76.6038154, 2.4407994],
    [-76.6037675, 2.4409394],
    [-76.6036891, 2.440913],
    [-76.603674, 2.4409581],
    [-76.6035692, 2.4409228],
    [-76.60358, 2.4408914],
    [-76.6036152, 2.4407856],
    [-76.6036272, 2.4407506],
    [-76.603637, 2.4407225],
    [-76.6036696, 2.4406278],
    [-76.6038166, 2.4406727],
  ],
  altura: ALERO_BAJO,
  fachada: {
    techo: 'teja',
    colores: { muro: BLANCO, techo: TEJA, carpinteria: 0x2a211d, hierro: HIERRO },
    frentes: [
      {
        mira: 'sur',
        pisos: [],
        detalles: [
          {
            tipo: 'vano',
            en: [PORTON],
            ancho: 1.8,
            base: 0,
            alto: 2.5,
            fondo: 0.35,
            color: MADERA,
          },
          ...ventanasDeReja(enLaSegunda([57.6, 61.7]), 0.95, undefined, 1.05, 2.2),
          // Portal grande de medio punto, con marco oscuro.
          {
            tipo: 'vano',
            en: [ARCO],
            ancho: 1.9,
            base: 0,
            alto: 3.2,
            forma: 'arco',
            fondo: 0.4,
            color: MADERA,
            marco: { ancho: 0.22, color: 0x6d5f54 },
          },
          faroles([PORTON - 0.9, ...enLaSegunda([59.7])], 2.75),
          desagues(enLaSegunda([51, 59.2]), ALERO_BAJO),
        ],
      },
    ],
    cuerpos: [
      {
        contorno: PRIMERA,
        altura: 4.7,
        techo: 'teja',
        colores: { muro: 0xf1efe9, techo: 0x82604e, carpinteria: 0x2a211d, hierro: HIERRO },
        frentes: [
          {
            mira: 'sur',
            pisos: [],
            detalles: [
              ...ventanasDeReja(enLaPrimera([41, 47.7]), 1, undefined, 1.05, 2.2),
              ventanas(enLaPrimera([44.2]), 0, 2.45, 1.1),
              faroles(enLaPrimera([40.1]), 2.8),
              desagues(enLaPrimera([42.7]), 4.7),
            ],
          },
        ],
      },
    ],
  },
};

// --- Casa de dos pisos con los vanos disparejos ---

const enLaDispareja = alNorte(66.9, 78.8);
const DINTEL = 0x4a413b;
const conDintel = (en: readonly number[], ancho: number, base: number): Detalle => ({
  tipo: 'relieve',
  en,
  ancho,
  base,
  alto: 0.35,
  vuelo: 0.1,
  color: DINTEL,
});

/** Lisa, sin molduras: arriba una puerta con balcón angosto y dos ventanas muy altas. */
const casaDispareja: Receta = {
  ...casona(
    8,
    { muro: 0xefeeec, techo: 0x755141, hierro: HIERRO },
    {
      sur: [
        ventanas(enLaDispareja([68.7, 71]), 0, 2.4, 1.05),
        conDintel(enLaDispareja([68.7, 71]), 1.5, 2.4),
        ventanas(enLaDispareja([74.1, 76.7]), 1.3, 1.2, 1),
        conDintel(enLaDispareja([74.1, 76.7]), 1.35, 2.5),
        ventanas(enLaDispareja([69.6]), 3.2, 2.5, 1.05),
        { ...barandas(enLaDispareja([69.6]), 1.4, 3.2, 0.95, 0.3), cantidad: 5 },
        ventanas(enLaDispareja([74.1, 76.5]), 3.2, 2.1, 0.6),
        faroles(enLaDispareja([69.85]), 2.75, 0.5),
        bajantes(enLaDispareja([72.4]), 8, 3),
      ],
      // Las dos ventanas que asoman sobre el techo de la casa vecina.
      occidente: [ventanas([1.2, 4.2], 6.5, 1.05, 0.9)],
    },
  ),
  contorno: [
    [-76.6035669, 2.4405965],
    [-76.6036692, 2.4406277],
    [-76.6036369, 2.4407225],
    [-76.6036274, 2.4407507],
    [-76.6035261, 2.4407166],
  ],
};

// --- Casa de los cinco balcones, esquina con la carrera 3 ---

const CORNISA = 9.8;
const PISO_ALTO = 5.2;
const enLosBalcones = alNorte(78.8, 98.2);
const EJES = enLosBalcones([80.7, 84, 87.8, 91.5, 95.7]);
const [VENTANA_A = 0, VENTANA_B = 0, PUERTA_C = 0, PUERTA_D = 0, VENTANA_E = 0] = EJES;

const arcos = (
  en: readonly number[],
  ancho: number,
  base: number,
  alto: number,
  marco: number,
  color?: number,
): Detalle => ({
  tipo: 'vano',
  en,
  ancho,
  base,
  alto,
  forma: 'arco',
  fondo: 0.25,
  marco: { ancho: marco },
  ...(color !== undefined && { color }),
});

/** Moldura entre pisos y cornisa de dientes: dan la vuelta a la esquina. */
const molduras: readonly Detalle[] = [
  { tipo: 'relieve', base: PISO_ALTO - 0.45, alto: 0.2, vuelo: 0.18 },
  { tipo: 'relieve', base: PISO_ALTO - 0.25, alto: 0.25, vuelo: 0.5 },
  { tipo: 'relieve', base: CORNISA - 1.2, alto: 0.16, vuelo: 0.08 },
  { tipo: 'relieve', base: CORNISA - 0.65, alto: 0.25, vuelo: 0.25, denticulos: true },
  { tipo: 'relieve', base: CORNISA - 0.4, alto: 0.4, vuelo: 0.55, color: 0xdedbd4 },
];

const pilastras = (en: readonly number[], ancho: number): Detalle => ({
  tipo: 'relieve',
  en,
  ancho,
  base: PISO_ALTO,
  alto: CORNISA - 1.2 - PISO_ALTO,
  vuelo: 0.12,
});

const LARGO_CARRERA_3 = 22.56;
const COLORES_DE_LOS_BALCONES = {
  muro: 0xf3f2ee,
  techo: 0x6f4d3f,
  carpinteria: 0x2b2624,
  hierro: HIERRO,
  piedra: 0xf8f7f3,
};

// Por la carrera 3 la misma casa sigue 49,5 m. En metros desde la esquina de la calle 5, que queda a la
// izquierda. Los dos primeros balcones se midieron desde la calle 5; los otros, sobre fotos de la carrera
// (kaxtillo, 17-08-2018), donde van a paso parejo: puede sobrar o faltar uno.
const BALCONES_CARRERA_3 = [5.3, 11, 15.5, 20, 24.5, 29, 33.4, 37.9, 42.4, 46.9];
const VENTANAS_DE_ARCO = [2.7, 19, 29.7, 34.3, 43];
const PUERTAS_DE_ARCO = [13.8, 24, 46.5];
const VENTANA_DE_REPISA = 7.9;
const PORTON_DE_ARCO = 38.2;
const FAROLES_CARRERA_3 = [10.6, 31.9, 44.8];

/** El tramo que le toca a cada edificio en que OpenStreetMap parte esa fachada. */
export function fachadaDeLosBalcones(desde: number, hasta: number) {
  const en = (puestos: readonly number[]) =>
    puestos.filter((p) => p >= desde && p < hasta).map((p) => p - (desde + hasta) / 2);
  const altos = en(BALCONES_CARRERA_3);
  const bajas = en(VENTANAS_DE_ARCO);
  const deRepisa = en([VENTANA_DE_REPISA]);
  const detalles: readonly Detalle[] = [
    ...molduras,
    pilastras(en([0.45, 49.2]), 0.6),
    arcos(altos, 1.6, PISO_ALTO, 2.9, 0.3),
    { ...barandas(altos, 2.3, PISO_ALTO, 1, 0.5), cantidad: 8 },
    arcos(bajas, 1, 1.2, 2.5, 0.12),
    { ...barandas(bajas, 1, 1.2, 1.9, 0.12), cantidad: 5 },
    arcos(deRepisa, 1.2, 0.8, 3, 0.16),
    { ...barandas(deRepisa, 1.2, 0.8, 0.8, 0), cantidad: 5 },
    { tipo: 'relieve', en: deRepisa, ancho: 1.8, base: 0.62, alto: 0.18, vuelo: 0.2 },
    arcos(en(PUERTAS_DE_ARCO), 1.05, 0, 3.1, 0.12),
    arcos(en([PORTON_DE_ARCO]), 1.7, 0, 3.5, 0.16, 0x5b3a26),
    faroles(en(FAROLES_CARRERA_3), 2.75, 0.75),
  ];
  return {
    altura: CORNISA,
    colores: COLORES_DE_LOS_BALCONES,
    detalles: detalles.filter((detalle) => !('en' in detalle) || detalle.en?.length !== 0),
  };
}

/** La teja empieza un metro adentro: por la calle remata la cornisa. */
const TEJADO: readonly Coordenada[] = [
  [-76.6035565, 2.440602],
  [-76.6034056, 2.4405558],
  [-76.6033461, 2.4407318],
  [-76.6034945, 2.4407827],
];

const casaDeLosBalcones: Receta = {
  altura: CORNISA,
  fachada: {
    techo: 'plano',
    colores: COLORES_DE_LOS_BALCONES,
    frentes: [
      {
        mira: 'sur',
        pisos: [],
        detalles: [
          ...molduras,
          arcos([VENTANA_A, VENTANA_B, VENTANA_E], 0.9, 1.9, 2.4, 0.1),
          arcos([PUERTA_C, PUERTA_D], 0.95, 0, 3.5, 0.1),
          arcos(EJES, 1.05, PISO_ALTO, 2.9, 0.16),
          { ...barandas(EJES, 1.75, PISO_ALTO, 1, 0.5), cantidad: 5 },
          pilastras([...entre(EJES, [0, 1, 2, 3]), 9.25, -9.35], 0.5),
          faroles([...entre(EJES, [1]), ...entre(EJES, [3])], 2.75),
        ],
      },
      {
        mira: 'oriente',
        pisos: [],
        detalles: fachadaDeLosBalcones(0, LARGO_CARRERA_3).detalles,
      },
    ],
    cuerpos: [
      {
        contorno: TEJADO,
        desde: CORNISA,
        altura: CORNISA + 0.45,
        techo: 'teja',
        colores: { muro: 0xf3f2ee, techo: 0x6f4d3f },
        frentes: [],
      },
    ],
  },
};

// --- Universidad Autónoma, esquina sur con la carrera 4 ---

const ALERO_ESQUINA = 7.9;
const PISO_ESQUINA = 4.2;
const OCRE = 0xb9945c;
const SILLAR = 0x8f8778;
const enLaAutonoma = alSur(1.5, 30.9);
/** Los cuatro del oriente están medidos; los otros siguen la misma distancia. */
const BALCONES_ESQUINA = enLaAutonoma([4.2, 7.9, 11.5, 15, 18.4, 21.8, 26, 29.2]);
const [PORTADA_ESQUINA = 0] = enLaAutonoma([7.9]);

const LARGO_CARRERA_4 = 35.84;
/** De metros desde la esquina de la calle 5, que queda a la izquierda, a metros desde el centro. */
const enLaCarrera4 = [2.7, 6.3, 9.9, 13.5].map((puesto) => puesto - LARGO_CARRERA_4 / 2);

const pisoAlto = (en: readonly number[]): readonly Detalle[] => [
  { tipo: 'relieve', base: PISO_ESQUINA - 0.35, alto: 0.33, vuelo: 0.12, color: OCRE },
  ...balcones(en, { piso: PISO_ESQUINA, ancho: 1.6, barrotes: 5, color: MADERA }),
];

/** Sillares a la vista, escalonados. */
const sillares = (orilla: number, hacia: 1 | -1): readonly Detalle[] =>
  (
    [
      [1.5, 0, 0.8],
      [1, 0.8, 0.8],
      [1.3, 1.6, 0.7],
      [0.7, 2.3, 0.7],
    ] as const
  ).map(([ancho, base, alto], i) => ({
    tipo: 'relieve',
    en: [orilla + (hacia * ancho) / 2],
    ancho,
    base,
    alto,
    vuelo: 0.04,
    color: i % 2 === 0 ? SILLAR : 0xa08d6c,
  }));

const portadaDeEsquina: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: [PORTADA_ESQUINA],
    ancho: 1.7,
    base: 0,
    alto: 2.85,
    fondo: 0.4,
    color: MADERA,
  },
  ...(
    [
      [-1.15, 0.55, 0, 2.85, 0.18],
      [1.15, 0.55, 0, 2.85, 0.18],
      [0, 2.85, 2.85, 0.4, 0.2],
      [0, 3.2, 3.25, 0.15, 0.38],
    ] as const
  ).map(
    ([lado, ancho, base, alto, vuelo]): Detalle => ({
      tipo: 'relieve',
      en: [PORTADA_ESQUINA + lado],
      ancho,
      base,
      alto,
      vuelo,
      color: 0x6f6a68,
    }),
  ),
];

/** Lo que sale la teja: el tímpano va por fuera para que ella no lo cruce. */
const HASTA_EL_ALERO = 0.95;

/** El muro del oriente sube en punta sobre la casa vecina, con un ojo redondo. Su alto es estimado. */
const timpano: readonly Detalle[] = [
  {
    tipo: 'silueta',
    en: [0],
    base: 4.4,
    puntos: [
      [-7.54, 0],
      [-7.54, ALERO_ESQUINA - 4.7],
      [0, ALERO_ESQUINA - 1.5],
      [7.54, ALERO_ESQUINA - 4.7],
      [7.54, 0],
    ],
    vuelo: HASTA_EL_ALERO,
    fondo: HASTA_EL_ALERO + 0.1,
  },
  {
    tipo: 'silueta',
    en: [0],
    base: 8.6,
    puntos: Array.from({ length: 10 }, (_, i) => {
      const giro = Math.PI - (i * Math.PI) / 5;
      return [Math.cos(giro) * 0.42, Math.sin(giro) * 0.42] as const;
    }),
    vuelo: HASTA_EL_ALERO + 0.03,
    fondo: 0,
    color: 0x2c2826,
  },
];

const autonoma: Receta = {
  ...casona(
    ALERO_ESQUINA,
    // Las ménsulas toman el color de la piedra.
    { muro: 0xf5f3ee, techo: 0x7c5343, hierro: HIERRO, piedra: OCRE },
    {
      norte: [
        ...pisoAlto(BALCONES_ESQUINA),
        ...ventanasDeReja(
          enLaAutonoma([4.2, 11.5, 15, 18.4, 21.8, 26, 29.2]),
          0.95,
          undefined,
          1.25,
          2.3,
        ),
        ...portadaDeEsquina,
        materas(BALCONES_ESQUINA, PISO_ESQUINA + 1, 0xb5473a),
        faroles([PORTADA_ESQUINA - 1.8, PORTADA_ESQUINA + 1.8, ...enLaAutonoma([24])], 2.5),
        bajantes(entre(BALCONES_ESQUINA, [0, 2, 4, 6]), ALERO_ESQUINA, PISO_ESQUINA),
        ...sillares(14.7, -1),
      ],
      // Solo se miraron los cuatro ejes junto a la esquina.
      occidente: [
        ...pisoAlto(enLaCarrera4),
        ...ventanasDeReja(enLaCarrera4, 0.95, undefined, 1.25, 2.3),
        ...sillares(-LARGO_CARRERA_4 / 2, 1),
      ],
      oriente: timpano,
    },
  ),
  // El de OpenStreetMap, con el muro de la calle 5 corrido y sin el quiebre de 10 cm sobre la carrera 4, que partía el muro en dos.
  contorno: [
    [-76.6041168, 2.4403219],
    [-76.6040775, 2.4404335],
    [-76.6042328, 2.4404881],
    [-76.6042064, 2.440563],
    [-76.6040518, 2.4405087],
    [-76.6040062, 2.4406362],
    [-76.6042591, 2.4407132],
    [-76.604367, 2.4404099],
    [-76.6042346, 2.4403633],
  ],
};

// --- Tres casas de un piso, acera sur ---

const enLaDeLasPortadas = alSur(30.9, 51.2);
const [PORTADA_BLANCA = 0] = enLaDeLasPortadas([37.1]);

/** Tres puertas distintas entre ventanas de reja. */
const casaDeTresPuertas: Receta = {
  ...casona(
    4.6,
    { muro: 0xf2efe8, techo: 0x84604e, hierro: 0x33261f },
    {
      norte: [
        ...ventanasDeReja(enLaDeLasPortadas([35, 39.8, 47.1]), 1.05, MADERA, 1.2, 2.1),
        // Puerta de madera entre jambas blancas anchas.
        {
          tipo: 'vano',
          en: [PORTADA_BLANCA],
          ancho: 1.1,
          base: 0,
          alto: 2.75,
          fondo: 0.35,
          color: 0x4f3c30,
          marco: { ancho: 0.3 },
        },
        puertas(enLaDeLasPortadas([43.7]), 1.15, 0x453226),
        ventanas(enLaDeLasPortadas([50.1]), 0, 2.6, 0.95, 0x7d6654),
        faroles(enLaDeLasPortadas([34.1, 43.1]), 2.6),
        desagues(enLaDeLasPortadas([32.6, 41.6, 48.7]), 4.6),
      ],
    },
  ),
  contorno: [
    [-76.6040062, 2.4406362],
    [-76.6038316, 2.4405829],
    [-76.6038839, 2.4404357],
    [-76.6040562, 2.4404964],
    [-76.6040518, 2.4405087],
  ],
};

const LADRILLO = 0x8b7b69;
const enLaDelZocalo = alSur(51.2, 77.2);
const [PORTADA_OSCURA = 0] = enLaDelZocalo([64.2]);
const [PUERTA_DE_ARCO = 0] = enLaDelZocalo([70.1]);
const VENTANAS_DEL_ZOCALO = enLaDelZocalo([54, 57.6, 61.1, 67.4, 73.1, 76.1]);

/** Zócalo de ladrillo viejo a la vista, interrumpido en las dos puertas. */
const casaDelZocalo: Receta = {
  ...casona(
    4.8,
    { muro: 0xf5f3ef, techo: 0x6e4c3e, hierro: 0x201a18, piedra: 0x2f2521 },
    {
      norte: [
        ...(
          [
            [51.25, 63.2],
            [65.2, 69.4],
            [70.8, 77.15],
          ] as const
        ).map(
          ([desde, hasta]): Detalle => ({
            tipo: 'relieve',
            en: enLaDelZocalo([(desde + hasta) / 2]),
            ancho: hasta - desde,
            base: 0,
            alto: 1,
            vuelo: 0.05,
            color: LADRILLO,
          }),
        ),
        ventanas(VENTANAS_DEL_ZOCALO, 1.12, 2.3, 1.15),
        // La reja sale del muro y descansa en un borde oscuro.
        { ...barandas(VENTANAS_DEL_ZOCALO, 1.2, 1.12, 2.3, 0.18), cantidad: 5 },
        {
          tipo: 'relieve',
          en: VENTANAS_DEL_ZOCALO,
          ancho: 0.95,
          base: 3.42,
          alto: 0.16,
          vuelo: 0.08,
          color: 0x2f2521,
        },
        {
          tipo: 'vano',
          en: [PORTADA_OSCURA],
          ancho: 1.3,
          base: 0,
          alto: 3,
          fondo: 0.35,
          color: 0x2a201c,
        },
        // Dos medias columnas de madera casi negra y un copete. Van cuadradas: solo esas toman el color.
        {
          tipo: 'columna',
          en: [PORTADA_OSCURA - 0.82, PORTADA_OSCURA + 0.82],
          forma: 'cuadrada',
          ancho: 0.26,
          base: 0,
          alto: 3,
          separacion: 0,
        },
        {
          tipo: 'silueta',
          en: [PORTADA_OSCURA],
          base: 3,
          puntos: [
            [-1, 0],
            [-1, 0.2],
            [-0.55, 0.3],
            [-0.3, 0.55],
            [0, 0.65],
            [0.3, 0.55],
            [0.55, 0.3],
            [1, 0.2],
            [1, 0],
          ],
          vuelo: 0.14,
          fondo: 0,
          color: 0x2f2521,
        },
        {
          tipo: 'vano',
          en: [PUERTA_DE_ARCO],
          ancho: 1.1,
          base: 0,
          alto: 2.95,
          forma: 'arco',
          fondo: 0.35,
          color: 0x3d2c23,
          marco: { ancho: 0.14, color: 0xf8f7f3 },
        },
        desagues(enLaDelZocalo([55.8, 62.7, 68.9, 74.6]), 4.8),
      ],
    },
  ),
  contorno: [
    [-76.6038316, 2.4405829],
    [-76.6036082, 2.4405148],
    [-76.603672, 2.440334],
    [-76.6036857, 2.4403389],
    [-76.6038924, 2.4404116],
    [-76.6038839, 2.4404357],
  ],
};

const ALERO_ULTIMO = 4.3;
const enLaUltima = alSur(77.2, 99.3);
const [PORTADA_OCRE = 0] = enLaUltima([87.2]);

/** La que llega a la carrera 3: dos puertas angostas, una portada de madera ocre y ventanas de reja. */
const ultimaCasa: Receta = {
  ...casona(
    ALERO_ULTIMO,
    { muro: 0xf6f4f0, techo: 0x86624f, hierro: HIERRO },
    {
      norte: [
        ...ventanasDeReja(enLaUltima([79.4, 82.4, 90.6, 97.4]), 1, undefined, 1.1, 2),
        ventanas(enLaUltima([80.9, 84.8, 93.4]), 0, 2.6, 0.85),
        {
          tipo: 'vano',
          en: [PORTADA_OCRE],
          ancho: 1.15,
          base: 0,
          alto: 2.75,
          fondo: 0.35,
          color: 0x6a5140,
        },
        // Pilastras blancas sobre una base gris.
        {
          tipo: 'relieve',
          en: [PORTADA_OCRE - 0.88, PORTADA_OCRE + 0.88],
          ancho: 0.5,
          base: 0,
          alto: 2.95,
          vuelo: 0.12,
        },
        {
          tipo: 'relieve',
          en: [PORTADA_OCRE - 0.88, PORTADA_OCRE + 0.88],
          ancho: 0.54,
          base: 0,
          alto: 0.95,
          vuelo: 0.15,
          color: PIEDRA,
        },
        faroles(enLaUltima([78.5, 86, 95.3]), 2.45),
        desagues(enLaUltima([81.7, 85.4, 92, 98.4]), ALERO_ULTIMO),
      ],
    },
  ),
  contorno: [
    [-76.6036082, 2.4405148],
    [-76.603418, 2.4404568],
    [-76.6034972, 2.4402314],
    [-76.6036986, 2.4403022],
    [-76.6036857, 2.4403389],
    [-76.603672, 2.440334],
  ],
};

export const calle5Carrera4: Readonly<Record<string, Receta>> = {
  'edificio-746033719': edificioNuevo,
  'conjunto-10303016': casasBajas,
  'edificio-746033735': casaDispareja,
  'edificio-746033736': casaDeLosBalcones,
  'edificio-94796882': autonoma,
  'edificio-746033718': casaDeTresPuertas,
  'conjunto-10303013': casaDelZocalo,
  'conjunto-10303012': ultimaCasa,
};
