import type { Coordenada, Cuerpo, Detalle } from '@popatown/core';
import { bajantes, faroles, materas } from './adornos.ts';
import {
  asomar,
  canal,
  HIERRO,
  MADERA,
  PIEDRA_CAFE,
  portadaDeArco,
  relieve,
  sobreLaCalle,
} from './calle-4.ts';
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
import type { Receta } from './receta.ts';

// Calle 4, de la carrera 5 a la 4. Los puestos salen de una serie de fotos de Mapillary de augusto_ibarra
// (06-08-2016). Su GPS baila varios metros: la escala se tomó de la torre de Santo Domingo y de la esquina de
// la carrera 4, con ±2 m. Las alturas se calcularon con la misma escala, con ±10 %. Vuelos y fondos, estimados.
// OpenStreetMap junta varias casas en un contorno: aquí se parten con `cuerpos`.

const MURO = 0xf5f3ee;
const OCRE = 0xad9c80;
const CANAL_ROJO = 0x5a2522;
const FLORES = 0xc23a34;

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
    { muro: MURO, techo: 0x7a5545, hierro: HIERRO, piedra: MURO },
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
      { muro: 0xf6f4ef, techo: 0x7a5545, hierro: HIERRO, piedra: MURO },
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

// --- Iglesia de Santo Domingo ---
// La fachada de la plazoleta se miró en cinco fotos de Bernard Gagnon (19-01-2020). El costado, en las de
// augusto_ibarra.

const enSantoDomingo = sobreLaCalle([-76.6047053, 2.4418126], [-76.6042621, 2.4416684]);
const SUROCCIDENTE: Coordenada = [-76.6047601, 2.4416512];
const LADO_DE_LA_TORRE = 6;
const VERDE = 0x26382f;
const TEJA_VIEJA = 0x7d5e48;
const COLORES_DE_IGLESIA = {
  muro: 0xf4f2ed,
  techo: TEJA_VIEJA,
  carpinteria: 0x2b2a28,
  piedra: 0xf4f2ed,
} as const;
const ALTO_DEL_MURO = 6.4;
const ALTO_DE_LA_FACHADA = 9.8;
/** De metros desde la torre a metros desde el centro. La torre queda a la derecha de quien mira. */
const enElCostado = (puestos: readonly number[]) =>
  puestos.map((puesto) => (51.8 - LADO_DE_LA_TORRE) / 2 - puesto);
const [PUERTA_LATERAL = 0] = enElCostado([10.5]);

/** Óculo ovalado. */
const oculo = (en: readonly number[], centro: number, ancho: number, alto: number): Detalle => ({
  tipo: 'silueta',
  en,
  base: centro - alto / 2,
  puntos: Array.from({ length: 12 }, (_, i) => {
    const giro = (-i * Math.PI) / 6;
    return [(Math.cos(giro) * ancho) / 2, (alto / 2) * (1 + Math.sin(giro))] as const;
  }),
  vuelo: 0.03,
  fondo: 0,
  color: 0x2b2a28,
});

const anilloDeOculo = (en: readonly number[], centro: number, ancho: number, alto: number) => ({
  ...oculo(en, centro, ancho + 0.45, alto + 0.45),
  vuelo: 0.02,
  color: 0xdcd6c9,
});

/** Portada ocre: dos columnas por lado, puerta en arco y frontón partido. */
const portadaDeSantoDomingo: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: [0],
    ancho: 2.3,
    base: 0,
    alto: 4.1,
    forma: 'arco',
    fondo: 0.5,
    color: VERDE,
    marco: { ancho: 0.32, color: OCRE },
  },
  relieve([-2.35, 2.35], 1.7, 0, 4.7, 0.12, OCRE),
  relieve([0], 6.4, 4.7, 0.5, 0.3, OCRE),
  relieve([0], 6.8, 5.2, 0.2, 0.5, OCRE),
  ...[-2.85, -1.95, 1.95, 2.85].map(
    (en): Detalle => ({
      tipo: 'torneado',
      en: [en],
      base: 0,
      separacion: 0.35,
      perfil: [
        [0.3, 0],
        [0.3, 0.9],
        [0.2, 1],
        [0.17, 4.2],
        [0.3, 4.7],
      ],
      color: OCRE,
    }),
  ),
  ...([-1, 1] as const).map(
    (lado): Detalle => ({
      tipo: 'silueta',
      en: [0],
      base: 5.4,
      puntos: [
        [lado * 3.3, 0],
        [lado * 3.3, 0.2],
        [lado * 1, 1.15],
        [lado * 0.9, 0.9],
        [lado * 2.4, 0],
      ],
      vuelo: 0.35,
      fondo: 0,
      color: OCRE,
    }),
  ),
];

