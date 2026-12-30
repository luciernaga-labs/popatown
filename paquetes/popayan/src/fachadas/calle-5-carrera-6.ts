import type { Coordenada, Detalle, Rumbo } from '@popatown/core';
import { bajantes, desagues, faroles, matas, materas } from './adornos.ts';
import { casaEnLaCarrera5, piedraDeLaCasa } from './carrera-5.ts';
import { balcones, casona, entre, franja, PIEDRA, puertas, rejas, ventanas } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { piedrasDeEsquina } from './piezas.ts';
import type { Receta } from './receta.ts';
import { ala, ejesDe } from './torreon.ts';

// Calle 5, de la carrera 6 a la 5. Los puestos salen de diez fotos seguidas de kaxtillo (29-07-2016),
// ajustadas al largo de los dos muros en OpenStreetMap: ±1,5 m. La iglesia se miró en dos fotos de
// DavidSMSilva (16-01-2022) y la torre en una de Bernard Gagnon (19-01-2020). Las alturas se calcularon
// contra el alero de la casa vecina, con ±10 %. Los vuelos y los fondos son estimados.
// Los muros van sobre el ancho de la calle ya abierta, no donde los pone OpenStreetMap.

const MURO = 0xf4f3ef;
const MADERA = 0x5a3323;

/** Puertas de balcón, materas y ventanas de reja: el muro del costado norte es igual de esquina a esquina. */
const PISO = 4.1;
const VENTANA = { ancho: 1.15, base: 1.15, alto: 2.05 } as const;

export const balconesDelNorte = (en: readonly number[]) => [
  ...balcones(en, { piso: PISO, ancho: 1.5, barrotes: 5 }),
];

/** Ventana de reja con marco blanco grueso. La reja tiene curvas: va de barras rectas. */
export const ventanasDelNorte = (en: readonly number[]): readonly Detalle[] => [
  {
    tipo: 'vano',
    en,
    ...VENTANA,
    fondo: 0.25,
    marco: { ancho: 0.18 },
  },
  rejas(en, VENTANA.base, VENTANA.alto, VENTANA.ancho),
];

const LARGO_NORTE = 73.95;
/** De metros desde la esquina de la carrera 5 a metros desde el centro. Esa esquina queda a la derecha. */
const alNorte = (puestos: readonly number[]) => puestos.map((puesto) => LARGO_NORTE / 2 - puesto);
/** Hay un balcón sobre cada vano de abajo. */
const EJES = alNorte([
  72.3, 66.6, 62.7, 58.4, 54, 50.4, 46.3, 42.2, 37, 32.4, 27.6, 23.1, 18.7, 13.6, 9.1, 3.6,
]);
const [EJE_PORTADA = 0] = alNorte([66.6]);

const casaDelNorte: Receta = {
  ...casona(
    7,
    { muro: MURO, techo: 0x8a5a45, carpinteria: 0x2b211c, hierro: HIERRO },
    {
      sur: [
        franja(3.6, 0.3, 0.1),
        ...balconesDelNorte(EJES),
        // No todos tienen matera. Cuáles sí es estimado.
        materas(
          EJES.filter((_, i) => i % 3 !== 1),
          PISO + 1,
          0xb5473a,
        ),
        ...ventanasDelNorte(alNorte([72.3, 62.7, 58.4, 54, 42.2, 32.4, 18.7, 9.1, 3.6])),
        // Portones de madera con un recuadro encima.
        ventanas(alNorte([50.4, 46.3]), 0, 2.6, 1.9, MADERA),
        puertas(alNorte([37, 27.6, 23.1]), 1.25),
        {
          tipo: 'vano',
          en: alNorte([13.6]),
          ancho: 1.3,
          base: 0,
          alto: 2.8,
          forma: 'arco',
          fondo: 0.3,
        },
        ...portadaBaja(EJE_PORTADA),
        faroles([EJE_PORTADA - 1.95, EJE_PORTADA + 1.95, ...alNorte([52.4, 30, 6.3])], 2.65),
        desagues(entre(EJES, [0, 2, 4, 6, 8, 10, 12, 14]), 7),
        ...piedraDeLaCasa(LARGO_NORTE / 2, -1),
      ],
      oriente: casaEnLaCarrera5(balconesDelNorte, ventanasDelNorte),
    },
  ),
  // OpenStreetMap, con el muro sur en la línea de la calle.
  contorno: [
    [-76.605732, 2.4414173],
    [-76.6055688, 2.441363],
    [-76.6055426, 2.4414416],
    [-76.6057307, 2.4415041],
    [-76.605796, 2.4415259],
    [-76.6057715, 2.4415995],
    [-76.6057101, 2.4415791],
    [-76.6056974, 2.4416172],
    [-76.6054903, 2.4415483],
    [-76.6054692, 2.4416115],
    [-76.6050166, 2.4414609],
    [-76.6051419, 2.4410849],
    [-76.6057753, 2.4412872],
  ],
};

