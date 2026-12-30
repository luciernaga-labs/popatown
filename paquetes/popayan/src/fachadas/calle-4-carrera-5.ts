import type { Coordenada, Cuerpo, Detalle } from '@popatown/core';
import { bajantes, desagues, faroles, materas } from './adornos.ts';
import {
  balcones,
  barandas,
  casona,
  desdeLaIzquierda,
  parejos,
  puertas,
  rejas,
  ventanas,
} from './casona.ts';
import { FLORES, HIERRO, TEJA } from './colores.ts';
import {
  asomar,
  canal,
  deRejaSalida,
  MADERA,
  portadaDeArco,
  relieve,
  sobreLaCalle,
} from './piezas.ts';
import type { Receta } from './receta.ts';
import { santoDomingo } from './santo-domingo.ts';

// Calle 4, de la carrera 5 a la 4. Los puestos salen de una serie de fotos de Mapillary de augusto_ibarra
// (06-08-2016). Su GPS baila varios metros: la escala se tomó de la torre de Santo Domingo y de la esquina de
// la carrera 4, con ±2 m. Las alturas se calcularon con la misma escala, con ±10 %. Vuelos y fondos, estimados.
// OpenStreetMap junta varias casas en un contorno: aquí se parten con `cuerpos`. La iglesia está en
// `santo-domingo.ts`.

const MURO = 0xf5f3ee;
const OCRE = 0xad9c80;
const CANAL_ROJO = 0x5a2522;

const unir = (piezas: readonly (readonly Detalle[])[]) => piezas.flat();

/** Frontoncito blanco en relieve sobre un vano alto. En el museo se turnan el curvo y el triangular. */
const frontoncito = (
  en: readonly number[],
  base: number,
  forma: 'arco' | 'triangulo',
): Detalle => ({
  tipo: 'silueta',
  en,
  base,
  puntos:
    forma === 'triangulo'
      ? [
          [-0.8, 0],
          [0, 0.6],
          [0.8, 0],
          [0.6, 0],
          [0, 0.42],
          [-0.6, 0],
        ]
      : [
          [-0.75, 0],
          [-0.55, 0.42],
          [0, 0.62],
          [0.55, 0.42],
          [0.75, 0],
          [0.6, 0],
          [0.42, 0.3],
          [0, 0.45],
          [-0.42, 0.3],
          [-0.6, 0],
        ],
  vuelo: 0.2,
  fondo: 0,
});

// --- Museo de Arte Religioso, con la esquina de la carrera 5 y la casa de los balcones con flores ---

const enManzanaNorte = sobreLaCalle([-76.604779, 2.4419276], [-76.6042898, 2.4417653]);
/** Metros desde la carrera 5 donde empieza y termina el museo. */
const [MUSEO_DESDE, MUSEO_HASTA] = [13, 44.3];
const LARGO_DEL_MUSEO = MUSEO_HASTA - MUSEO_DESDE;
const PISO_DEL_MUSEO = 4.3;
const ALTO_DEL_MUSEO = 8.4;
/** De metros desde la carrera 5 a metros desde el centro del frente. */
const enElMuseo = (puestos: readonly number[]) =>
  desdeLaIzquierda(
    LARGO_DEL_MUSEO,
    puestos.map((puesto) => puesto - MUSEO_DESDE),
  );
const PORTADAS = enElMuseo([22.1, 36.2]);
const CON_BALCON = enElMuseo([15.7, 29.7, 42.1]);
const CON_ARCO = enElMuseo([19, 29.7, 32.8, 39.2]);
const CON_TRIANGULO = enElMuseo([15.7, 25.6, 42.1]);
const SIN_BALCON = enElMuseo([19, 25.6, 32.8, 39.2]);
const BAJAS = enElMuseo([16.5, 28.5, 32.7, 39.5, 42.4]);