const octagono = (centro: readonly [number, number], radio: number): Coordenada[] =>
  Array.from({ length: 8 }, (_, i) => {
    const giro = ((i + 0.5) * Math.PI) / 4;
    return enSantoDomingo(centro[0] + radio * Math.cos(giro), centro[1] + radio * Math.sin(giro));
  });
const CENTRO_DE_LA_TORRE = [2.75, 2.9] as const;
const LARGO_DE_LA_FACHADA = 12.9;

/** Va pintada sobre el muro: detrás está el cilindro que sostiene el campanario, y no cabe un hueco. */
const ventanaDeTorre: Detalle = {
  tipo: 'silueta',
  en: [0],
  base: 6.9,
  puntos: [
    [-0.38, 0],
    [-0.38, 1.1],
    [-0.27, 1.37],
    [0, 1.48],
    [0.27, 1.37],
    [0.38, 1.1],
    [0.38, 0],
  ],
  vuelo: 0.03,
  fondo: 0,
  color: 0x2b2a28,
};

const santoDomingo: Receta = {
  altura: ALTO_DEL_MURO,
  fachada: {
    techo: 'teja',
    colores: { ...COLORES_DE_IGLESIA, piedra: PIEDRA_CAFE },
    frentes: [
      {
        mira: 'norte',
        pisos: [],
        detalles: [
          {
            tipo: 'vano',
            en: [PUERTA_LATERAL],
            ancho: 1.7,
            base: 0.3,
            alto: 3.2,
            forma: 'arco',
            fondo: 0.5,
            color: VERDE,
            marco: { ancho: 0.4, color: PIEDRA_CAFE },
          },
          anilloDeOculo(enElCostado([4.5]), 3, 0.7, 1.4),
          oculo(enElCostado([4.5]), 3, 0.7, 1.4),
          // Tres ventanas angostas. El puesto de la primera es estimado. Son poco hondas para que la madera se vea
          // desde la calle: más adentro, de lado solo asomaba el dintel, como un triángulo suelto.
          {
            tipo: 'vano',
            en: enElCostado([20, 28.8, 36.2]),
            ancho: 0.65,
            base: 2,
            alto: 2.4,
            fondo: 0.1,
          },
          faroles(enElCostado([8.6, 25, 33]), 2.9, 0.7),
          // Contrafuertes bajos, del mismo muro.
          relieve(enElCostado([14.5, 22.5]), 0.9, 0, 5.2, 0.35, COLORES_DE_IGLESIA.muro),
          // La grada larga al pie.
          { tipo: 'relieve', base: 0, alto: 0.16, vuelo: 0.6, color: 0x8d8a83 },
          { tipo: 'relieve', base: 0.16, alto: 0.14, vuelo: 0.3, color: 0x8d8a83 },
        ],
      },
    ],
    cuerpos: [
      {
        contorno: asomar([
          enSantoDomingo(0, 0),
          enSantoDomingo(LADO_DE_LA_TORRE, 0),
          enSantoDomingo(LADO_DE_LA_TORRE, LADO_DE_LA_TORRE),
          enSantoDomingo(-0.095, LADO_DE_LA_TORRE),
        ]),
        altura: ALTO_DEL_MURO,
        techo: 'plano',
        colores: COLORES_DE_IGLESIA,
        frentes: (['norte', 'occidente'] as const).map((mira) => ({
          mira,
          pisos: [],
          detalles: [
            { tipo: 'relieve', base: ALTO_DEL_MURO - 0.35, alto: 0.35, vuelo: 0.15 },
            anilloDeOculo([0], 3.4, 0.8, 1.3),
            oculo([0], 3.4, 0.8, 1.3),
          ],
        })),
      },
      {
        contorno: octagono(CENTRO_DE_LA_TORRE, 2.65),
        desde: ALTO_DEL_MURO,
        altura: 9.7,
        techo: 'plano',
        colores: COLORES_DE_IGLESIA,
        // Los otros lados quedan contra la iglesia.
        frentes: (['norte', 'occidente'] as const).map((mira) => ({
          mira,
          pisos: [],
          detalles: [ventanaDeTorre],
        })),
      },
      {
        contorno: asomar([
          enSantoDomingo(-0.095, LADO_DE_LA_TORRE),
          enSantoDomingo(4, LADO_DE_LA_TORRE),
          enSantoDomingo(4, 18.88),
          SUROCCIDENTE,
        ]),
        altura: ALTO_DE_LA_FACHADA,
        techo: 'plano',
        colores: COLORES_DE_IGLESIA,
        frentes: [
          {
            mira: 'occidente',
            pisos: [],
            detalles: [
              ...portadaDeSantoDomingo,
              anilloDeOculo([0], 7.9, 1.6, 1.6),
              oculo([0], 7.9, 1.6, 1.6),
              anilloDeOculo([-4.9, 4.9], 3.9, 0.7, 1.2),
              oculo([-4.9, 4.9], 3.9, 0.7, 1.2),
              { tipo: 'relieve', base: 9.3, alto: 0.5, vuelo: 0.3 },
              {
                tipo: 'silueta',
                en: [0],
                base: ALTO_DE_LA_FACHADA,
                puntos: [
                  [-LARGO_DE_LA_FACHADA / 2, 0],
                  [0, 2.6],
                  [LARGO_DE_LA_FACHADA / 2, 0],
                ],
                vuelo: 0.05,
                fondo: 0.5,
              },
              // Sillares de piedra en la esquina libre.
              relieve([6.05], 0.7, 0, 9.3, 0.06, 0xb3a68f),
            ],
          },
        ],
      },
      // La nave alta, detrás del muro de la calle. Cuánto se retira es estimado.
      {
        contorno: asomar([
          enSantoDomingo(6, 3.6),
          enSantoDomingo(51.6, 3.6),
          enSantoDomingo(51.6, 14.2),
          enSantoDomingo(4, 14.2),
          enSantoDomingo(4, 6),
          enSantoDomingo(6, 6),
        ]),
        desde: ALTO_DEL_MURO,
        altura: 9.4,
        techo: 'teja',
        colores: COLORES_DE_IGLESIA,
        frentes: [],
      },
    ],
    // El campanario: ocho arcos y cúpula blanca.
    cupula: {
      centro: enSantoDomingo(...CENTRO_DE_LA_TORRE),
      radio: 2.15,
      arranque: 13.1,
      tope: 15.4,
      tambor: { radio: 2.45, desde: 9.7, ventanas: 8 },
      linterna: { radio: 0.3, lados: 6, hasta: 17 },
    },
  },
};

