import type { Detalle } from '@popatown/core';
import { faroles } from './adornos.ts';
import {
  alNorte,
  balcones,
  barandas,
  casona,
  franja,
  portada,
  puertas,
  ventanas,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { canal, relieve } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 6, de la carrera 5 hacia la 6. Se miró en una serie de Mapillary de augusto_ibarra (02-10-2016), en marcha
// hacia el occidente. El orden de los vanos es visto; los puestos salen de la perspectiva, con ±2 m, y las alturas y
// los vuelos son estimados (±0,5 m). Los letreros no van: nadie los ha confirmado.
// Los puestos son metros por la calle desde la carrera 6 hacia el oriente. Las esquinas de la carrera 6 no van aquí.

const BLANCO = 0xf4f2ec;
const OSCURA = 0x2a2320;
const PERSIANA = 0xcfccc3;
const VIDRIO = 0x46525a;

// --- Acera norte. Quien la mira tiene la carrera 5 a la derecha ---

const enLosArcos = alNorte(72.8, 97.5);
const ARCOS = enLosArcos([95.2, 91.4, 87.6, 83.8, 80, 76.2]);
const PISO_DE_LOS_ARCOS = 4.2;
/** La casa de los arcos, cuya receta está en `carrera-5.ts`: arriba, balcones de arco; abajo, persianas y arcos. */
export const casaDeLosArcosEnLaCalle6: readonly Detalle[] = [
  franja(3.75, 0.25, 0.1),
  {
    tipo: 'vano',
    en: ARCOS,
    ancho: 1.05,
    base: PISO_DE_LOS_ARCOS,
    alto: 2.4,
    forma: 'arco',
    fondo: 0.3,
  },
  { ...barandas(ARCOS, 1.5, PISO_DE_LOS_ARCOS, 0.95, 0.35), cantidad: 6 },
  {
    tipo: 'vano',
    en: enLosArcos([95.2, 85.6, 82.8]),
    ancho: 1.2,
    base: 0,
    alto: 2.9,
    forma: 'arco',
    fondo: 0.35,
    color: OSCURA,
  },
  ventanas(enLosArcos([90.4]), 0, 2.7, 2.4, PERSIANA),
  ventanas(enLosArcos([79.4, 75.4]), 0, 2.7, 1.8, PERSIANA),
  // El aviso en blanco del local de la persiana ancha.
  relieve(enLosArcos([90.4]), 3, 2.85, 0.75, 0.3),
  relieve(enLosArcos([93, 87.4, 84.2, 81.2, 77.4]), 0.4, 0, 0.8, 0.12),
  faroles(enLosArcos([93.4, 87.2, 77.4]), 2.65, 0.75),
  canal(24.7, 7.4),
];

const enLaDeTresPisos = alNorte(50.6, 72.8);
const EJES = enLaDeTresPisos([70.6, 67.2, 63.8, 60.4, 57, 53]);
/** Tres pisos de balcones, una portada de piedra y la vitrina del almacén. */
const casaDeTresPisos: Receta = casona(
  10.6,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    sur: [
      franja(3.75, 0.25, 0.12),
      franja(7, 0.2, 0.08),
      ...balcones(EJES, { piso: 4.2, ancho: 1.5, barrotes: 7 }),
      ...balcones(EJES, { piso: 7.4, ancho: 1.5, barrotes: 6, mensula: false }),
      ventanas(enLaDeTresPisos([70.4, 67]), 0, 2.8, 2, VIDRIO),
      puertas(enLaDeTresPisos([64, 61.6]), 1.2, OSCURA),
      ...enLaDeTresPisos([58]).flatMap((en) =>
        portada(en, { alto: 2.75, dintel: 0.35, piedra: 0x7b6f63, hoja: OSCURA }),
      ),
      ventanas(enLaDeTresPisos([53]), 0.25, 2.9, 3.4, VIDRIO),
      faroles(enLaDeTresPisos([65.4, 60.2]), 2.6, 0.7),
      canal(22.2, 10.6),
    ],
  },
);

const enElAlmacen = alNorte(39.66, 50.52);
const VENTANAS_DEL_ALMACEN = enElAlmacen([48.4, 45, 41.6]);
const almacen: Receta = casona(
  7.4,
  { muro: 0xf6f5f1, techo: TEJA, hierro: HIERRO },
  {
    sur: [
      ventanas(VENTANAS_DEL_ALMACEN, 4.5, 1.7, 1),
      relieve(VENTANAS_DEL_ALMACEN, 1.5, 4.3, 0.2, 0.22),
      ventanas(VENTANAS_DEL_ALMACEN, 0, 2.7, 2.4, PERSIANA),
      relieve(enElAlmacen([46.7, 43.3]), 0.5, 0, 3, 0.08),
    ],
  },
);

const enLaDeLaVitrina = alNorte(27.9, 39.6);
const BALCONES = enLaDeLaVitrina([37.8, 34.2, 30.4]);
const casaDeLaVitrina: Receta = casona(
  7.2,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    sur: [
      ...balcones(BALCONES, { piso: 4, ancho: 1.7, barrotes: 8 }),
      ventanas(enLaDeLaVitrina([36.6]), 0.1, 2.9, 4.6, VIDRIO),
      relieve(enLaDeLaVitrina([36.6]), 0.12, 0.1, 2.9, 0.04, 0xd9d6cd),
      puertas(enLaDeLaVitrina([32, 29.4]), 1.2, OSCURA),
      faroles(enLaDeLaVitrina([33.3]), 2.55, 0.7),
      canal(11.7, 7.2),
    ],
  },
);

// --- Acera sur: la plazoleta ---

const LARGO_DEL_CENTRO = 29;
/** Metros desde la carrera 5, que en esta acera queda a la izquierda. */
const enElCentro = (puestos: readonly number[]) => puestos.map((p) => p - LARGO_DEL_CENTRO / 2);
const VENTANALES = enElCentro([3, 8.6, 14.4, 20.2, 26]);
/** Ventanas anchas arriba y un tejadillo de teja sobre los locales. */
const centroComercial: Receta = casona(
  7.6,
  { muro: 0xe9e4d6, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      ventanas(VENTANALES, 4.6, 1.5, 3, 0x4a4f50),
      { ...barandas(VENTANALES, 3, 4.6, 1.5, 0), cantidad: 4 },
      relieve([0], 28.9, 4.3, 0.2, 0.15, 0xd8d2c2),
      relieve([0], 28.9, 3.35, 0.14, 1.2, 0x5f4236),
      relieve([0], 28.9, 3.49, 0.14, 0.75, TEJA),
      ventanas(enElCentro([2.4, 6, 9.6, 13.2, 16.8, 20.4, 24, 27.2]), 0, 2.8, 2.5, 0x8a8781),
    ],
  },
);

export const calle6Carrera5: Readonly<Record<string, Receta>> = {
  'edificio-706175530': casaDeTresPisos,
  'calle-6-almacen': almacen,
  'edificio-706175533': casaDeLaVitrina,
  'calle-6-centro-comercial': centroComercial,
};
