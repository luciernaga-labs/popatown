import type { Detalle } from '@popatown/core';
import { faroles } from './adornos.ts';
import { alNorte, barandas, casona, puertas, rejas, ventanas, ventanasDeReja } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { conHoja } from './hojas.ts';
import { alSurDeLaCalle7 } from './lotes-de-la-calle-7-d.ts';
import { canal, circulo, plano, relieve, tabla, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 7, de la carrera 3 a la 4. Se miró en Mapillary: kaxtillo, 21-05-2020. Son vistos el orden de las casas, sus pisos,
// sus colores y qué puertas y ventanas tienen; los puestos van con ±1,5 m y las alturas con ±0,5 m. Todo se cuenta en
// metros desde la carrera 3 hacia el occidente. La acera norte es el colegio Ulloa, en `ulloa.ts`.

const CUADRA = 1;
const BLANCO = 0xf3f1eb;
const CREMA = 0xe9e0ca;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;
const YESO = 0xfaf9f5;
const NEGRO = 0x2a2725;
const CAFE = 0x53301f;
const ROJIZO = 0x8a6257;
const VINOTINTO = 0x6a4c48;
const OCRE = 0xa08a63;
const PERSIANA_BLANCA = 0xd5d2c9;
const PERSIANA_CAFE = 0x4b352b;

// --- Teatro Bolívar ---

// OpenStreetMap lo marca en esta esquina (790745411) y las fotos muestran ahí un edificio de teatro. La crónica de la
// Universidad del Cauca le da la dirección 3-105, que caería más cerca de la carrera 4: está por confirmar. Lo que da a
// la carrera 3, el fondo del portal y las medidas son estimados.

const enElTeatro = alNorte(5, 21);
const VOLADO = { desde: 3.4, hasta: 5.3 } as const;
const PORTAL = { en: enElTeatro([11.3]), ancho: 8.2 } as const;
const CONCRETO = { muro: 0xf1f0ea, techo: 0xa9a59b, hierro: HIERRO } as const;
const teatroBolivar: Receta = {
  altura: VOLADO.desde + 0.1,
  fachada: {
    techo: 'plano',
    colores: CONCRETO,
    ciegos: ['oriente', 'occidente', 'sur'],
    frentes: [
      {
        mira: 'norte',
        pisos: [],
        detalles: [
          {
            tipo: 'vano',
            ...PORTAL,
            // Una grada: sin ella el andén se mete por debajo de las rejas.
            base: 0.14,
            alto: 3.06,
            fondo: 1.7,
            color: 0x8a867d,
            dentro: [
              {
                tipo: 'vano',
                en: [-2.3, 1.9],
                ancho: 3.4,
                base: 0.16,
                alto: 2.58,
                fondo: 0.15,
                color: 0x4a4640,
              },
              relieve([0], PORTAL.ancho, 0.14, 0.02, 1.69, 0x8f8a80),
              { ...barandas([-2.3, 1.9], 3.4, 0.16, 2.58, 0), cantidad: 6 },
            ],
          },
          // El local de la punta, a un escalón del andén.
          ventanas(enElTeatro([16.6]), 0.3, 2.4, 0.9, 0x8f9a94),
          ventanas(enElTeatro([18.9]), 0.3, 2.5, 2.4, PERSIANA_BLANCA),
          relieve(enElTeatro([18.3]), 5, 0, 0.3, 0.3, 0xcfcbc0),
          faroles(enElTeatro([15.7]), 2.3, 0.75),
        ],
      },
    ],
    cuerpos: [
      // El volado ciego sobre el andén.
      {
        desde: VOLADO.desde,
        altura: VOLADO.hasta,
        contorno: alSurDeLaCalle7(CUADRA, [4.7, 21], [-1.15, 20]),
        techo: 'plano',
        colores: CONCRETO,
        frentes: [
          {
            mira: 'norte',
            pisos: [],
            detalles: [
              plano(
                [-5.8, -3.5, -1.2, 1.1, 3.4, 5.7],
                VOLADO.desde,
                0.01,
                tabla(0.06, VOLADO.hasta - VOLADO.desde),
                0xbdbab0,
              ),
            ],
          },
        ],
      },
      // La caja del escenario, con sus dos reflectores.
      {
        desde: VOLADO.hasta,
        altura: 8.9,
        contorno: alSurDeLaCalle7(CUADRA, [8, 19], [4, 19]),
        techo: 'plano',
        colores: CONCRETO,
        frentes: [
          {
            mira: 'norte',
            pisos: [],
            detalles: [
              {
                tipo: 'adorno',
                en: [-5.2, -3.6],
                base: 8.6,
                separacion: 0.35,
                piezas: [
                  { forma: 'caja', centro: [0, 0, 0], medidas: [0.35, 0.25, 0.5], color: NEGRO },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
};

// --- Las casas, del teatro hacia la carrera 4 ---

const enLaDeRejas = alNorte(21, 32.5);
const casaDeRejas: Receta = casona(4.4, COLORES, {
  norte: [
    ...conHoja('metalica', [
      puertas(enLaDeRejas([22.2]), 1, 0x2f4a3b),
      puertas(enLaDeRejas([26.6, 31]), 1.1, NEGRO),
    ]),
    ...ventanasDeReja(enLaDeRejas([24.3, 28.7]), 1.1, undefined, 0.85, 1.9),
    faroles(enLaDeRejas([24.3, 29.8]), 2.9, 0.75),
  ],
});

const enLaDePersianas = alNorte(32.5, 44);
const casaDePersianas: Receta = casona(
  4.5,
  { ...COLORES, muro: CREMA },
  {
    norte: [
      ...ventanasDeReja(enLaDePersianas([33.9]), 1.1, YESO, 1.05, 2),
      puertas(enLaDePersianas([36.2, 40.5, 42.5]), 1.5, OCRE),
      ...conHoja('metalica', [puertas(enLaDePersianas([38.6]), 1.1, NEGRO)]),
      // El zócalo no pasa de la primera persiana.
      relieve(enLaDePersianas([33.95]), 2.9, 0, 0.95, 0.05, VINOTINTO),
      relieve(enLaDePersianas([37.45]), 0.9, 0, 0.95, 0.05, VINOTINTO),
      faroles(enLaDePersianas([43.6]), 2.7, 0.75),
      canal(11.5, 4.5),
    ],
  },
);

const enLaDeLaPersianaBlanca = alNorte(44, 53);
const casaDeLaPersianaBlanca: Receta = casona(4.5, COLORES, {
  norte: [
    zocalo(ROJIZO, 0.85),
    puertas(enLaDeLaPersianaBlanca([45.2]), 1, NEGRO),
    puertas(enLaDeLaPersianaBlanca([49.2]), 2.2, PERSIANA_BLANCA),
    canal(9, 4.5),
  ],
});

const SEGUNDO = 3.5;
const enLaDelVolado = alNorte(53, 62);
/** El segundo piso se asoma medio metro sobre el andén. Por el occidente muestra el ladrillo, encima de la vecina. */
const casaDelVolado: Receta = {
  altura: SEGUNDO + 0.1,
  fachada: {
    techo: 'plano',
    colores: COLORES,
    frentes: [
      {
        mira: 'norte',
        pisos: [],
        detalles: [
          zocalo(ROJIZO, 0.85),
          ...conHoja('porton', [puertas(enLaDelVolado([54.9]), 2.5, 0x6e4438)]),
          puertas(enLaDelVolado([58.2]), 1.7, PERSIANA_CAFE),
          puertas(enLaDelVolado([60.9]), 1, CAFE),
          faroles(enLaDelVolado([56.8]), 2.4, 0.75),
        ],
      },
    ],
    cuerpos: [
      {
        desde: SEGUNDO,
        altura: 6.5,
        contorno: alSurDeLaCalle7(CUADRA, [53, 62], [-0.5, 20]),
        techo: 'teja',
        colores: COLORES,
        frentes: [
          {
            mira: 'norte',
            pisos: [],
            detalles: [
              ventanas(enLaDelVolado([55, 58.6, 60.2]), 4.5, 1.3, 1, 0x59605c),
              canal(9, 6.5),
            ],
          },
          {
            mira: 'occidente',
            pisos: [],
            detalles: [relieve([0.3], 19.9, SEGUNDO, 2.95, 0.02, 0x8a6656)],
          },
        ],
      },
    ],
  },
};

const enLaLarga = alNorte(62, 76.5);
const casaLarga: Receta = casona(
  4.5,
  { ...COLORES, muro: 0xece7db },
  {
    norte: [
      zocalo(0x6c4a46, 0.9),
      puertas(enLaLarga([63.2, 69.2]), 1.1, NEGRO),
      puertas(enLaLarga([66.1]), 2.3, 0x4f5f52),
      puertas(enLaLarga([71.6, 74.7]), 1.4, CAFE),
      faroles(enLaLarga([67.9]), 2.5, 0.75),
      canal(14.5, 4.5),
    ],
  },
);

const enLaDeBaldosa = alNorte(76.5, 84);
const casaDeBaldosa: Receta = casona(
  4.4,
  { ...COLORES, muro: CREMA },
  {
    norte: [
      zocalo(0x6b4a3a, 0.9),
      puertas(enLaDeBaldosa([78]), 1, NEGRO),
      puertas(enLaDeBaldosa([81.5]), 2.3, 0x4a4641),
      faroles(enLaDeBaldosa([79.6]), 2.6, 0.75),
      canal(7.5, 4.4),
    ],
  },
);

const TURQUESA = 0x8fbbb0;
const enLaTurquesa = alNorte(84, 89);
/** Angosta, de tres pisos: el de arriba es un balcón corrido de madera bajo su propio alero. */
const casaTurquesa: Receta = casona(8, COLORES, {
  norte: [
    zocalo(TURQUESA, 3.3),
    puertas(enLaTurquesa([85.2]), 1, 0x2f4f46),
    puertas(enLaTurquesa([87.4]), 1.8, 0x3d6a5e),
    // El alerito que separa los dos primeros pisos.
    relieve(enLaTurquesa([86.5]), 5, 3.3, 0.14, 0.7, 0x4b4038),
    ventanas(enLaTurquesa([86.5]), 3.85, 1.4, 2, 0x3b4040),
    relieve(enLaTurquesa([86.5]), 5, 5.45, 0.16, 0.7, 0x6a4a36),
    { ...barandas(enLaTurquesa([86.5]), 4.8, 5.6, 0.9, 0.6), cantidad: 8 },
    ventanas(enLaTurquesa([86.5]), 5.6, 1.9, 3.4, 0x2f5a48),
  ],
});

const VERDE_CLARO = 0xbfc4b0;
const VERDE = 0xa6ac9b;
const MEDIDAS = { altura: 6.7, calle: 7, carrera: 11, primero: 3.75 } as const;
const enLaVerde = alNorte(89, 96);
/** Por la carrera se cuenta desde la calle 7. */
const enSuCarrera = alNorte(0, MEDIDAS.carrera);
const entrePisos: Detalle = {
  tipo: 'relieve',
  base: MEDIDAS.primero,
  alto: 0.14,
  vuelo: 0.1,
  color: VERDE_CLARO,
};
const balcon = (en: readonly number[], ancho: number): readonly Detalle[] => [
  ventanas(en, 4.1, 2.2, ancho, NEGRO),
  { ...barandas(en, ancho + 0.3, 4.1, 0.95, 0.35), cantidad: 6 },
];
const verde = casona(
  MEDIDAS.altura,
  { ...COLORES, muro: VERDE_CLARO },
  {
    norte: [
      zocalo(VERDE, MEDIDAS.primero),
      entrePisos,
      puertas(enLaVerde([90]), 0.8, NEGRO),
      puertas(enLaVerde([92.2]), 1.2, PERSIANA_CAFE),
      ventanas(enLaVerde([94.5]), 2.3, 1.2, 0.8, NEGRO),
      rejas(enLaVerde([94.5]), 2.3, 1.2, 0.8),
      ...balcon(enLaVerde([94]), 0.9),
      plano(enLaVerde([91]), 5.6, 0.02, circulo(0.3), 0x3a3029),
      faroles(enLaVerde([93.3]), 2.45, 0.8),
      // Los tres bolardos gruesos de la punta.
      {
        tipo: 'adorno',
        en: enLaVerde([93.3, 94.3, 95.3]),
        base: 0,
        separacion: 0.75,
        piezas: [
          {
            forma: 'torno',
            pie: [0, 0, 0],
            perfil: [
              [0.17, 0],
              [0.17, 0.8],
              [0, 0.9],
            ],
            lados: 6,
            color: 0x6f6d66,
          },
        ],
      },
    ],
    occidente: [
      zocalo(VERDE, MEDIDAS.primero),
      entrePisos,
      puertas(enSuCarrera([3.1]), 1.9, PERSIANA_CAFE),
      ventanas(enSuCarrera([7.6]), 0.9, 1.1, 1.8, PERSIANA_CAFE),
      ventanas(enSuCarrera([8.1]), 2.6, 1, 1.9, NEGRO),
      ...balcon(enSuCarrera([3]), 1.2),
      ventanas(enSuCarrera([8.1]), 4.1, 2, 1.9, NEGRO),
      rejas(enSuCarrera([8.1]), 4.1, 2, 1.9),
      faroles(enSuCarrera([0.7]), 2.5, 0.8),
    ],
  },
);
const casaVerde: Receta = {
  ...verde,
  ...(verde.fachada && {
    fachada: {
      ...verde.fachada,
      cuerpos: [
        // El mirador que asoma del techo.
        {
          desde: MEDIDAS.altura,
          altura: 9.1,
          contorno: alSurDeLaCalle7(CUADRA, [90, 94], [3.4, 8.4]),
          techo: 'teja',
          colores: { ...COLORES, muro: VERDE },
          frentes: [
            {
              mira: 'occidente',
              pisos: [],
              detalles: [ventanas([-1.5, 0.3, 1.6], 8.3, 0.5, 0.7, NEGRO)],
            },
            { mira: 'norte', pisos: [], detalles: [ventanas([0], 8.3, 0.5, 0.8, NEGRO)] },
          ],
        },
      ],
    },
  }),
};

/** De la vecina se ven la galería de arriba y una puerta. */
const vecinaDeLaVerde: Receta = casona(6.2, COLORES, {
  occidente: [
    ...conHoja('metalica', [puertas([-1.6], 2, NEGRO)]),
    {
      tipo: 'vano',
      en: [0],
      ancho: 6,
      base: 3.9,
      alto: 1.9,
      fondo: 1,
      color: 0x86a99f,
      dentro: [ventanas([-1.2], 0.05, 1.8, 1.2, NEGRO)],
    },
    { ...barandas([0], 6, 3.9, 0.9, 0), cantidad: 14 },
  ],
});

export const calle7Carrera3: Readonly<Record<string, Receta>> = {
  'calle-7-sur-k3-1': teatroBolivar,
  'calle-7-sur-k3-2': casaDeRejas,
  'calle-7-sur-k3-3': casaDePersianas,
  'calle-7-sur-k3-4': casaDeLaPersianaBlanca,
  'calle-7-sur-k3-5': casaDelVolado,
  'calle-7-sur-k3-6': casaLarga,
  'calle-7-sur-k3-7': casaDeBaldosa,
  'calle-7-sur-k3-8': casaTurquesa,
  'calle-7-sur-k3-9': casaVerde,
  'carrera-4-sur-k7': vecinaDeLaVerde,
};