// --- La casa de un piso, en la esquina de la carrera 4 con el claustro detrás ---

/** Las dos puntas del frente, a ras de Santo Domingo, como en las fotos. El mapa lo adelantaba 2,7 m. */
const JUNTO_A_LA_IGLESIA: Coordenada = [-76.6042621, 2.4416684];
const EN_LA_CARRERA_4: Coordenada = [-76.6039976, 2.4415804];
const enElClaustro = sobreLaCalle(JUNTO_A_LA_IGLESIA, EN_LA_CARRERA_4);
const LARGO_DE_LA_BAJA = 31;
const ALTO_DE_LA_BAJA = 4.5;
/** Desde la carrera 4, que queda a la izquierda. */
const enLaBaja = (puestos: readonly number[]) => desdeLaIzquierda(LARGO_DE_LA_BAJA, puestos);
const REJAS_BAJAS = enLaBaja([2.8, 8.4, 13.4, 24.4]);

/** Ventana de reja salida, con una cornisa de madera encima. */
const deRejaSalida = (en: readonly number[]): readonly Detalle[] => [
  ventanas(en, 1.15, 1.95, 1.2),
  rejas(en, 1.15, 1.95, 1.2),
  relieve(en, 1.55, 3.12, 0.12, 0.24, 0x2e2621),
];

const casaDeUnPiso: Cuerpo = {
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
        canal(30.1, ALTO_DE_LA_BAJA, 0x2b211c),
        ...deRejaSalida(parejos(30.1, 6)),
        faroles([12.5], 2.3, 0.65),
      ],
    },
  ).fachada,
  altura: ALTO_DE_LA_BAJA,
  contorno: asomar([
    JUNTO_A_LA_IGLESIA,
    EN_LA_CARRERA_4,
    [-76.6040846, 2.4413245],
    enElClaustro(22.1, 30),
    enElClaustro(22.1, 8.1),
    // El hombro que comparte con la iglesia.
    enElClaustro(4.9, 8.1),
    [-76.6042382, 2.4416005],
    [-76.6042731, 2.4416123],
  ]),
};

/** El claustro queda como estaba, sin detalles: aquí solo se pidió su frente de la calle 4. */
const claustro: Receta = {
  contorno: [
    [-76.6048803, 2.441692],
    [-76.6050929, 2.4410667],
    [-76.6042925, 2.4407952],
    [-76.6041096, 2.441333],
    [-76.6040846, 2.4413245],
    EN_LA_CARRERA_4,
    JUNTO_A_LA_IGLESIA,
    [-76.6042731, 2.4416123],
    [-76.6042382, 2.4416005],
    [-76.6042628, 2.4415282],
    [-76.6046829, 2.4416708],
    [-76.6046969, 2.4416298],
    [-76.6047601, 2.4416512],
  ],
  altura: 7.2,
  fachada: { techo: 'teja', frentes: [], cuerpos: [casaDeUnPiso] },
};

export const calle4Carrera5: Readonly<Record<string, Receta>> = {
  'conjunto-10302745': museo,
  'conjunto-10302744': esquinaCarrera4,
  'edificio-558019035': santoDomingo,
  'conjunto-7969080': claustro,
};