/** Portada de piedra oscura que cabe bajo la franja. */
function portadaBaja(en: number): readonly Detalle[] {
  const relieve = (
    puestos: readonly number[],
    ancho: number,
    base: number,
    alto: number,
    vuelo: number,
  ): Detalle => ({ tipo: 'relieve', en: puestos, ancho, base, alto, vuelo, color: PIEDRA });
  return [
    { tipo: 'vano', en: [en], ancho: 1.7, base: 0, alto: 2.85, fondo: 0.35, color: MADERA },
    relieve([en - 1.12, en + 1.12], 0.5, 0, 2.85, 0.16),
    relieve([en], 2.8, 2.85, 0.4, 0.18),
    relieve([en], 3.1, 3.25, 0.14, 0.32),
  ];
}

// --- La Encarnación ---

const BLANCO = 0xf1efea;
const PIEDRA_CAFE = 0x888176;
/** Verde casi negro. */
const HOJA = 0x222b27;
const BAJANTE = 0x26332e;
const CREMA = 0xe6d8b4;
const LADRILLO = 0xb9a897;

const LARGO_NAVE = 50.4;
/** De metros desde la esquina de la carrera 5, que aquí queda a la izquierda, a metros desde el centro. */
const enLaNave = (puestos: readonly number[]) => puestos.map((puesto) => puesto - LARGO_NAVE / 2);
const LARGO_ORIENTE = 10.76;
const PORTADAS = enLaNave([16.3, 28.9]);

/** Donde acaba el muro bajo, que es más grueso, y el alero. */
const REPISA = 5.65;
const ALERO = 11;

const cornisa = (tope: number, color = BLANCO): readonly Detalle[] => [
  { tipo: 'relieve', base: tope - 0.5, alto: 0.2, vuelo: 0.1, color },
  { tipo: 'relieve', base: tope - 0.3, alto: 0.3, vuelo: 0.26, color },
];

/** Ventana alta de arco rebajado. */
const altas = (en: readonly number[], ancho = 1, alto = 2): Detalle => ({
  tipo: 'vano',
  en,
  ancho,
  base: 6.35,
  alto,
  forma: 'rebajado',
  fondo: 0.35,
  color: 0x3a434a,
});

/** Arco de piedra entre pilastras, con friso, cornisa y un tejadillo que pasa la repisa. */
const portadaDeIglesia = (en: number): readonly Detalle[] => {
  const bloque = (ancho: number, base: number, alto: number, vuelo: number, color = PIEDRA_CAFE) =>
    ({ tipo: 'relieve', en: [en], ancho, base, alto, vuelo, color }) satisfies Detalle;
  return [
    {
      tipo: 'vano',
      en: [en],
      ancho: 1.9,
      base: 0,
      alto: 3.9,
      forma: 'arco',
      fondo: 0.45,
      color: HOJA,
      marco: { ancho: 0.28, color: PIEDRA_CAFE },
    },
    // La piedra entre el arco y las pilastras.
    ...([-1, 1] as const).map(
      (lado): Detalle => ({
        tipo: 'silueta',
        en: [en],
        base: 2.95,
        puntos: [
          [lado * 1.2, 0],
          [lado * 1.25, 1.45],
          [0, 1.45],
          [0, 1.2],
          [lado * 0.7, 0.75],
        ],
        vuelo: 0.05,
        fondo: 0,
        color: PIEDRA_CAFE,
      }),
    ),
    { ...bloque(0.52, 0, 4.4, 0.22), en: [en - 1.48, en + 1.48] },
    bloque(3.5, 4.4, 0.6, 0.2),
    // Triglifos rojizos del friso, juntos en una banda.
    bloque(3.1, 4.6, 0.2, 0.22, 0x7d5648),
    bloque(3.9, 5, 0.68, 0.42),
    bloque(4.2, 5.68, 0.12, 0.62, TEJA),
  ];
};