/** Portada barroca: arco entre pilastras, balcón de hierro y otra puerta con frontón partido. */
const portadaDelMuseo = (en: number): readonly Detalle[] => {
  const base = PISO_DEL_MUSEO;
  const lado = (signo: 1 | -1): Detalle => ({
    tipo: 'silueta',
    en: [en],
    base: base + 2.7,
    puntos: [
      [signo * 1.15, 0],
      [signo * 1.15, 0.14],
      [signo * 0.3, 0.8],
      [signo * 0.2, 0.62],
      [signo * 0.65, 0.14],
      [signo * 0.65, 0],
    ],
    vuelo: 0.25,
    fondo: 0,
    color: OCRE,
  });
  return [
    ...portadaDeArco(en, { ancho: 1.8, alto: 2.95, pilastra: 0.45, friso: 0.4, piedra: OCRE }),
    // La repisa que recibe el balcón se abre en dos escalones.
    relieve([en], 3.9, 3.79, 0.31, 0.62, OCRE),
    { ...barandas([en], 3.7, base, 1, 0.85), cantidad: 16 },
    {
      tipo: 'vano',
      en: [en],
      ancho: 1.05,
      base,
      alto: 2.3,
      fondo: 0.35,
      color: MADERA,
      marco: { ancho: 0.12, color: OCRE },
    },
    relieve([en - 0.85, en + 0.85], 0.32, base, 2.4, 0.14, OCRE),
    relieve([en], 2.15, base + 2.4, 0.3, 0.18, OCRE),
    lado(1),
    lado(-1),
  ];
};

const LARGO_DE_LA_ESQUINA = MUSEO_DESDE;
const ALTO_DE_LA_ESQUINA = 7.6;
const enLaEsquina = (puestos: readonly number[]) => desdeLaIzquierda(LARGO_DE_LA_ESQUINA, puestos);
const EJES_DE_ESQUINA = enLaEsquina([2.6, 6.5, 11]);
/** El frente de la carrera 5 no se ve en las fotos. Estimado. */
const EJES_CARRERA_5 = parejos(30.3, 7);

const casaDeLaEsquina: Cuerpo = {
  ...casona(
    ALTO_DE_LA_ESQUINA,
    { muro: MURO, techo: TEJA, hierro: HIERRO, piedra: MURO },
    {
      sur: [
        canal(LARGO_DE_LA_ESQUINA, ALTO_DE_LA_ESQUINA),
        ...balcones(EJES_DE_ESQUINA, { piso: 3.9, ancho: 1.5, mensula: false, barrotes: 7 }),
        materas(EJES_DE_ESQUINA, 4.9, FLORES),
        puertas(EJES_DE_ESQUINA.slice(0, 1)),
        ventanas(EJES_DE_ESQUINA.slice(1), 0, 2.5, 1.1, MADERA),
        bajantes(enLaEsquina([4.6, 8.8]), ALTO_DE_LA_ESQUINA, 3.4),
        faroles(enLaEsquina([4.6]), 2.4, 0.5),
      ],
      occidente: [
        ventanas(EJES_CARRERA_5, 4.2, 2.1),
        ventanas(EJES_CARRERA_5, 0.9, 1.8),
        canal(30.3, ALTO_DE_LA_ESQUINA),
      ],
    },
  ).fachada,
  altura: ALTO_DE_LA_ESQUINA,
  contorno: asomar([
    enManzanaNorte(0, 0),
    enManzanaNorte(MUSEO_DESDE, 0),
    enManzanaNorte(MUSEO_DESDE, -14),
    enManzanaNorte(11.4, -14),
    enManzanaNorte(11.4, -30.3),
    [-76.6046926, 2.4421874],
  ]),
};

const LARGO_DE_LAS_FLORES = 57.3 - MUSEO_HASTA;
const ALTO_DE_LAS_FLORES = 8.6;
const enLasFlores = (puestos: readonly number[]) =>
  desdeLaIzquierda(
    LARGO_DE_LAS_FLORES,
    puestos.map((puesto) => puesto - MUSEO_HASTA),
  );
const EJES_CON_FLORES = enLasFlores([46, 48.6, 51.1, 53.6]);

/** Balcones sobre una repisa blanca ancha, de tres escalones. */
const balconesDeRepisa = (en: readonly number[], ancho: number): readonly Detalle[] => [
  ...balcones(en, { ancho, mensula: false, barrotes: 8 }),
  relieve(en, ancho, 4.02, 0.2, 0.42, MURO),
  relieve(en, ancho - 0.35, 3.82, 0.2, 0.28, MURO),
  relieve(en, ancho - 0.7, 3.62, 0.2, 0.14, MURO),
];

