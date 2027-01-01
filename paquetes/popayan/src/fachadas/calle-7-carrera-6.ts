import type { Detalle, Medida, Pieza } from '@popatown/core';
import { bajantes, faroles } from './adornos.ts';
import { alNorte, alSur, balcones, barandas, casona, puertas, ventanas } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { adorno, ambos, caja, silueta } from './molduras.ts';
import { canal, conMarco, plano, portadaDeArco, relieve, tabla, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';
import { sanAgustin } from './san-agustin.ts';

// Calle 7, de la carrera 6 a la 7. La acera norte se miró en una serie de kaxtillo en Mapillary (21-05-2020) y el claustro
// además en una foto de DavidSMSilva en Wikimedia Commons (16-12-2024). El orden de las casas, las portadas y los
// balcones son los de las fotos; los puestos, ±2 m. Las alturas tienen ±0,7 m; los vuelos y los fondos son estimados.
// Dónde termina cada casa de la acera norte sale de los linderos del mapa, y qué frente va en cada lindero es estimado.

const BLANCO = 0xf4f2ec;
const PERSIANA = 0x8d9092;
const PERSIANA_OSCURA = 0x4b4d4e;
const PIEDRA_GRIS = 0x87837b;
const SILLAR = 0x77746c;
const CAFE = 0x5d4a3e;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;

// --- El claustro de San Agustín ---

const VERDE_DEL_ZOCALO = 0x59625a;
const GRIS = 0x8b8a86;
const GRIS_OSCURO = 0x5c5d5d;
const PISO_DEL_CLAUSTRO = 4.3;
const ALERO_DEL_CLAUSTRO = 7.9;

const entrePisos: Detalle = {
  tipo: 'relieve',
  base: 3.95,
  alto: 0.3,
  vuelo: 0.08,
  color: GRIS_OSCURO,
};

/** Ventanas de abajo, con su reja de rombos, la repisa y el guardapolvo grises. */
const ventanasDelClaustro = (en: readonly number[]): readonly Detalle[] => [
  ventanas(en, 1.35, 1.95, 1.15),
  { ...barandas(en, 1.15, 1.35, 1.95, 0), material: 'rombos', cantidad: 2, sinPasamanos: true },
  relieve(en, 1.6, 1.2, 0.15, 0.16, GRIS),
];

/** La baranda de equis del claustro, de una sola pieza por balcón. */
const barandaDeEquis = (en: readonly number[]): Detalle => {
  const MEDIO = 0.75;
  const SALE = 0.32;
  const ALTO = 0.95;
  const tira = (alturas: readonly number[]): Pieza => ({
    forma: 'lamina',
    filas: [0, 0.05].map((grosor) =>
      alturas.map(
        (y, i): Medida => [-MEDIO + (i / (alturas.length - 1)) * MEDIO * 2, y + grosor, SALE],
      ),
    ),
    color: HIERRO,
  });
  return adorno(en, PISO_DEL_CLAUSTRO, [
    caja([0, -0.07, SALE / 2], [MEDIO * 2 + 0.1, 0.14, SALE + 0.1], GRIS),
    caja([0, ALTO, SALE], [MEDIO * 2 + 0.04, 0.05, 0.05], HIERRO),
    tira([0, ALTO, 0]),
    tira([ALTO, 0, ALTO]),
  ]);
};

/** Puertas-balcón de arriba, con su baranda y su cornisa. */
const balconesDelClaustro = (en: readonly number[]): readonly Detalle[] => [
  puertaAlta(en),
  barandaDeEquis(en),
  plano(en, PISO_DEL_CLAUSTRO + 2.42, 0.03, tabla(1.55, 0.2), GRIS),
];

function puertaAlta(en: readonly number[]): Detalle {
  return ventanas(en, PISO_DEL_CLAUSTRO, 2.35, 1.1);
}

const fronton = (en: number, base: number, medio: number, alto: number): Detalle =>
  silueta(
    [en],
    base,
    ambos([
      [0, alto],
      [medio, 0],
    ]),
    0.28,
    PIEDRA_GRIS,
  );

const enElClaustro = alSur(-67.1, 0);
const [PRINCIPAL = 0, MENOR = 0] = enElClaustro([-13.4, -44.6]);
const DE_ABAJO = enElClaustro([-3, -8, -19, -24.2, -29.4, -34.6, -39.4, -50, -55, -60, -64.6]);
const DE_ARRIBA = enElClaustro([
  -3, -8, -19, -24.2, -29.4, -34.6, -39.4, -44.6, -50, -55, -60, -64.6,
]);

const frenteDelClaustro: readonly Detalle[] = [
  zocalo(VERDE_DEL_ZOCALO, 1.05),
  entrePisos,
  ...ventanasDelClaustro(DE_ABAJO),
  ...balconesDelClaustro(DE_ARRIBA),
  // La portada mayor, con su segundo cuerpo: un nicho entre dos pilastras y el frontón.
  ...portadaDeArco(PRINCIPAL, {
    ancho: 1.9,
    alto: 3.1,
    marco: 0.3,
    pilastra: 0.5,
    friso: 0.45,
    piedra: PIEDRA_GRIS,
    hoja: 0x2a211d,
  }),
  relieve([PRINCIPAL], 2.6, 4.25, 2.1, 0.12, PIEDRA_GRIS),
  relieve([PRINCIPAL - 1.1, PRINCIPAL + 1.1], 0.4, 4.25, 2.1, 0.24, PIEDRA_GRIS),
  {
    tipo: 'vano',
    en: [PRINCIPAL],
    ancho: 0.8,
    base: 4.6,
    alto: 1.45,
    forma: 'arco',
    soloCara: true,
    color: GRIS_OSCURO,
  },
  relieve([PRINCIPAL], 3, 6.35, 0.2, 0.3, PIEDRA_GRIS),
  fronton(PRINCIPAL, 6.55, 1.45, 0.75),
  ...portadaDeArco(MENOR, {
    ancho: 1.6,
    alto: 2.6,
    marco: 0.24,
    pilastra: 0.4,
    friso: 0.25,
    piedra: PIEDRA_GRIS,
    hoja: 0x2a211d,
  }),
  fronton(MENOR, 3.25, 1.55, 0.65),
  faroles(enElClaustro([-5.5, -16.4, -31.8, -47.6, -62.3]), 2.7, 0.75),
  canal(67.1, ALERO_DEL_CLAUSTRO),
];

const EN_LA_CARRERA_7 = [-17.4, -10.4, -3.4, 3.6, 10.6, 17.4] as const;

const claustro: Receta = {
  altura: ALERO_DEL_CLAUSTRO,
  fachada: {
    techo: 'teja',
    colores: { ...COLORES, carpinteria: 0x25272a, piedra: 0xf8f7f3 },
    frentes: [
      { mira: 'norte', pisos: [], detalles: frenteDelClaustro },
      // El rincón de la plazoleta. Con la calle 7 en su línea mide 3,5 m.
      {
        mira: 'oriente',
        muro: 0,
        pisos: [],
        detalles: [
          zocalo(VERDE_DEL_ZOCALO, 1.05),
          ventanas([-1.05, 1.05], PISO_DEL_CLAUSTRO, 2.2, 1.05),
          puertas([0], 1.4),
        ],
      },
      // Por la carrera 7 se ven las primeras ventanas; que sigan igual hasta el fondo es estimado.
      {
        mira: 'occidente',
        pisos: [],
        detalles: [
          zocalo(VERDE_DEL_ZOCALO, 1.05),
          entrePisos,
          ventanas(EN_LA_CARRERA_7, 1.35, 1.95, 1.15),
          plano(EN_LA_CARRERA_7, 1.15, 0.03, tabla(1.6, 0.2), GRIS),
          ventanas(EN_LA_CARRERA_7, 5, 1.6, 1.1),
          faroles([-15], 2.7, 0.75),
          canal(41.7, ALERO_DEL_CLAUSTRO),
        ],
      },
    ],
  },
};

// --- Acera norte, de la carrera 6 a la 7 ---

/** Balcón de mampostería: un antepecho blanco y macizo. */
const deMamposteria = (en: number, ancho: number, piso: number): readonly Detalle[] => [
  relieve([en], ancho, piso - 0.2, 1.05, 0.6),
  relieve([en], ancho + 0.1, piso + 0.85, 0.1, 0.66, PIEDRA_GRIS),
];

const delBalconcito: Receta = casona(6.6, COLORES, {
  sur: [
    zocalo(SILLAR, 0.5),
    ventanas([-1.6, 1.6], 3.7, 2.1, 1),
    ...deMamposteria(0, 5.4, 3.7),
    puertas([-3.9, 0.2], 1.2),
    ventanas([-1.9, 3.3], 0, 2.5, 2, PERSIANA),
    faroles([4.8], 2.6, 0.7),
    canal(10.8, 6.6),
  ],
});

const deUnPiso: Receta = casona(4, COLORES, {
  sur: [
    zocalo(PIEDRA_GRIS, 0.8),
    conMarco([-4, 4], { ancho: 1.3, base: 0, alto: 2.6, marco: 0.18, piedra: PIEDRA_GRIS }),
    conMarco([0], { ancho: 1.5, base: 1, alto: 1.6, marco: 0.18, piedra: PIEDRA_GRIS }),
    faroles([2.1], 2.2, 0.7),
    canal(12.8, 4),
  ],
});

const enLaTira = alNorte(0, 24.1);

/** Al oriente, la casa del balcón corrido; al occidente, la tira de locales con ventanitas bajo el alero. */
const tira: Receta = casona(6, COLORES, {
  sur: [
    ventanas(enLaTira([2, 5.2, 8.4, 11.6, 14.8]), 4.1, 1.1, 0.8),
    puertas(enLaTira([1.4, 7.2, 13]), 1.1),
    ventanas(enLaTira([4.2, 10.1]), 0, 2.5, 2.2, PERSIANA),
    puertas(enLaTira([15.2]), 1.5, PERSIANA_OSCURA),
    relieve(enLaTira([2.55, 5.95, 8.35]), 0.5, 0, 0.9, 0.05, CAFE),
    ventanas(enLaTira([18.2, 22]), 3.5, 2, 1),
    ...deMamposteria(enLaTira([20.2])[0] ?? 0, 7, 3.5),
    ventanas(enLaTira([18.4]), 0, 2.5, 2, PERSIANA_OSCURA),
    puertas(enLaTira([20.8, 22.8]), 1.1),
    faroles(enLaTira([8.6, 16.5]), 2.5, 0.7),
    bajantes(enLaTira([11.8, 16.1]), 6, 3.6),
    canal(24.1, 6),
  ],
});

const enLaEsquina = alNorte(0, 19.8);
const ALERO_DE_LA_ESQUINA = 7.4;

/** La esquina de la carrera 7: más alta, con ventanitas arriba, portones oscuros y zócalo de sillares. */
const esquina: Receta = casona(ALERO_DE_LA_ESQUINA, COLORES, {
  sur: [
    zocalo(SILLAR, 0.8),
    ...balcones(enLaEsquina([2.2]), { piso: 4.1, ancho: 2.2, barrotes: 8 }),
    ventanas(enLaEsquina([6.4, 10.6, 14.8, 18]), 4.9, 1.2, 0.85),
    ventanas(enLaEsquina([3, 8.4, 17.2]), 0, 2.8, 2, CAFE),
    puertas(enLaEsquina([5.6, 11.4, 14]), 1.2),
    faroles(enLaEsquina([4.4, 15.4]), 2.7, 0.7),
    canal(19.8, ALERO_DE_LA_ESQUINA),
  ],
  // Por la carrera 7 solo se ve la punta: lo que sigue es estimado.
  occidente: [
    zocalo(SILLAR, 0.8),
    ...balcones([-6.5, 0, 6.5], { piso: 4.1, ancho: 1.6, barrotes: 6 }),
    ventanas([-6.4, 3.2], 0, 2.8, 2, CAFE),
    puertas([-2.4, 7], 1.2),
    faroles([0.4], 2.7, 0.7),
    canal(19.3, ALERO_DE_LA_ESQUINA),
  ],
});

export const calle7Carrera6: Readonly<Record<string, Receta>> = {
  'edificio-558023042': sanAgustin,
  'conjunto-9820288': claustro,
  'edificio-750591220': delBalconcito,
  'edificio-750591221': deUnPiso,
  'edificio-750591222': tira,
  'conjunto-10348856': esquina,
};