/** Moldura crema en curva alrededor de la ventana, con una cruz encima. */
const cruzDeYeso = (en: number): readonly Detalle[] => {
  const base = REPISA + 0.1;
  const comun = { tipo: 'silueta', en: [en], vuelo: 0.08, fondo: 0, color: CREMA } as const;
  return [
    ...([-1, 1] as const).map(
      (lado): Detalle => ({
        ...comun,
        base,
        puntos: (
          [
            [1.6, 0],
            [1.25, 0.2],
            [1, 0.8],
            [0.95, 1.4],
            [0.55, 2.1],
            [0.3, 2.5],
            [0.25, 2.9],
            [0, 3.15],
            [0, 2.7],
            [0.05, 2.3],
            [0.4, 1.7],
            [0.7, 1.2],
            [0.72, 0.7],
            [1, 0],
          ] as const
        ).map(([x, y]) => [x * lado, y] as const),
      }),
    ),
    {
      ...comun,
      base: base + 3.1,
      puntos: [
        [-0.06, 0],
        [-0.06, 0.42],
        [-0.28, 0.42],
        [-0.28, 0.54],
        [-0.06, 0.54],
        [-0.06, 0.85],
        [0.06, 0.85],
        [0.06, 0.54],
        [0.28, 0.54],
        [0.28, 0.42],
        [0.06, 0.42],
        [0.06, 0],
      ],
    },
  ];
};

/** Las piedras de la esquina de la carrera 5, que asoman bajo el revoque. */
const sillares = (orilla: number, hacia: 1 | -1) =>
  piedrasDeEsquina(orilla, hacia, [
    [1.3, 0.38],
    [1.3, 0.37],
    [2.4, 0.4],
    [0.9, 0.4],
    [0.75, 0.4],
  ]);

const ARCOS = [-1.45, 1.45] as const;

/** La parte alta de la torre: dos arcos por cara, entre cornisas de ladrillo. */
const campanario = (mira: Rumbo, campanas = false, ...propios: readonly Detalle[]) => ({
  mira,
  pisos: [],
  detalles: [
    { tipo: 'relieve', base: 11.6, alto: 0.2, vuelo: 0.12, color: LADRILLO },
    { tipo: 'relieve', base: 11.8, alto: 0.18, vuelo: 0.24, color: LADRILLO },
    {
      tipo: 'vano',
      en: ARCOS,
      ancho: 1.25,
      base: 12.35,
      alto: 2.6,
      forma: 'arco',
      abierto: true,
      marco: { ancho: 0.18, color: LADRILLO },
      ...(campanas && { dentro: [campana] }),
    },
    // Pilastras labradas en las esquinas y en el centro: van lisas.
    {
      tipo: 'relieve',
      en: [-3.55, -2.75, 0, 2.75, 3.55],
      ancho: 0.45,
      base: 11.98,
      alto: 3.72,
      vuelo: 0.08,
    },
    { tipo: 'relieve', base: 15.7, alto: 0.18, vuelo: 0.12, color: LADRILLO },
    { tipo: 'relieve', base: 16.3, alto: 0.2, vuelo: 0.14, color: LADRILLO },
    { tipo: 'relieve', base: 16.5, alto: 0.2, vuelo: 0.26, color: LADRILLO },
    ...propios,
  ] satisfies Detalle[],
});