const casaDeLasFlores: Cuerpo = {
  ...casona(
    ALTO_DE_LAS_FLORES,
    { muro: MURO, techo: 0x74503f, hierro: HIERRO, piedra: MURO },
    {
      sur: [
        canal(LARGO_DE_LAS_FLORES, ALTO_DE_LAS_FLORES),
        ...balconesDeRepisa(EJES_CON_FLORES, 1.7),
        materas(
          EJES_CON_FLORES.flatMap((en) => [en - 0.5, en + 0.5]),
          5.4,
          FLORES,
        ),
        ventanas(enLasFlores([56]), 4.4, 2.4, 1.05),
        puertas(enLasFlores([45.6, 49.3, 51.7]), 1.15, 0x57524c),
        ventanas(enLasFlores([54.6]), 0, 2.8, 2.1, 0x4c2c22),
        faroles(enLasFlores([52.9]), 2.6, 0.65),
        bajantes(enLasFlores([50]), ALTO_DE_LAS_FLORES, 7),
      ],
    },
  ).fachada,
  altura: ALTO_DE_LAS_FLORES,
  contorno: asomar([
    enManzanaNorte(MUSEO_HASTA, 0),
    [-76.6042898, 2.4417653],
    [-76.6042623, 2.4418481],
    enManzanaNorte(MUSEO_HASTA, -9.65),
  ]),
};

const museo: Receta = {
  altura: ALTO_DEL_MUSEO,
  fachada: {
    ...casona(
      ALTO_DEL_MUSEO,
      { muro: 0xf6f4ef, techo: TEJA, hierro: HIERRO, piedra: MURO },
      {
        sur: [
          canal(LARGO_DEL_MUSEO, ALTO_DEL_MUSEO, CANAL_ROJO),
          ...unir(PORTADAS.map(portadaDelMuseo)),
          ...balcones(CON_BALCON, {
            piso: PISO_DEL_MUSEO,
            ancho: 1.6,
            mensula: false,
            barrotes: 6,
          }),
          relieve(CON_BALCON, 1.3, PISO_DEL_MUSEO - 0.4, 0.2, 0.35),
          ventanas(SIN_BALCON, PISO_DEL_MUSEO, 2.4, 1.05),
          frontoncito(CON_ARCO, 7.05, 'arco'),
          frontoncito(CON_TRIANGULO, 7.05, 'triangulo'),
          // Ventanas bajas, pequeñas y con cornisa.
          ventanas(BAJAS, 1.25, 1.25, 1.05),
          rejas(BAJAS, 1.25, 1.25, 1.05),
          relieve(BAJAS, 1.4, 2.58, 0.12, 0.12),
          faroles(enElMuseo([19.6, 26.2, 33.9, 40.3]), 2.4, 0.8),
          bajantes(enElMuseo([18, 27.8, 34.1, 43.8]), ALTO_DEL_MUSEO, 3.4, CANAL_ROJO),
        ],
      },
    ).fachada,
    cuerpos: [casaDeLaEsquina, casaDeLasFlores],
  },
};

// --- La esquina de la carrera 4: balcones de repisa y portada de piedra oscura ---

const LARGO_CARRERA_4 = 36.65;
const ALTO_CARRERA_4 = 8.7;
const PIEDRA_OSCURA = 0x5b5147;
const enCarrera4 = (puestos: readonly number[]) => desdeLaIzquierda(LARGO_CARRERA_4, puestos);
const [PORTADA_OSCURA = 0] = enCarrera4([17.7]);
const DE_REPISA = enCarrera4([2.8, 5.9, 9.4, 12.6]);
/** De la portada a la esquina las fotos casi no muestran nada: sigue el mismo ritmo. Estimado. */
const HASTA_LA_ESQUINA = enCarrera4([23.6, 28.1, 32.6]);

const esquinaCarrera4: Receta = casona(
  ALTO_CARRERA_4,
  { muro: 0xf3f1eb, techo: 0x74503f, hierro: HIERRO, piedra: MURO },
  {
    sur: [
      canal(LARGO_CARRERA_4 + 1.8, ALTO_CARRERA_4),
      ...balconesDeRepisa(DE_REPISA, 2),
      ventanas(HASTA_LA_ESQUINA, 4.4, 2.4, 1.05),
      ...portadaDeArco(PORTADA_OSCURA, {
        ancho: 2,
        alto: 3,
        pilastra: 0.6,
        piedra: PIEDRA_OSCURA,
      }),
      // Balcón corrido sobre una losa oscura.
      relieve([PORTADA_OSCURA], 5.4, 3.86, 0.34, 0.9, 0x3d342d),
      { ...barandas([PORTADA_OSCURA], 5.2, 4.4, 1.05, 0.85), cantidad: 24 },
      ventanas([PORTADA_OSCURA - 1.3, PORTADA_OSCURA + 1.3], 4.4, 2.4, 1.05),
      puertas(enCarrera4([1.6, 7.9, 14.1])),
      ventanas(enCarrera4([4.6, 11.1]), 0.9, 1.9, 0.95),
      ventanas(HASTA_LA_ESQUINA, 0.9, 1.9),
      faroles(enCarrera4([3.1, 6.6]), 2.5, 0.7),
      bajantes(enCarrera4([0.8, 7.6, 11, 20.8]), ALTO_CARRERA_4, 7),
    ],
    // Hacia la carrera 4 el muro se ve casi liso, con una franja entre los dos pisos. Los vanos son estimados.
    oriente: [
      canal(48.1, ALTO_CARRERA_4),
      { tipo: 'relieve', base: 3.95, alto: 0.3, vuelo: 0.12 },
      ventanas(parejos(48.1, 9), 4.4, 2.4, 1.05),
      ventanas(parejos(48.1, 9), 0.9, 1.9),
    ],
  },
);

