import type { Detalle } from '@popatown/core';
import { bajantes, faroles, materas } from './adornos.ts';
import { asomar, canal, HIERRO, MADERA, PIEDRA_CAFE, portadaDeArco, relieve } from './calle-4.ts';
import { zocalo } from './calle-4-oriente.ts';
import {
  balcones,
  barandas,
  casona,
  franja,
  parejos,
  puertas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import { ZOCALO } from './norte.ts';
import type { Receta } from './receta.ts';

// Carrera 6, de la calle 4 a la 3. Los puestos se calcularon por perspectiva sobre una serie de fotos de
// Mapillary (alejo1595, 08-08-2016), ajustadas a las esquinas del mapa: ±1,5 m en las casas de dos pisos y ±2,5 m
// en las de uno. Las alturas tienen ±10 %; los vuelos y los fondos son estimados.

const BLANCO = 0xf5f4f0;
const TEJA = 0x7a5545;
const VERDE_NEGRO = 0x1f2b27;
const LADRILLO = 0x9a6b54;
const FLORES = 0xb8383a;
export const VERDE_DEL_ZOCALO = 0x343d3a;
const REJA_NEGRA = 0x2a2624;
const colores = { muro: BLANCO, techo: TEJA, carpinteria: 0x33261f, hierro: HIERRO };

/** De metros desde la calle 3 a metros desde el centro del muro. En la acera oriental el sur queda a la derecha. */
const alOriente = (desde: number, hasta: number) => (puestos: readonly number[]) =>
  puestos.map((puesto) => puesto - (desde + hasta) / 2);
const alOccidente = (desde: number, hasta: number) => (puestos: readonly number[]) =>
  puestos.map((puesto) => (desde + hasta) / 2 - puesto);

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
    ],
  },
};

/** Una casita angosta, y al lado el lote cerrado con una empalizada de tablas. */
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
const TABLAS = 0x9d948a;
const conEmpalizada: Receta = {
  ...casaAngosta,
  fachada: {
    ...casaAngosta.fachada,
    cuerpos: [
      {
        techo: 'plano',
        altura: 2.1,
        colores: { muro: TABLAS },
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
            detalles: [relieve(parejos(4, 9), 0.05, 0, 2.1, 0.03, 0x5f5850)],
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
const REJAS_DE_ARTES = enArtes([10.8, 20.5, 38.4, 45]);

/** Repisa de yeso de dos escalones encima de una ventana. */
const repisas = (en: readonly number[]): readonly Detalle[] => [
  relieve(en, 1.5, 3.3, 0.14, 0.12),
  relieve(en, 1.8, 3.44, 0.14, 0.24),
];

export const artesEnLaCarrera6: readonly Detalle[] = [
  canal(46.3, ALTO_DE_ARTES),
  franja(4.1, 0.2, 0.07),
  // Franja amarilla bajo el alero.
  { tipo: 'relieve', base: 8.05, alto: 0.3, vuelo: 0.05, color: 0xc99a45 },
  ...balcones(REJAS_DE_ARTES, { piso: 4.5, ancho: 1.7, barrotes: 7 }),
  ...ventanasDeReja(REJAS_DE_ARTES, 1.1, undefined, 0.9, 2.2),
  ...repisas(REJAS_DE_ARTES),
  ...portadaDeArco(PORTADA_DE_ARTES, { ancho: 1.8, alto: 3.1, friso: 0.5 }),
  ...balcones([PORTADA_DE_ARTES], { piso: 4.5, ancho: 2.6, mensula: false, barrotes: 9 }),
  // A cada lado de la portada, una ventana con marco de ladrillo.
  {
    tipo: 'vano',
    en: enArtes([26.6, 34.4]),
    ancho: 0.8,
    base: 1.1,
    alto: 1.8,
    fondo: 0.3,
    marco: { ancho: 0.22, color: LADRILLO },
  },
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

/** Desde la carrera se cuentan balcones con materas cada 4,5 o 5 m, con vanos hondos debajo. Los puestos son estimados. */
const costadoDelParque = (
  largo: number,
  altura: number,
  cuantos: number,
  piso: number,
  antepecho = 0.7,
): readonly Detalle[] => {
  const ejes = parejos(largo, cuantos);
  return [
    franja(piso - 0.35, 0.2, 0.07),
    ...balcones(ejes, { piso, ancho: 1.7, mensula: false, barrotes: 6 }),
    ventanas(ejes, antepecho, 2.8 - antepecho, 1),
    relieve(ejes, 1.6, 3.2, 0.2, 0.16),
    faroles([(ejes[1] ?? 0) + largo / cuantos / 2], 2.7, 0.7),
    bajantes([(ejes[2] ?? 0) + largo / cuantos / 2], altura, piso - 0.1),
  ];
};

/**
 * La Gobernación y la Secretaría de Educación, que por el parque ya tienen su frente. En la Gobernación el costado
 * va en un cuerpo aparte: su contorno tiene más adentro otro muro al oriente, y más largo.
 */
export function conCarrera6(
  recetas: Readonly<Record<string, Receta>>,
): Readonly<Record<string, Receta>> {
  const costado = (detalles: readonly Detalle[]) => ({
    mira: 'oriente' as const,
    pisos: [],
    detalles,
  });
  const { 'conjunto-9900472': gobernacion, 'conjunto-9900473': secretaria } = recetas;
  if (!gobernacion || !secretaria) return recetas;
  const { altura = 0, fachada } = gobernacion;
  return {
    ...recetas,
    'conjunto-9900472': {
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
            frentes: [costado([...ZOCALO, ...costadoDelParque(19.6, altura, 4, 4.6, 1.6)])],
          },
        ],
      },
    },
    'conjunto-9900473': {
      ...secretaria,
      fachada: {
        ...secretaria.fachada,
        frentes: [...secretaria.fachada.frentes, costado(costadoDelParque(27.1, 8.5, 6, 4.4))],
      },
    },
  };
}