const campana: Detalle = {
  tipo: 'torneado',
  en: [0],
  base: 13.4,
  separacion: 0,
  perfil: [
    [0, 0],
    [0.36, 0],
    [0.24, 0.25],
    [0.2, 0.6],
    [0, 0.8],
  ],
  color: 0x4a4c46,
};

const colores = { muro: BLANCO, techo: TEJA, carpinteria: HOJA, hierro: HIERRO } as const;

/** OpenStreetMap deja la torre en el lote del hotel y le quita a la nave sus últimos 3,4 m. */
const NAVE: readonly Coordenada[] = [
  [-76.6056379, 2.4411412],
  [-76.6052065, 2.4410035],
  [-76.605237, 2.4409191],
  [-76.6056347, 2.4410625],
  [-76.6056604, 2.4410708],
];
const TORRE: readonly Coordenada[] = [
  [-76.6057064, 2.4411631],
  [-76.6056379, 2.4411412],
  [-76.6056604, 2.4410708],
  [-76.6057288, 2.441093],
];
/** Cuarto volado del altar sobre la carrera 5. Su tamaño y su puesto son estimados. */
const CAMARIN: readonly Coordenada[] = [
  [-76.6052156, 2.44098],
  [-76.6052084, 2.4409702],
  [-76.6052173, 2.4409466],
  [-76.6052289, 2.4409428],
];

const encarnacion: Receta = {
  contorno: [
    [-76.6057064, 2.4411631],
    [-76.6056379, 2.4411412],
    [-76.6056357, 2.4411479],
    [-76.6052041, 2.4410101],
    [-76.605237, 2.4409191],
    [-76.6056347, 2.4410625],
    [-76.6057288, 2.441093],
  ],
  altura: REPISA,
  fachada: {
    // El muro de abajo es más grueso: el de arriba va 0,8 m más atrás, estimado.
    techo: 'plano',
    colores: { ...colores, techo: BLANCO },
    frentes: [
      {
        mira: 'norte',
        pisos: [],
        detalles: [
          ...cornisa(REPISA),
          ...PORTADAS.flatMap(portadaDeIglesia),
          faroles(enLaNave([12.2, 36.2]), 2.6),
          // Nicho pequeño entre las dos portadas.
          { tipo: 'vano', en: enLaNave([21.2]), ancho: 0.4, base: 1.5, alto: 0.95, fondo: 0.25 },
          {
            tipo: 'vano',
            en: enLaNave([41.4, 47]),
            ancho: 0.8,
            base: 1.2,
            alto: 2,
            forma: 'arco',
            fondo: 0.3,
          },
          {
            tipo: 'vano',
            en: enLaNave([44.2]),
            ancho: 0.95,
            base: 0,
            alto: 2.7,
            forma: 'arco',
            fondo: 0.35,
          },
          ...sillares(-LARGO_NAVE / 2, 1),
        ],
      },
      {
        mira: 'oriente',
        pisos: [],
        detalles: [
          ...cornisa(REPISA),
          faroles([3.1], 2.6),
          // Ventana honda y angosta, al sur del camarín.
          {
            tipo: 'vano',
            en: [-3.4],
            ancho: 0.8,
            base: 1.85,
            alto: 1.75,
            forma: 'arco',
            fondo: 0.45,
          },
          ...sillares(LARGO_ORIENTE / 2, -1),
        ],
      },
    ],
    cuerpos: [
      {
        contorno: NAVE,
        desde: REPISA,
        altura: ALERO,
        techo: 'teja',
        colores,
        frentes: [
          {
            mira: 'norte',
            pisos: [],
            detalles: [
              // Las dos del altar son más grandes.
              altas(enLaNave([4.3, 7.8]), 1.35, 2.6),
              altas(enLaNave([12.6, 22.2, 33.7, 38, 42.3, 46.6])),
              altas(PORTADAS, 0.75, 1.15),
              ...PORTADAS.flatMap(cruzDeYeso),
              // Contrafuerte plano donde acaba el altar.
              {
                tipo: 'relieve',
                en: enLaNave([10.2]),
                ancho: 1.1,
                base: REPISA,
                alto: ALERO - REPISA - 0.45,
                vuelo: 0.18,
              },
              { tipo: 'relieve', base: ALERO - 0.45, alto: 0.2, vuelo: 0.14 },
              bajantes(enLaNave([2.9, 14, 19.5, 25.6, 31.6, 40.2]), ALERO, REPISA + 0.1, BAJANTE),
            ],
          },
          {
            mira: 'oriente',
            pisos: [],
            detalles: [
              { tipo: 'relieve', base: ALERO - 0.45, alto: 0.2, vuelo: 0.14 },
              bajantes([3.3, -3.9], ALERO, REPISA + 0.1, BAJANTE),
            ],
          },
        ],
      },
      {
        contorno: CAMARIN,
        desde: 3.5,
        altura: 7.2,
        techo: 'teja',
        colores,
        frentes: [
          {
            mira: 'oriente',
            pisos: [],
            detalles: [
              ventanas([0], 4.35, 1.3, 0.95),
              rejas([0], 4.35, 1.3, 0.95),
              { tipo: 'relieve', base: 6.85, alto: 0.2, vuelo: 0.12 },
            ],
          },
        ],
      },
      {
        contorno: TORRE,
        desde: REPISA,
        altura: 17,
        techo: 'teja',
        colores,
        frentes: [
          campanario('norte', true, {
            tipo: 'vano',
            en: [0],
            ancho: 0.6,
            base: 8.6,
            alto: 1.2,
            forma: 'arco',
            fondo: 0.3,
          }),
          campanario('occidente'),
          campanario('oriente'),
          // De este lado no hay foto: se repiten los arcos.
          campanario('sur'),
        ],
      },
    ],
  },
};