// --- La casa de un piso, en la esquina de la carrera 4 con el claustro detrás ---

/**
 * Las dos puntas del frente, a ras de Santo Domingo, como en las fotos. El mapa lo adelantaba 2,7 m sobre la
 * calle 4 y otros 2,5 sobre la carrera.
 */
export const JUNTO_A_LA_IGLESIA: Coordenada = [-76.6042621, 2.4416684];
export const EN_LA_CARRERA_4: Coordenada = [-76.6040185, 2.4415878];
const enElClaustro = sobreLaCalle(JUNTO_A_LA_IGLESIA, EN_LA_CARRERA_4);
const LARGO_DE_LA_BAJA = 28.5;
const ALTO_DE_LA_BAJA = 4.5;
/** Desde la carrera 4, que queda a la izquierda. Los puestos se midieron cuando el frente tenía 31 m. */
const enLaBaja = (puestos: readonly number[]) =>
  desdeLaIzquierda(31, puestos).map((puesto) => (puesto * LARGO_DE_LA_BAJA) / 31);
const COSTADO_DE_LA_BAJA = 30.1;
/** Desde la calle 4, que queda a la derecha. */
const haciaElSur = (puestos: readonly number[]) =>
  puestos.map((puesto) => COSTADO_DE_LA_BAJA / 2 - puesto);
const REJAS_BAJAS = enLaBaja([2.8, 8.4, 13.4, 24.4]);

/** Va en la receta de `conjunto-7969080`, que está en `calle-5-carrera-5.ts`: la manzana da a las dos calles. */
export const casaDeUnPiso: Cuerpo = {
  ...casona(
    ALTO_DE_LA_BAJA,
    { muro: 0xf5f3ee, techo: 0x8f7156, carpinteria: 0x2b211c, hierro: 0x2b211c },
    {
      norte: [
        canal(LARGO_DE_LA_BAJA + 1.8, ALTO_DE_LA_BAJA, 0x2b211c),
        ...deRejaSalida(REJAS_BAJAS),
        // El puesto de las dos puertas es estimado.
        puertas(enLaBaja([18, 28.2]), 1.3),
        faroles(enLaBaja([1.2, 15.8]), 2.3, 0.65),
        // La placa entre las dos primeras ventanas.
        relieve(enLaBaja([5.7]), 0.55, 1.95, 0.55, 0.03, 0xb7a68a),
      ],
      oriente: [
        // Vistos en la serie de la carrera 4: ver `carrera-4.ts`.
        canal(COSTADO_DE_LA_BAJA, ALTO_DE_LA_BAJA, 0x2b211c),
        ...deRejaSalida(haciaElSur([3.5, 8.7, 13.5, 18.2, 23])),
        puertas(haciaElSur([27.3]), 1.2, 0x2b211c),
        faroles(haciaElSur([7.2, 26.2]), 2.5, 0.7),
        relieve(haciaElSur([10.9]), 0.4, 2.2, 0.5, 0.05, 0x4a4038),
        desagues(haciaElSur([5.6, 11.6, 16.4, 21, 25.2]), ALTO_DE_LA_BAJA),
      ],
    },
  ).fachada,
  altura: ALTO_DE_LA_BAJA,
  contorno: asomar([
    JUNTO_A_LA_IGLESIA,
    EN_LA_CARRERA_4,
    [-76.6041072, 2.4413327],
    enElClaustro(22.1, 30),
    enElClaustro(22.1, 8.1),
    // El hombro que comparte con la iglesia.
    enElClaustro(4.9, 8.1),
    [-76.6042382, 2.4416005],
    [-76.6042731, 2.4416123],
  ]),
};

export const calle4Carrera5: Readonly<Record<string, Receta>> = {
  'conjunto-10302745': museo,
  'conjunto-10302744': esquinaCarrera4,
  'edificio-558019035': santoDomingo,
};
