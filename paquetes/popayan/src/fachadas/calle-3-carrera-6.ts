import type { Detalle } from '@popatown/core';
import { desagues, faroles } from './adornos.ts';
import { VERDE_DEL_ZOCALO } from './carrera-6.ts';
import { casaMosquera } from './casa-mosquera.ts';
import {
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
import { HIERRO, TEJA } from './colores.ts';
import { canal, MADERA, PIEDRA_CAFE, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 3, de la carrera 6 a la 5; la Casa Mosquera va en su archivo. Los puestos se calcularon por perspectiva
// sobre una serie de fotos seguidas de Mapillary (alejo1595, 12-08-2016), en metros desde la carrera 6. La escala
// sale de las esquinas del mapa y coincide con las direcciones 5-14 y 5-38: ±1,5 m al norte y ±3 m al sur. Las
// alturas tienen ±10 %.

const BLANCO = 0xf5f4f0;
const colores = { muro: BLANCO, techo: TEJA, carpinteria: 0x33261f, hierro: HIERRO };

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