// --- Hotel Camino Real ---

const OCRE = 0xa87b2e;
const GRIS = 0x95959e;
const EJES_DEL_HOTEL = ejesDe(8, 3.1);

/**
 * Casa de dos pisos con franja ocre. OpenStreetMap le da la mitad de su frente al torreón y dibuja un patio
 * donde está la torre de la iglesia. La cantidad de balcones viene de la ficha 05: siete u ocho.
 */
const hotel: Receta = {
  contorno: [
    [-76.6059166, 2.4412376],
    [-76.6057042, 2.4411698],
    [-76.6057288, 2.441093],
    [-76.6056347, 2.4410625],
    [-76.605701, 2.4408789],
    [-76.605828, 2.4409246],
    [-76.6057632, 2.4411049],
    [-76.6059389, 2.4411681],
  ],
  patios: [
    [
      [-76.6057576, 2.4409352],
      [-76.6057508, 2.4409541],
      [-76.6057281, 2.4409459],
      [-76.6057349, 2.440927],
    ],
  ],
  altura: 7.6,
  fachada: {
    techo: 'teja',
    colores: { muro: 0xf0ede6, techo: 0x7a5440, carpinteria: 0x2a211b },
    frentes: [
      {
        mira: 'norte',
        pisos: [],
        detalles: [
          ...ala(8, 3.1),
          // Franja bajo los balcones. Su alto es estimado.
          { tipo: 'relieve', base: 3.3, alto: 0.35, vuelo: 0.06, color: OCRE },
          // Portales de piedra: junto al torreón y hacia la iglesia. Su grosor es estimado.
          {
            tipo: 'relieve',
            en: [-7.75, 10.85],
            ancho: 2.4,
            base: 0,
            alto: 3.1,
            vuelo: 0.12,
            borde: 0.33,
            color: GRIS,
          },
          // Uno entre cada dos balcones, bajo el alero, y dos abajo. El puesto exacto es estimado.
          faroles(entre(EJES_DEL_HOTEL, [0, 1, 2, 3, 4, 5, 6]), 6.1, 0.4),
          faroles([-9.4, 3.1], 2.4, 0.55),
          matas(EJES_DEL_HOTEL, 4.85, { ancho: 1.5, caida: 0.5, flores: 0x7d8f4e }),
        ],
      },
    ],
  },
};

export const calle5Carrera6: Readonly<Record<string, Receta>> = {
  'edificio-558077068': casaDelNorte,
  'edificio-558082364': encarnacion,
  'conjunto-9820277': hotel,
};
