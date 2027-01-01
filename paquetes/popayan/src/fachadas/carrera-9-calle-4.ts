import type { Cuerpo, Detalle } from '@popatown/core';
import { bajantes, desagues, faroles, matas } from './adornos.ts';
import { frenteDeLaPuertaRoja } from './calle-5-carrera-9.ts';
import {
  alNorte,
  alSur,
  balcones,
  barandas,
  casona,
  desdeLaIzquierda,
  franja,
  puertas,
  rejas,
  ventanas,
} from './casona.ts';
import { FLORES, HIERRO, TEJA } from './colores.ts';
import { ESQUINA_DE_LA_CARRERA_9 } from './lotes-de-la-calle-5.ts';
import { enElMapa } from './lotes-del-molino.ts';
import {
  asomar,
  canal,
  circulo,
  conMarco,
  LADRILLO,
  MADERA,
  plano,
  relieve,
  zocalo,
} from './piezas.ts';
import type { Receta } from './receta.ts';

// Carrera 9, de la calle 4 a la 5. El orden de los vanos se vio en una serie de Mapillary de augusto_ibarra
// (6-08-2016), en marcha hacia el sur. Los puestos son estimados sobre la perspectiva y los linderos del mapa
// (±1,5 m), y las alturas y los vuelos también (±0,5 m). Los letreros de esas fotos no van: nadie ha confirmado
// que esos locales sigan. Todo se cuenta en metros desde la punta norte de cada frente.

const BLANCO = 0xf4f2ec;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;
const YESO = 0xfaf9f5;
const PUERTA_CAFE = 0x5a3220;

/** Ventana con reja de copete en punta, a ras del muro. */
const deCopete = (en: readonly number[], ancho = 1.2, base = 0.9, alto = 2.3) => [
  ventanas(en, base, alto, ancho),
  { ...barandas(en, ancho + 0.2, base - 0.1, alto + 0.35, 0.12), cantidad: 7 },
];

// --- Acera occidental. Quien la mira tiene el norte a la derecha ---

const DOS_PISOS = 7.4;
const PISO = 4.1;

const enLaEsquina = alSur(0, 14.77);
const ALTOS_DE_LA_CARRERA = enLaEsquina([2.6, 7.4, 12.2]);
/** Aquí la carrera 9 queda a la izquierda de quien mira. */
const ALTOS_DE_LA_CALLE_4 = desdeLaIzquierda(14.33, [3.3, 11.1]);
/** La esquina con la calle 4: balcones de marco blanco ancho sobre una cornisa que da la vuelta. */
const casaDeLaEsquina: Receta = casona(DOS_PISOS, COLORES, {
  oriente: [
    franja(PISO - 0.35, 0.3, 0.16),
    ...balcones(ALTOS_DE_LA_CARRERA, {
      piso: PISO,
      ancho: 1.7,
      barrotes: 7,
      marco: 0.22,
      color: PUERTA_CAFE,
    }),
    puertas(enLaEsquina([1.6]), 1),
    ...deCopete(enLaEsquina([4.3, 7])),
    puertas(enLaEsquina([10]), 2, PUERTA_CAFE),
    ...deCopete(enLaEsquina([13]), 1.6),
    canal(14.77, DOS_PISOS),
  ],
  norte: [
    franja(PISO - 0.35, 0.3, 0.16),
    ...balcones(ALTOS_DE_LA_CALLE_4, {
      piso: PISO,
      ancho: 1.7,
      barrotes: 7,
      marco: 0.22,
      color: PUERTA_CAFE,
    }),
    puertas([-4], 1.1, 0x2b2522),
    ...deCopete([-0.7]),
    faroles([1.5], 2.6, 0.7),
    puertas([4.3], 1.8, 0x8a5230),
    canal(14.33, DOS_PISOS),
  ],
});

const enLaDeDos = alSur(0, 6.14);
const casaDeDosBalcones: Receta = casona(DOS_PISOS, COLORES, {
  oriente: [
    ...balcones(enLaDeDos([1.6, 4.5]), { piso: PISO, ancho: 1.5, barrotes: 7 }),
    ventanas(enLaDeDos([1.5]), 0.9, 2.2, 1.3),
    rejas(enLaDeDos([1.5]), 0.9, 2.2, 1.3),
    // La rejilla del sótano.
    ventanas(enLaDeDos([1.5]), 0.2, 0.3, 0.6, HIERRO),
    puertas(enLaDeDos([3.3]), 1, HIERRO),
    faroles(enLaDeDos([4.2]), 2.5, 0.8),
    puertas(enLaDeDos([5.1]), 1.1, 0x2b2522),
    canal(6.14, DOS_PISOS),
  ],
});

