import type { Detalle } from '@popatown/core';
import { desagues, faroles } from './adornos.ts';
import { canal, HIERRO, MADERA, PIEDRA_CAFE, relieve } from './calle-4.ts';
import { zocalo } from './calle-4-oriente.ts';
import { VERDE_DEL_ZOCALO } from './carrera-6.ts';
import {
  alNorte,
  alSur,
  barandas,
  casona,
  peldanos,
  portada,
  puertas,
  rejas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import type { Receta } from './receta.ts';

// Calle 3, de la carrera 6 a la 5. Los puestos se calcularon por perspectiva sobre una serie de fotos seguidas de
// Mapillary (alejo1595, 12-08-2016), en metros desde la carrera 6. La escala sale de las esquinas del mapa y
// coincide con las direcciones 5-14 y 5-38: ±1,5 m al norte y ±3 m al sur. Las alturas tienen ±10 %.

const BLANCO = 0xf5f4f0;
const TEJA = 0x7a5545;
const colores = { muro: BLANCO, techo: TEJA, carpinteria: 0x33261f, hierro: HIERRO };

// --- Acera norte ---

/** Museo Casa Mosquera: un piso, portada de piedra café y rejas de madera oscura. */
const enMosquera = alNorte(53.7, 99.8);
const ALTO_DE_MOSQUERA = 4.4;
const REJA_DE_MADERA = 0x3a2c25;
const LAPIDA = 0xb9b4a8;

const casaMosquera: Receta = casona(
  ALTO_DE_MOSQUERA,
  { ...colores, hierro: REJA_DE_MADERA },
  {
    sur: [
      canal(46.1, ALTO_DE_MOSQUERA),
      ...portada(enMosquera([86])[0] ?? 0, { alto: 2.65, dintel: 0.35, piedra: PIEDRA_CAFE }),
      ...ventanasDeReja(enMosquera([58, 67.7, 74.1, 80.8, 90.9, 97.2]), 1.2, undefined, 1.1, 2),
      puertas(enMosquera([62.4]), 1.2, MADERA),
      // De verdad el hueco es ovalado; el núcleo no traza óvalos.
      ...ventanasDeReja(enMosquera([78.2]), 0.8, undefined, 1.9, 1),
      ventanas(enMosquera([60.7]), 2.4, 0.5, 0.5),
      // Lápida de piedra y placas.
      relieve(enMosquera([70.8]), 0.7, 1.7, 1, 0.05, LAPIDA),
      relieve(enMosquera([82.6, 93.6]), 0.45, 1.9, 0.4, 0.03, LAPIDA),
      faroles(enMosquera([65.4, 88.6]), 2.4, 0.75),
      desagues(enMosquera([57, 66.5, 76.5, 84, 92]), ALTO_DE_MOSQUERA),
    ],
  },
);

// --- Acera sur ---

/** Casa baja de zócalo verde. Entre los metros 20 y 36 no hay foto: esas ventanas y esa puerta son estimadas. */
const enLaVerde = alSur(19.9, 45.8);
const ALTO_DE_LA_VERDE = 4.5;

const casaVerde: Receta = casona(ALTO_DE_LA_VERDE, colores, {
  norte: [
    canal(25.6, ALTO_DE_LA_VERDE),
    zocalo(VERDE_DEL_ZOCALO, 1),
    ...ventanasDeReja(enLaVerde([23.5, 33, 42.8]), 1.2, undefined, 1.3, 2),
    puertas(enLaVerde([28.4]), 1.2, MADERA),
    puertas(enLaVerde([37.8]), 1.3, HIERRO),
    rejas(enLaVerde([37.8]), 0, 2.7, 1.3),
    peldanos(enLaVerde([28.4, 37.8]), 1.6),
    faroles(enLaVerde([26]), 2.6, 0.7),
    desagues(enLaVerde([25, 35.5]), ALTO_DE_LA_VERDE),
  ],
});

/** Dos casas de un piso que el mapa trae juntas: las parte un par de pilastras. */
const enLasDos = alSur(45.7, 99);
const ALTO_DE_LAS_DOS = 4.6;
const VERDE_OSCURO = 0x24332f;
const REJAS = enLasDos([61, 65, 73, 77.6, 88.6, 92.4, 96]);

/** Ventana honda sobre un antepecho salido, entre dos pilastras. */
const conAntepecho = (en: readonly number[]): readonly Detalle[] => [
  ...ventanasDeReja(en, 1.6, undefined, 1, 2.3),
  relieve(en, 2, 0.82, 0.18, 0.22),
];

const dosCasas: Receta = casona(
  ALTO_DE_LAS_DOS,
  { ...colores, hierro: VERDE_OSCURO },
  {
    norte: [
      canal(53, ALTO_DE_LAS_DOS),
      ...conAntepecho(enLasDos([47.6, 53])),
      puertas(enLasDos([50.2, 57.6, 69]), 1.2, MADERA),
      peldanos(enLasDos([50.2, 57.6, 69]), 1.6),
      relieve(enLasDos([46.1, 48.9, 51.6, 54.5, 55.9]), 0.3, 0, 4.1, 0.12),
      // Rejas de hierro verde, salidas sobre una repisa.
      ventanas(REJAS, 1.1, 2.2, 1.2, 0x2a211d),
      { ...barandas(REJAS, 1.35, 1.05, 2.3, 0.25), cantidad: 5 },
      relieve(REJAS, 1.5, 0.93, 0.12, 0.3),
      ...portada(enLasDos([84])[0] ?? 0, { alto: 2.75, dintel: 0.35, piedra: PIEDRA_CAFE }),
      peldanos(enLasDos([84]), 3),
      faroles(enLasDos([51.6, 80.8, 94.2]), 2.6, 0.75),
      desagues(enLasDos([59.5, 71, 82, 90.5]), ALTO_DE_LAS_DOS),
    ],
  },
);

export const calle3Carrera6: Readonly<Record<string, Receta>> = {
  'conjunto-9900462': casaMosquera,
  'conjunto-9900470': casaVerde,
  'conjunto-9900469': dosCasas,
};
