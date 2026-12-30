import type { Detalle } from '@popatown/core';
import { bajantes, desagues, faroles } from './adornos.ts';
import {
  alNorte,
  alSur,
  balcones,
  casona,
  franja,
  portada,
  puertas,
  rejas,
  ventanas,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { PRIMERA_DE_LA_CARRERA_7 } from './lotes-del-molino.ts';
import { canal, deRejaSalida, MADERA, relieve } from './piezas.ts';
import type { Receta } from './receta.ts';

// Carrera 7, de la calle 3 al Reloj de Sol. Se miró en una serie de alejo1595 en Mapillary (08-08-2016). Las formas
// son vistas; los linderos, los puestos y las alturas, estimados. Cada frente se mide en metros desde su punta sur.

const BLANCO = 0xf6f5f1;
const DOS_PISOS = 7.6;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;

// --- Acera occidental ---

const enLaPrimera = alNorte(0, 22);
const casaDeLaPortada: Receta = {
  ...casona(DOS_PISOS, COLORES, {
    oriente: [
      franja(),
      ...balcones(enLaPrimera([2.6, 6.8, 11, 15.2, 19.4]), { ancho: 1.7, barrotes: 7 }),
      ...portada(enLaPrimera([11])[0] ?? 0),
      ventanas(enLaPrimera([2.6, 6.8, 15.2, 19.4]), 1, 2, 1.1),
      rejas(enLaPrimera([2.6, 6.8, 15.2, 19.4]), 1, 2, 1.1),
      canal(22, DOS_PISOS),
      desagues(enLaPrimera([1, 12.8, 21]), DOS_PISOS),
    ],
    sur: [
      franja(),
      ...balcones([-7, -2.3, 2.3, 7], { ancho: 1.6, barrotes: 7 }),
      puertas([-7, 2.3], 1.3, MADERA),
      ventanas([-2.3, 7], 1, 2, 1.1),
      rejas([-2.3, 7], 1, 2, 1.1),
    ],
  }),
  contorno: PRIMERA_DE_LA_CARRERA_7,
  patios: [],
};

const enLaSegunda = alNorte(0, 22);
const segunda: Receta = casona(DOS_PISOS - 0.2, COLORES, {
  oriente: [
    ...balcones(enLaSegunda([3, 8.3, 13.6, 18.9]), { ancho: 1.7, barrotes: 7 }),
    puertas(enLaSegunda([3, 13.6]), 1.4, MADERA),
    ventanas(enLaSegunda([8.3, 18.9]), 1, 2, 1.1),
    rejas(enLaSegunda([8.3, 18.9]), 1, 2, 1.1),
    faroles(enLaSegunda([5.6, 16.2]), 2.6, 0.75),
    canal(22, DOS_PISOS - 0.2),
  ],
});

const enLaDeCornisa = alNorte(0, 26);
const REJAS = enLaDeCornisa([2.2, 5.4, 11.8, 15, 18.2, 21.4, 24.2]);
const ALTO_DE_LA_CORNISA = 5.4;
/** Un piso alto, sin alero, con cornisa y un friso de cuadros. */
const casaDeLaCornisa: Receta = {
  altura: ALTO_DE_LA_CORNISA,
  fachada: {
    techo: 'plano',
    colores: { ...COLORES, carpinteria: 0x2a211d, piedra: BLANCO },
    frentes: [
      {
        mira: 'oriente',
        pisos: [],
        detalles: [
          {
            tipo: 'vano',
            en: REJAS,
            ancho: 1.05,
            base: 0.9,
            alto: 2.5,
            forma: 'rebajado',
            fondo: 0.25,
          },
          rejas(REJAS, 0.9, 2.3, 1.05),
          puertas(enLaDeCornisa([8.6]), 1.5, MADERA),
          {
            tipo: 'relieve',
            base: ALTO_DE_LA_CORNISA - 0.35,
            alto: 0.3,
            vuelo: 0.3,
            color: BLANCO,
          },
          { tipo: 'relieve', base: 3.85, alto: 0.12, vuelo: 0.1, color: BLANCO },
          relieve(enLaDeCornisa([3.8, 8.6, 13.4, 18.2, 23]), 1.5, 4.2, 0.5, 0.05, 0xc9c6bd),
        ],
      },
    ],
  },
};

const enLaDeColumnas = alNorte(0, 14.6);
const casaDeColumnas: Receta = casona(3.9, COLORES, {
  oriente: [
    ventanas(enLaDeColumnas([2.2, 5.6, 9, 12.4]), 0.5, 2.3, 2.2, 0x2f2b28),
    rejas(enLaDeColumnas([2.2, 5.6, 9, 12.4]), 0.5, 2.3, 2.2),
    relieve(enLaDeColumnas([0.5, 3.9, 7.3, 10.7, 14.1]), 0.35, 0, 3.3, 0.3, BLANCO),
    canal(14.6, 3.9),
  ],
  norte: [ventanas([-5, 0, 5], 1, 1.4, 1.3), rejas([-5, 0, 5], 1, 1.4, 1.3)],
});

// --- Acera oriental ---

const enLaEsquina = alSur(0, 30);
/** El costado de la casa de la calle 3: su receta está en `calle-3.ts`. */
export const costadoDeLaCarrera7: readonly Detalle[] = [
  ...balcones(enLaEsquina([3, 8, 13, 18, 23, 28]), { ancho: 1.7, barrotes: 7 }),
  puertas(enLaEsquina([5.4, 15.5]), 1.3, MADERA),
  ...deRejaSalida(enLaEsquina([10.4, 20.5, 25.5])),
  faroles(enLaEsquina([7, 22]), 2.6, 0.75),
  canal(30, 7.7),
  bajantes(enLaEsquina([16.8]), 7.7),
];

const enLaVecina = alSur(0, 24.2);
const vecinaDelBicentenario: Receta = casona(DOS_PISOS, COLORES, {
  occidente: [
    ventanas(enLaVecina([3, 8, 13, 18, 22]), 4.6, 2, 1),
    rejas(enLaVecina([3, 8, 13, 18, 22]), 4.6, 2, 1),
    ventanas(enLaVecina([3, 13, 18]), 1, 2.1, 1.1),
    rejas(enLaVecina([3, 13, 18]), 1, 2.1, 1.1),
    puertas(enLaVecina([8, 22]), 1.4, MADERA),
    faroles(enLaVecina([5.4, 15.4]), 2.6, 0.75),
    canal(24.2, DOS_PISOS),
  ],
});

// --- El Edificio Bicentenario del Colegio Mayor ---

const ZOCALO = 0xe4dcc3;
const ALTO_DEL_BICENTENARIO = 11.2;
const basamento: readonly Detalle[] = [
  { tipo: 'relieve', base: 0, alto: 1.1, vuelo: 0.1, color: ZOCALO },
  { tipo: 'relieve', base: 1.1, alto: 0.16, vuelo: 0.18, color: ZOCALO },
];
/** Tres hileras de ventanas angostas y altas; la de la mitad, con balcones. */
const hileras = (en: readonly number[]): readonly Detalle[] => [
  ...basamento,
  ventanas(en, 1.8, 2, 1, 0x33261f),
  rejas(en, 1.8, 2, 1),
  ...balcones(en, { piso: 4.9, ancho: 1.6, barrotes: 7 }),
  ventanas(en, 8.3, 1.8, 1, 0x33261f),
  rejas(en, 8.3, 1.8, 1),
];
const enElBicentenario = alSur(0, 30.7);
/**
 * Según el Colegio Mayor tiene cuatro pisos y una torre; en las fotos solo se alcanzan a ver tres hileras de ventanas.
 * La torre no se puso: falta saber dónde queda y cómo es.
 */
const bicentenario: Receta = casona(ALTO_DEL_BICENTENARIO, COLORES, {
  occidente: [
    ...hileras(enElBicentenario([2.6, 7.7, 12.8, 17.9, 23, 28.1])),
    faroles(enElBicentenario([5.1, 20.4]), 3, 0.8),
    canal(30.7, ALTO_DEL_BICENTENARIO),
  ],
  norte: hileras([-6, 0, 6]),
  oriente: basamento,
});

export const carrera7Calle3: Readonly<Record<string, Receta>> = {
  'conjunto-10302439': casaDeLaPortada,
  'carrera-7-occidente-2': segunda,
  'carrera-7-occidente-3': casaDeLaCornisa,
  'carrera-7-occidente-4': casaDeColumnas,
  'carrera-7-oriente-2': vecinaDelBicentenario,
  bicentenario,
};