const enElHotel = alSur(0, 7.76);
const DEL_HOTEL = enElHotel([1.3, 3.9, 6.5]);
/** De balcones y con zócalo de piedra beige. En 2016 era un hotel: va sin letrero ni banderas. */
const frenteDelZocalo: Receta = casona(DOS_PISOS, COLORES, {
  oriente: [
    zocalo(0xbfa67c, 1),
    franja(PISO - 0.3, 0.2, 0.12),
    ...balcones(DEL_HOTEL, { piso: PISO, ancho: 1.5, barrotes: 6, color: PUERTA_CAFE }),
    matas(enElHotel([6.5]), PISO + 1, { ancho: 0.9, caida: 0.4, flores: FLORES }),
    ventanas(enElHotel([3.6]), 0.1, 3, 2, 0x3f4346),
    puertas(enElHotel([6.6]), 1.5, PUERTA_CAFE),
    bajantes(enElHotel([0.15]), DOS_PISOS, 0.2, BLANCO),
    canal(7.76, DOS_PISOS),
  ],
});
const casaDelZocalo: Receta = {
  ...frenteDelZocalo,
  fachada: {
    ...frenteDelZocalo.fachada,
    // Su lote dobla hacia adentro, y el muro más largo que mira al oriente da a un patio.
    frentes: frenteDelZocalo.fachada.frentes.map((frente) => ({ ...frente, muro: 2 })),
  },
};

const enLaDeRejas = alSur(0, 9.45);
const casaDeRejas: Receta = casona(DOS_PISOS, COLORES, {
  oriente: [
    ...balcones(enLaDeRejas([2.6, 7.2]), { piso: PISO, ancho: 1.8, barrotes: 9 }),
    puertas(enLaDeRejas([1.8]), 1, HIERRO),
    ventanas(enLaDeRejas([4.3]), 0.7, 2.4, 1.3),
    rejas(enLaDeRejas([4.3]), 0.7, 2.4, 1.3),
    puertas(enLaDeRejas([7.2]), 1.5, 0x2b2522),
    canal(9.45, DOS_PISOS),
  ],
});

const UN_PISO = 4.9;
const enLaBaja = alSur(0, 10.86);
const casaBaja: Receta = casona(UN_PISO, COLORES, {
  oriente: [
    faroles(enLaBaja([0.7]), 2.8, 0.8),
    puertas(enLaBaja([2.7]), 1.1, 0x35322f),
    ...deCopete(enLaBaja([7.2]), 1.3),
    canal(10.86, UN_PISO),
  ],
});

const LARGO_DEL_PORTON = 7.65;
const enElPorton = alSur(0, LARGO_DEL_PORTON);
const portonDelParqueadero: Receta = {
  altura: UN_PISO,
  fachada: {
    techo: 'plano',
    colores: { muro: BLANCO, techo: TEJA },
    ciegos: ['norte', 'sur', 'occidente'],
    frentes: [
      {
        mira: 'oriente',
        pisos: [],
        detalles: [
          ventanas(enElPorton([2.4]), 0, 3.6, 3.3, 0x6b4128),
          relieve(enElPorton([0.45, 4.35]), 0.4, 0, 3.9, 0.1, YESO),
          conMarco(enElPorton([6.1]), {
            ancho: 1.1,
            base: 1.4,
            alto: 2.1,
            marco: 0.15,
            piedra: YESO,
          }),
          rejas(enElPorton([6.1]), 1.4, 2.1, 1.1),
          relieve(enElPorton([6.1]), 1.7, 1.15, 0.12, 0.16, YESO),
          relieve([0], LARGO_DEL_PORTON - 0.1, UN_PISO - 0.24, 0.24, 0.4, TEJA),
        ],
      },
    ],
  },
};

// El conjunto de la esquina junta tres casas. Los linderos se miden sobre el frente, y el fondo sigue el del mapa.

