import type { Cuerpo, Detalle } from '@popatown/core';
import { bajantes, faroles, materas } from './adornos.ts';
import {
  alNorte,
  alSur,
  balcones,
  barandas,
  casona,
  entre,
  franja,
  parejos,
  portada,
  puertas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { enElMapa } from './lotes-del-molino.ts';
import { ZOCALO } from './norte.ts';
import {
  asomar,
  canal,
  circulo,
  MADERA,
  PIEDRA_CAFE,
  plano,
  relieve,
  type Trazo,
  zocalo,
} from './piezas.ts';
import type { Receta } from './receta.ts';

// Carrera 6, de la calle 4 a la 3. Los puestos se calcularon por perspectiva sobre una serie de fotos de
// Mapillary (alejo1595, 08-08-2016), ajustadas a las esquinas del mapa: ±1,5 m en las casas de dos pisos y ±2,5 m
// en las de uno. Las alturas tienen ±10 %; los vuelos y los fondos son estimados. Las rejas de rombos, la portada de
// piedra, el óvalo, el portón de ladrillo, la empalizada y el concreto salen de un video propio del proyecto (31-12-2026).

const BLANCO = 0xf5f4f0;
const VERDE_NEGRO = 0x1f2b27;
const LADRILLO = 0x9a6b54;
const FLORES = 0xb8383a;
export const VERDE_DEL_ZOCALO = 0x343d3a;
const REJA_NEGRA = 0x2a2624;
/** El del portón y sus dos ventanas: más gris, de tanto sol. */
const LADRILLO_VIEJO = 0x93786b;
const PIEDRA_LABRADA = 0x7f6d63;
const PIEDRA_GRIS = 0x87827a;
const CONCRETO = 0xb9b9b3;
const MANCHA = 0x8b8c88;
const colores = { muro: BLANCO, techo: TEJA, carpinteria: 0x33261f, hierro: HIERRO };

/** De metros desde la calle 3 a metros desde el centro del muro. En la acera oriental el sur queda a la derecha. */
const alOriente = alNorte;
const alOccidente = alSur;

/** Ventana honda con la reja de rombos pegada a la hoja. */
const deRombos = (
  en: readonly number[],
  ancho: number,
  base: number,
  alto: number,
  /** `cantidad` son los rombos a lo ancho. Artes lleva pocos para caber en su tope. */
  { cantidad, ladrillo }: { readonly cantidad?: number; readonly ladrillo?: number } = {},
): Detalle => ({
  tipo: 'vano',
  en,
  ancho,
  base,
  alto,
  fondo: 0.3,
  ...(ladrillo !== undefined && { marco: { ancho: ladrillo, color: LADRILLO_VIEJO } }),
  dentro: [
    {
      ...barandas([0], ancho, base, alto, 0),
      material: 'rombos',
      ...(cantidad !== undefined && { cantidad }),
    },
  ],
});

/** Lo que el agua ha ido tiznando desde arriba, en un muro de ese ancho. Cae de `techo`. */
const manchas = (ancho: number, techo: number): readonly Detalle[] => {
  const chorreada: Trazo = [
    [0.5, 0],
    [-0.5, 0],
    [-0.42, -1.1],
    [-0.2, -0.7],
    [-0.05, -2.1],
    [0.18, -0.9],
    [0.4, -1.5],
  ];
  return [-0.3, 0.08, 0.36].map((parte, i) =>
    plano(
      [parte * ancho],
      techo,
      0.05,
      chorreada.map(([x, y]) => [x * ancho * (i === 1 ? 0.34 : 0.22), y * (i === 1 ? 0.7 : 1)]),
      MANCHA,
    ),
  );
};

// --- Acera oriental ---

/** Esquina de la calle 3: cuatro balcones, y debajo una reja alta y tres puertas. */
const enLaEsquina = alOriente(2.75, 18.1);
const EJES_DE_LA_ESQUINA = enLaEsquina([4.3, 7.7, 11.7, 15.6]);
const ALTO_DE_LA_ESQUINA = 8;

/** De la calle 3 solo se ven, de lejos, dos balcones, un farol y el zócalo: sus puestos son estimados. */
const POR_LA_CALLE_3 = [3, -3];

const casaDeLaEsquina: Receta = casona(ALTO_DE_LA_ESQUINA, colores, {
  norte: [
    canal(14.4, ALTO_DE_LA_ESQUINA),
    zocalo(VERDE_DEL_ZOCALO, 0.8),
    franja(4.1, 0.2, 0.08),
    ...balcones(POR_LA_CALLE_3, { ancho: 1.7, barrotes: 8 }),
    puertas(POR_LA_CALLE_3.slice(0, 1), 1.1, REJA_NEGRA),
    ...ventanasDeReja(POR_LA_CALLE_3.slice(1), 1.1, undefined, 1.1, 2),
    faroles([-5.4], 2.6, 0.7),
    bajantes([0.4], ALTO_DE_LA_ESQUINA, 4.3),
  ],
  occidente: [
    canal(15.3, ALTO_DE_LA_ESQUINA),
    zocalo(VERDE_DEL_ZOCALO, 0.8),
    franja(4.1, 0.2, 0.08),
    ...balcones(EJES_DE_LA_ESQUINA, { ancho: 1.7, barrotes: 8 }),
    ...ventanasDeReja(EJES_DE_LA_ESQUINA.slice(0, 1), 1.2, undefined, 0.9, 2.3),
    puertas(EJES_DE_LA_ESQUINA.slice(1), 1.1, REJA_NEGRA),
    bajantes(enLaEsquina([9.7]), ALTO_DE_LA_ESQUINA, 4.3),
  ],
  // Lo que asoma sobre las casitas: concreto sin pañetar.
  sur: [
    { tipo: 'relieve', base: 4.4, alto: 3.3, vuelo: 0.03, color: CONCRETO },
    ...manchas(14.5, 7.68),
  ],
});

/**
 * Dos casas de un piso que OpenStreetMap trae a medias: una de teja vieja y otra de alero ancho, con tres
 * ventanas de rejilla seguidas. El lindero entre las dos es estimado.
 */
const LINDERO = 34;
const enLaVieja = alOriente(18.15, LINDERO);
const enLaDelAlero = alOriente(LINDERO, 43.55);

const casasBajas: Receta = {
  ...casona(5, colores, {
    occidente: [
      canal(43.55 - LINDERO, 5),
      puertas(enLaDelAlero([36]), 1.2, MADERA),
      ventanas(enLaDelAlero([38.8, 40.8, 42.6]), 0.9, 1.9, 1, REJA_NEGRA),
      { ...barandas(enLaDelAlero([38.8, 40.8, 42.6]), 1, 0.9, 1.9, 0), cantidad: 4 },
      bajantes(enLaDelAlero([37.3]), 5, 3.6),
    ],
  }),
  contorno: [
    [-76.6054061, 2.4428852],
    [-76.6052953, 2.4428479],
    [-76.6053417, 2.4427132],
    [-76.6053579, 2.4426666],
    [-76.6053699, 2.4426322],
    [-76.605479, 2.4426689],
    [-76.6054516, 2.4427502],
  ],
};
/**
 * El cuerpo de concreto que se asoma detrás, pegado a la casa de la esquina. En el video se ve por encima de los
 * techos: el retiro, el tamaño y la altura son estimados.
 */
const ALTO_DEL_CONCRETO = 8.8;
const cuerpoDeConcreto: Cuerpo = {
  techo: 'plano',
  desde: 3.5,
  altura: ALTO_DEL_CONCRETO,
  colores: { muro: CONCRETO, techo: 0x8f8f8a },
  contorno: enElMapa([
    [102.4, -101.9],
    [109.3, -99.6],
    [112.4, -108.7],
    [105.5, -111.1],
  ]),
  frentes: [
    { mira: 'sur', pisos: [], detalles: manchas(7.3, ALTO_DEL_CONCRETO - 0.02) },
    { mira: 'occidente', pisos: [], detalles: manchas(9.6, ALTO_DEL_CONCRETO - 0.02) },
  ],
};

const conLaVieja: Receta = {
  ...casasBajas,
  fachada: {
    ...casasBajas.fachada,
    cuerpos: [
      {
        ...casona(4.5, colores, {
          occidente: [
            puertas(enLaVieja([20.6, 24.2, 31.6]), 1.1, MADERA),
            ventanas(enLaVieja([26.6, 29]), 0.8, 1.9, 1),
            faroles(enLaVieja([22.4]), 2.6, 0.7),
          ],
        }).fachada,
        altura: 4.5,
        contorno: [
          [-76.6054061, 2.4428852],
          [-76.6052953, 2.4428479],
          [-76.6053417, 2.4427132],
          [-76.6054516, 2.4427502],
        ],
      },
      cuerpoDeConcreto,
    ],
  },
};

/** Una casita angosta, y al lado el lote cerrado con una empalizada de tablas amarillas y negras. */
const casaAngosta: Receta = {
  ...casona(4.5, colores, {
    occidente: [
      ventanas([-1], 1, 1.4, 0.7),
      puertas([0.7], 1, MADERA),
      relieve([0.7], 1.5, 2.85, 0.5, 0.05, 0xe6e2d8),
    ],
  }),
  contorno: [
    [-76.6054889, 2.4426339],
    [-76.6053969, 2.4426029],
    [-76.6054065, 2.4425739],
    [-76.6055004, 2.4426055],
    [-76.6054792, 2.4426685],
    [-76.6054775, 2.4426679],
  ],
};
const AMARILLO = 0xd0a552;
const ALTO_DE_LAS_TABLAS = 2.5;
const conEmpalizada: Receta = {
  ...casaAngosta,
  fachada: {
    ...casaAngosta.fachada,
    cuerpos: [
      {
        techo: 'plano',
        altura: ALTO_DE_LAS_TABLAS,
        colores: { muro: AMARILLO },
        contorno: [
          [-76.6054906, 2.4426345],
          [-76.6054792, 2.4426685],
          [-76.6054775, 2.4426679],
          [-76.6054889, 2.4426339],
        ],
        frentes: [
          {
            mira: 'occidente',
            pisos: [],
            detalles: [relieve(parejos(4, 9), 0.22, 0, ALTO_DE_LAS_TABLAS, 0.03, 0x2a2826)],
          },
        ],
      },
    ],
  },
};

/** La casa larga: siete balcones seguidos de baranda oscura, con materas, y locales abajo. */
const enLaLarga = alOriente(51, 74.8);
const EJES_DE_LA_LARGA = enLaLarga([53, 55.7, 58.6, 61.4, 65.1, 68.9, 72.3]);
const ALTO_DE_LA_LARGA = 8.3;

const casaLarga: Receta = casona(
  ALTO_DE_LA_LARGA,
  { ...colores, hierro: VERDE_NEGRO },
  {
    occidente: [
      canal(23.8, ALTO_DE_LA_LARGA),
      franja(4.15, 0.22, 0.08),
      ...balcones(EJES_DE_LA_LARGA, { piso: 4.5, ancho: 1.6, mensula: false, barrotes: 7 }),
      materas(EJES_DE_LA_LARGA.slice(0, 5), 5.4, FLORES),
      puertas(enLaLarga([52.7, 55.2, 58.3, 64.9, 68.6, 71.6, 73.7]), 1.05, MADERA),
      // El local ancho, de carpintería de madera.
      puertas(enLaLarga([61.7]), 1.9, 0x3a241a),
      faroles(enLaLarga([53.9, 67.2]), 2.6, 0.7),
      bajantes(enLaLarga([54.4, 60, 66.9]), ALTO_DE_LA_LARGA, 4.4),
    ],
    // El muro que asoma sobre las casas bajas es de ladrillo a la vista.
    norte: [{ tipo: 'relieve', base: 4.6, alto: 3.3, vuelo: 0.03, color: LADRILLO }],
  },
);

// --- Acera occidental ---

/** Facultad de Artes de la Universidad del Cauca. */
const enArtes = alOccidente(5.6, 51.9);
export const ALTO_DE_ARTES = 8.8;
const [PORTADA_DE_ARTES = 0] = enArtes([30.5]);
const DE_LADRILLO = enArtes([26.6, 34.4]);
const REJAS_DE_ARTES = enArtes([10.8, 20.5, 38.4, 45]);

/** Repisa de yeso de dos escalones encima de una ventana. */
const repisas = (en: readonly number[]): readonly Detalle[] => [
  relieve(en, 1.5, 3.3, 0.14, 0.12),
  relieve(en, 1.8, 3.44, 0.14, 0.24),
];

/** Portón en arco de ladrillo entre dos pilastras de piedra, con un pedazo de muro blanco de por medio. */
const portonDeLadrillo = (en: number): readonly Detalle[] => {
  const pilastras = [en - 1.85, en + 1.85];
  return [
    {
      tipo: 'vano',
      en: [en],
      ancho: 1.9,
      base: 0,
      alto: 3.2,
      forma: 'arco',
      fondo: 0.4,
      color: 0x2b2d2f,
      marco: { ancho: 0.34, color: LADRILLO_VIEJO },
    },
    relieve(pilastras, 0.48, 0.5, 3.15, 0.14, PIEDRA_GRIS),
    relieve(pilastras, 0.58, 0, 0.5, 0.18, 0xe4e1d8),
    relieve([en], 4.4, 3.65, 0.28, 0.24, PIEDRA_GRIS),
  ];
};

export const artesEnLaCarrera6: readonly Detalle[] = [
  canal(46.3, ALTO_DE_ARTES),
  franja(4.1, 0.2, 0.07),
  // Franja amarilla bajo el alero.
  { tipo: 'relieve', base: 8.05, alto: 0.3, vuelo: 0.05, color: 0xc99a45 },
  ...balcones(REJAS_DE_ARTES, { piso: 4.5, ancho: 1.7, barrotes: 6 }),
  deRombos(REJAS_DE_ARTES, 1.1, 0.9, 2.2, { cantidad: 2 }),
  ...repisas(REJAS_DE_ARTES),
  ...portonDeLadrillo(PORTADA_DE_ARTES),
  ...balcones([PORTADA_DE_ARTES], { piso: 4.5, ancho: 2.6, mensula: false, barrotes: 9 }),
  // A cada lado del portón, una ventana con marco y repisa de ladrillo.
  deRombos(DE_LADRILLO, 0.8, 1.1, 1.8, { cantidad: 2, ladrillo: 0.22 }),
  relieve(DE_LADRILLO, 1.5, 0.74, 0.16, 0.14, LADRILLO_VIEJO),
  puertas(enArtes([49]), 1.1, MADERA),
  materas(REJAS_DE_ARTES.slice(1), 5.4, FLORES),
  faroles(enArtes([16.5, 41.8]), 2.7, 0.8),
  bajantes(enArtes([14, 24.5, 36.4, 47.4]), ALTO_DE_ARTES, 4.3),
  // Piedra vieja a la vista en la esquina de la calle 3.
  relieve(enArtes([6.55]), 1.9, 0, 1.3, 0.04, PIEDRA_CAFE),
  relieve(enArtes([6.2]), 1.2, 1.3, 0.6, 0.04, 0x9a8d7b),
];

export const carrera6: Readonly<Record<string, Receta>> = {
  'conjunto-9900471': casaDeLaEsquina,
  'edificio-712154899': conLaVieja,
  'edificio-712154904': conEmpalizada,
  'conjunto-9900468': casaLarga,
};

/** Desde la carrera se cuentan balcones cada 4,5 o 5 m, con ventanas hondas debajo. Los puestos son estimados. */
const balconesDelParque = (ejes: readonly number[], piso: number): readonly Detalle[] => [
  franja(piso - 0.35, 0.2, 0.07),
  ...balcones(ejes, { piso, ancho: 1.7, mensula: false, barrotes: 6 }),
];

const ventanasDelParque = (en: readonly number[], antepecho: number): readonly Detalle[] => [
  deRombos(en, 1, antepecho, 2.8 - antepecho),
  relieve(en, 1.6, 3.2, 0.2, 0.16),
];

/** Portada de arenisca: pilastras estriadas sobre pedestales, capitel y cornisa. La talla fina no va. */
const portadaLabrada = (en: number): readonly Detalle[] => {
  const pilastras = [en - 1.21, en + 1.21];
  return [
    ...portada(en, { piso: 0.15, alto: 3, dintel: 0.45, piedra: PIEDRA_LABRADA, hoja: 0x23282c }),
    relieve([en], 1.84, 0, 0.15, 0.1, PIEDRA_LABRADA),
    relieve(pilastras, 0.74, 0, 0.95, 0.28, PIEDRA_LABRADA),
    relieve(pilastras, 0.74, 2.85, 0.3, 0.27, PIEDRA_LABRADA),
    relieve(
      pilastras.flatMap((eje) => [eje - 0.14, eje + 0.14]),
      0.08,
      0.95,
      1.9,
      0.21,
      0x65554d,
    ),
  ];
};

/** Un óvalo hundido en el muro: la sombra de arriba asoma detrás del fondo, un poco corrido. */
const ovaloHundido = (en: number): readonly Detalle[] => {
  const ovalo = (ancho: number, alto: number): Trazo =>
    circulo(0.5, 14).map(([x, y]) => [x * ancho, y * alto]);
  return [
    plano([en], 3.1, 0.012, ovalo(0.95, 1.6), 0xa9a49b),
    plano([en + 0.03], 3.04, 0.018, ovalo(0.85, 1.46), 0xdad6cc),
  ];
};

const costado = (detalles: readonly Detalle[]) => ({
  mira: 'oriente' as const,
  pisos: [],
  detalles,
});

const EJES_DE_LA_GOBERNACION = parejos(19.6, 4);

/**
 * Le suma a la Gobernación su frente de la carrera. Va en un cuerpo aparte: su contorno tiene más adentro otro
 * muro al oriente, y más largo.
 */
export function gobernacionConCarrera6(gobernacion: Receta): Receta {
  const { altura = 0, fachada } = gobernacion;
  return {
    ...gobernacion,
    fachada: {
      ...fachada,
      cuerpos: [
        {
          techo: fachada.techo,
          ...(fachada.colores && { colores: fachada.colores }),
          altura,
          contorno: asomar([
            [-76.6055962, 2.4426289],
            [-76.6056493, 2.4424615],
            [-76.6057208, 2.4424841],
            [-76.6056677, 2.4426516],
          ]),
          frentes: [
            costado([
              ...ZOCALO,
              ...balconesDelParque(EJES_DE_LA_GOBERNACION, 4.6),
              ...ventanasDelParque(EJES_DE_LA_GOBERNACION, 1.6),
              faroles(entre(EJES_DE_LA_GOBERNACION, [1]), 2.7, 0.7),
              bajantes(entre(EJES_DE_LA_GOBERNACION, [2]), altura, 4.5),
            ]),
          ],
        },
      ],
    },
  };
}

const EJES_DE_LA_SECRETARIA = parejos(27.1, 6);
const [, , EJE_DE_LA_PORTADA = 0, EJE_DEL_OVALO = 0] = EJES_DE_LA_SECRETARIA;

/** Le suma a la Secretaría de Educación su frente de la carrera, con la portada a 11 m del parque (±2 m). */
export const secretariaConCarrera6 = ({ fachada, ...secretaria }: Receta): Receta => ({
  ...secretaria,
  fachada: {
    ...fachada,
    frentes: [
      ...fachada.frentes,
      costado([
        ...balconesDelParque(EJES_DE_LA_SECRETARIA, 4.4),
        ...ventanasDelParque(
          EJES_DE_LA_SECRETARIA.filter((eje) => eje !== EJE_DE_LA_PORTADA && eje !== EJE_DEL_OVALO),
          0.9,
        ),
        ...portadaLabrada(EJE_DE_LA_PORTADA),
        ...ovaloHundido(EJE_DEL_OVALO),
        faroles(entre(EJES_DE_LA_SECRETARIA, [0]), 2.7, 0.7),
        bajantes(entre(EJES_DE_LA_SECRETARIA, [2]), 8.5, 4.3),
      ]),
    ],
  },
});