const LARGO_DEL_CONJUNTO = 39.73;
const [DE_LA_NOTARIA, DEL_FRONTON] = [5.4, 11.2];
const FONDO = 18.41;
/** Metros desde la punta norte del conjunto hacia el sur, y metros hacia adentro. */
const enElConjunto = (alSurDelNorte: number, adentro: number): readonly [number, number] => [
  -248.44 - 0.33503 * alSurDelNorte - 0.94219 * adentro,
  -75.94 + 0.94219 * alSurDelNorte - 0.33503 * adentro,
];
const lote = (desde: number, hasta: number) =>
  asomar(
    enElMapa([
      enElConjunto(desde, 0),
      enElConjunto(hasta, 0),
      enElConjunto(hasta, FONDO),
      enElConjunto(desde, FONDO),
    ]),
  );

const enLaDelArco = alSur(0, DE_LA_NOTARIA);
const casaDelArco: Cuerpo = {
  ...casona(UN_PISO, COLORES, {
    oriente: [
      conMarco(enLaDelArco([1.4]), {
        ancho: 0.8,
        base: 1.1,
        alto: 2.2,
        marco: 0.12,
        piedra: YESO,
        forma: 'arco',
      }),
      conMarco(enLaDelArco([4]), {
        ancho: 1.5,
        base: 0,
        alto: 2.9,
        marco: 0.18,
        piedra: YESO,
        hoja: PUERTA_CAFE,
      }),
      canal(DE_LA_NOTARIA, UN_PISO),
    ],
  }).fachada,
  altura: UN_PISO,
  contorno: lote(0, DE_LA_NOTARIA),
};

const ALTO_DEL_FRONTON = 5;
const LARGO_DEL_FRONTON = DEL_FRONTON - DE_LA_NOTARIA;
const enLaDelFronton = alSur(DE_LA_NOTARIA, DEL_FRONTON);
/** Dos medios círculos de yeso sobre una cornisa honda. */
const casaDelFronton: Cuerpo = {
  ...casona(ALTO_DEL_FRONTON, COLORES, {
    oriente: [
      ...deCopete(enLaDelFronton([7.1]), 1.2, 0.8, 2.6),
      puertas(enLaDelFronton([9.7]), 1.5, 0x2b2522),
      faroles(enLaDelFronton([5.9]), 2.5, 0.7),
      relieve([0], LARGO_DEL_FRONTON - 0.05, 4.1, 0.14, 0.12, YESO),
      relieve([0], LARGO_DEL_FRONTON - 0.05, ALTO_DEL_FRONTON - 0.2, 0.26, 0.45, YESO),
      {
        tipo: 'silueta',
        en: enLaDelFronton([6.9, 9.7]),
        base: ALTO_DEL_FRONTON + 0.45,
        puntos: [
          [-0.8, 0],
          [-0.69, 0.4],
          [-0.4, 0.69],
          [0, 0.8],
          [0.4, 0.69],
          [0.69, 0.4],
          [0.8, 0],
        ],
        vuelo: 0,
        fondo: 0.25,
      },
    ],
  }).fachada,
  antepecho: 0.5,
  altura: ALTO_DEL_FRONTON,
  contorno: lote(DE_LA_NOTARIA, DEL_FRONTON),
};

const GRANATE = 0x5c2a26;
const enLaDeSieteRejas = alSur(DEL_FRONTON, LARGO_DEL_CONJUNTO);
const casaDeSieteRejas: Receta = {
  ...ESQUINA_DE_LA_CARRERA_9,
  altura: 7.6,
  fachada: {
    ...casona(7.6, COLORES, {
      oriente: [
        franja(PISO - 0.3, 0.25, 0.14),
        ...balcones(enLaDeSieteRejas([13.7, 21.7, 29.7, 37.5]), {
          piso: PISO,
          ancho: 1.7,
          barrotes: 8,
        }),
        ...deCopete(enLaDeSieteRejas([13.9, 17.8, 21.7, 25.6, 29.5, 33.4, 37.3]), 1.2, 0.9, 2.2),
        faroles(enLaDeSieteRejas([27.5]), 2.7, 0.75),
        bajantes(enLaDeSieteRejas([25, 34.4]), 7.6, PISO, GRANATE),
        canal(LARGO_DEL_CONJUNTO - DEL_FRONTON, 7.6, GRANATE),
      ],
      sur: frenteDeLaPuertaRoja,
    }).fachada,
    cuerpos: [casaDelArco, casaDelFronton],
  },
};

// --- Acera oriental. Quien la mira tiene el norte a la izquierda ---

const OCRE = 0xb79a5f;
const enLaDeTeja = alNorte(0, 13.02);
/** El frente de la casa baja de la calle 4, que está en `calle-4-carrera-8.ts`. */
export const costadoDeLaCasaBaja: readonly Detalle[] = [
  conMarco(enLaDeTeja([2.4]), {
    ancho: 1,
    base: 0,
    alto: 2.5,
    marco: 0.2,
    piedra: OCRE,
    hoja: MADERA,
  }),
  faroles(enLaDeTeja([4.2]), 2.3, 0.7),
  canal(13.02, 4.5),
];

const LARGO_DEL_CLAUSTRO = 81.8;
/** Donde el claustro sube a dos pisos. */
const DONDE_SUBE = 30;
const ALTO_DEL_ALA = 4.6;
const OVALO = circulo(0.24, 10).map(([x, y]) => [x * 0.7, y * 1.4] as const);
const enElAla = alNorte(0, DONDE_SUBE);
/** Metros desde la punta norte del claustro hacia el sur, y metros hacia adentro. */
const enElClaustro = (alSurDelNorte: number, adentro: number): readonly [number, number] => [
  -225.56 - 0.34254 * alSurDelNorte + 0.93951 * adentro,
  -115.58 + 0.93951 * alSurDelNorte + 0.34254 * adentro,
];
/** El ala baja del claustro: un muro casi liso. El fondo es estimado. */
export const alaDelClaustro: Cuerpo = {
  ...casona(ALTO_DEL_ALA, COLORES, {
    occidente: [
      conMarco(enElAla([4]), {
        ancho: 1,
        base: 0,
        alto: 2.4,
        marco: 0.25,
        piedra: LADRILLO,
        forma: 'arco',
      }),
      puertas(enElAla([10]), 1.2),
      plano(enElAla([4, 10, 16, 23]), 3.4, 0.03, OVALO, 0x8f8b82),
    ],
  }).fachada,
  altura: ALTO_DEL_ALA,
  contorno: asomar(
    enElMapa([
      enElClaustro(0, 0),
      enElClaustro(DONDE_SUBE, 0),
      enElClaustro(DONDE_SUBE, 10),
      enElClaustro(0, 10),
    ]),
  ),
};

const enLaAlta = alNorte(DONDE_SUBE, LARGO_DEL_CLAUSTRO);
const ALTO_DEL_CLAUSTRO = 8;
const ARCOS = enLaAlta([47.5, 54.2, 60.9, 67.6, 74.3, 80.3]);
/** Lo que sigue hasta la calle 5. Su frente principal está en `calle-5-carrera-8.ts`. */
export const costadoDelClaustro: readonly Detalle[] = [
  // La cornisa va más alta en la primera parte, que no tiene balcones.
  relieve(enLaAlta([37.6]), 15.2, 4.35, 0.25, 0.14, YESO),
  relieve(enLaAlta([63.5]), 36.5, 3.85, 0.25, 0.14, YESO),
  puertas(enLaAlta([31.4]), 1.4, 0x2b2927),
  faroles(enLaAlta([36.4]), 2.6, 0.8),
  ventanas(enLaAlta([38.6]), 0.9, 2.2, 1.1),
  {
    tipo: 'vano',
    en: ARCOS,
    ancho: 0.95,
    base: 4.2,
    alto: 2.5,
    forma: 'arco',
    fondo: 0.35,
  },
  { ...barandas(ARCOS, 1.2, 4.2, 0.95, 0.35), cantidad: 6 },
  ventanas(enLaAlta([49.6, 53.4, 56.4, 59.5, 62.8, 67]), 1, 1.8, 0.65),
  puertas(enLaAlta([71]), 1),
  faroles(enLaAlta([66, 81]), 2.5, 0.75),
  canal(LARGO_DEL_CLAUSTRO - DONDE_SUBE, ALTO_DEL_CLAUSTRO),
  desagues(enLaAlta([42.5, 57.5, 71]), ALTO_DEL_CLAUSTRO),
];

export const carrera9Calle4: Readonly<Record<string, Receta>> = {
  'edificio-750591170': casaDeLaEsquina,
  'edificio-750591169': casaDeDosBalcones,
  'edificio-750591172': casaDelZocalo,
  'edificio-750591168': casaDeRejas,
  'edificio-750591167': casaBaja,
  'carrera-9-parqueadero': portonDelParqueadero,
  'conjunto-10348851': casaDeSieteRejas,
};
