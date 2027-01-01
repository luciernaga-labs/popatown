import type { Detalle } from '@popatown/core';
import { faroles } from './adornos.ts';
import {
  alNorte,
  alSur,
  casona,
  peldanos,
  puertas,
  puertasEnBajada,
  rejas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { conHoja } from './hojas.ts';
import { canal, conMarco, LADRILLO, MADERA, piedrasDeEsquina, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 7, de la carrera 8 a la 9. Misma serie de kaxtillo que la cuadra anterior (21-05-2020) y mismo error: puestos
// ±1,5 m, alturas ±0,5 m. Aquí todas las casas son de un piso; el mapa no trae alturas y el juego suponía dos. Todo se
// cuenta en metros desde la carrera 8 hacia el occidente, que es para donde baja la calle.

const BLANCO = 0xf4f2ec;
const CREMA = 0xece4d2;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;
const YESO = 0xfaf9f5;
const NEGRO = 0x2a2725;
const PERSIANA = 0x55504a;
const GRIS = 0x77746e;
const CAFE = 0x5a3220;
const LADRILLO_CLARO = 0x9c7e69;
/** Lo que baja la calle en cada metro. */
const CAIDA = 0.0113;

/** Ventana de reja con marco blanco. */
const deReja = (en: readonly number[], ancho = 1.1, base = 1, alto = 2.1): readonly Detalle[] =>
  ventanasDeReja(en, ancho, YESO, base, alto);

// --- Acera norte. Quien la mira tiene la carrera 8 a la derecha ---

const LARGO_DE_LA_LARGA = 47.78;
const enLaLarga = alSur(0, LARGO_DE_LA_LARGA);
const BAJA_LA_LARGA = { alta: 21, caida: CAIDA } as const;
/** Una sola casa blanca con la misma ventana repetida. Los respiraderos van al pie. */
const casaLarga: Receta = casona(4.6, COLORES, {
  sur: [
    conMarco(enLaLarga([2.6]), {
      ancho: 1.3,
      base: 0,
      alto: 2.7,
      marco: 0.18,
      piedra: GRIS,
      hoja: NEGRO,
    }),
    faroles(enLaLarga([4.8, 21.5, 38.5]), 2.5, 0.75),
    ...deReja(enLaLarga([7, 12.5, 17.3, 24.4, 29.2, 34, 43.5])),
    ventanas(enLaLarga([12.5, 24.4, 34]), 0.3, 0.25, 0.5, HIERRO),
    ...puertasEnBajada(BAJA_LA_LARGA, enLaLarga([40.2]), 1.3, CAFE),
    canal(LARGO_DE_LA_LARGA, 4.6),
  ],
});

const LARGO_DE_LA_CREMA = 32.35;
const enLaCrema = alSur(0, LARGO_DE_LA_CREMA);
const BAJA_LA_CREMA = { alta: 15, caida: CAIDA } as const;
const casaCrema: Receta = casona(
  4.4,
  { ...COLORES, muro: CREMA },
  {
    sur: [
      ...puertasEnBajada(BAJA_LA_CREMA, enLaCrema([2, 12.6, 15.4, 24.5]), 1.1, CAFE),
      faroles(enLaCrema([3.8, 18.2]), 2.4, 0.75),
      ...deReja(enLaCrema([6, 9.6, 21]), 1.15),
      ...ventanasDeReja(enLaCrema([28.8]), 2.2, undefined, 0.8, 2.1),
      canal(LARGO_DE_LA_CREMA, 4.4),
    ],
  },
);

const enLaDeLa9 = alSur(0, 15.5);
const enLaCarrera = alSur(0, 11.6);
const TEJA_VIEJA = 0x7c5140;
/** La esquina de la carrera 9, con un local de rejas a cada lado. Por la carrera se cuenta desde la calle 7. */
const casaDeLa9: Receta = casona(
  4.3,
  { ...COLORES, techo: TEJA_VIEJA },
  {
    sur: [
      puertas(enLaDeLa9([2.2]), 1.1, NEGRO),
      rejas(enLaDeLa9([2.2]), 0, 2.7, 1.1),
      ...ventanasDeReja(enLaDeLa9([6]), 1.2, undefined, 1, 2),
      puertas(enLaDeLa9([12.6]), 2, NEGRO),
      rejas(enLaDeLa9([12.6]), 0, 2.7, 2),
      canal(15.5, 4.3),
    ],
    occidente: [
      puertas(enLaCarrera([1.9]), 1.6, NEGRO),
      puertas(enLaCarrera([6.4, 9.8]), 1, 0x35322f),
      faroles(enLaCarrera([8.1]), 2.4, 0.7),
      canal(11.6, 4.3),
    ],
  },
);

// --- Acera sur. Quien la mira tiene la carrera 8 a la izquierda ---

const DE_LADRILLO = { marco: 0.2, piedra: LADRILLO_CLARO } as const;

const enLaDeJambas = alNorte(0, 14.4);
const casaDeJambas: Receta = casona(4.5, COLORES, {
  norte: [
    zocalo(LADRILLO_CLARO, 0.8),
    faroles(enLaDeJambas([1]), 2.5, 0.75),
    conMarco(enLaDeJambas([3.4]), {
      ancho: 2.4,
      base: 0,
      alto: 2.6,
      ...DE_LADRILLO,
      hoja: PERSIANA,
    }),
    // El toldo de la persiana, recogido.
    relieve(enLaDeJambas([3.4]), 2.8, 2.85, 0.16, 0.5, 0x6b5a48),
    conMarco(enLaDeJambas([7.3]), { ancho: 1.1, base: 0.95, alto: 1.9, ...DE_LADRILLO }),
    puertas(enLaDeJambas([11.3]), 1.5, MADERA),
    relieve(enLaDeJambas([10.25, 12.35]), 0.42, 0, 2.9, 0.22, LADRILLO_CLARO),
    relieve(enLaDeJambas([11.3]), 2.9, 2.9, 0.35, 0.3, LADRILLO_CLARO),
    canal(14.4, 4.5),
  ],
});

const enLaAlmohadillada = alNorte(0, 14);
const casaAlmohadillada: Receta = casona(4.5, COLORES, {
  norte: [
    // Las hiladas del almohadillado. Van en los paños libres, para no cruzar los vanos.
    ...[0.9, 1.7, 2.5].map((base) =>
      relieve(enLaAlmohadillada([3.25, 6.75, 12.85]), 1.5, base, 0.06, 0.03, 0xd8d4ca),
    ),
    puertas(enLaAlmohadillada([1.5]), 1.1, NEGRO),
    ...ventanasDeReja(enLaAlmohadillada([5]), 1.2, undefined, 1, 2),
    ...conHoja('porton', [puertas(enLaAlmohadillada([10]), 2.6, CAFE)]),
    faroles(enLaAlmohadillada([7.9]), 2.5, 0.75),
    canal(14, 4.5),
  ],
});

const enLaDeDosGradas = alNorte(0, 11);
const casaDeDosGradas: Receta = casona(4.3, COLORES, {
  norte: [
    puertas(enLaDeDosGradas([1.6, 4.1]), 1, CAFE),
    peldanos(enLaDeDosGradas([8]), 2),
    conMarco(enLaDeDosGradas([8]), {
      ancho: 1.5,
      base: 0.3,
      alto: 2.3,
      marco: 0.12,
      piedra: YESO,
      hoja: 0x6d5a4a,
    }),
    relieve(enLaDeDosGradas([8]), 1.7, 0.15, 0.15, 0.16, 0x8b857c),
    canal(11, 4.3),
  ],
});

const enLaAlta = alNorte(0, 18);
const casaAlta: Receta = casona(5.4, COLORES, {
  norte: [
    ...ventanasDeReja(enLaAlta([1.8, 4.1, 11.3, 13.5]), 1, undefined, 1.1, 2.8),
    ...conHoja('metalica', [puertas(enLaAlta([7.3]), 2.9, GRIS)]),
    faroles(enLaAlta([9.6]), 2.8, 0.75),
    ...conHoja('metalica', [puertas(enLaAlta([16.2]), 2.2, PERSIANA)]),
    canal(18, 5.4),
  ],
});

const enLaDelPorton = alNorte(0, 16);
const casaDelPorton: Receta = casona(4.5, COLORES, {
  norte: [
    ...deReja(enLaDelPorton([1.8]), 1.1, 0.95, 2.1),
    ...conHoja('porton', [
      conMarco(enLaDelPorton([5.2]), {
        ancho: 2.2,
        base: 0,
        alto: 2.8,
        marco: 0.28,
        piedra: LADRILLO,
        hoja: CAFE,
      }),
    ]),
    faroles(enLaDelPorton([7.6]), 2.5, 0.75),
    conMarco(enLaDelPorton([9.6]), {
      ancho: 1,
      base: 0,
      alto: 2.5,
      marco: 0.24,
      piedra: LADRILLO,
      hoja: CAFE,
    }),
    ...deReja(enLaDelPorton([13.2]), 1.9, 0.8, 2.3),
    canal(16, 4.5),
  ],
});

const LARGO_DE_LA_ESQUINA = 18;
const enLaDePiedra = alNorte(0, LARGO_DE_LA_ESQUINA);
/** La esquina suroriental de la carrera 9: el revoque deja ver piedras en la punta. */
const casaDePiedra: Receta = casona(
  4.4,
  { ...COLORES, techo: TEJA_VIEJA },
  {
    norte: [
      puertas(enLaDePiedra([1.3, 3.3]), 1, NEGRO),
      puertas(enLaDePiedra([5.9, 8.4]), 1.9, 0x5f4636),
      puertas(enLaDePiedra([11.5]), 2, CAFE),
      faroles(enLaDePiedra([13.5]), 2.4, 0.75),
      puertas(enLaDePiedra([14.8]), 1.1, NEGRO),
      rejas(enLaDePiedra([14.8]), 0, 2.7, 1.1),
      puertas(enLaDePiedra([16.9]), 1.5, NEGRO),
      ...piedrasDeEsquina(LARGO_DE_LA_ESQUINA / 2, -1, [
        [0.9, 0.35],
        [0.6, 0.3],
        [0.85, 0.35],
        [0.5, 0.3],
      ]),
      canal(LARGO_DE_LA_ESQUINA, 4.4),
    ],
  },
);

export const calle7Carrera8: Readonly<Record<string, Receta>> = {
  'conjunto-10348848': casaLarga,
  'edificio-750591150': casaCrema,
  'edificio-95170712': casaDeLa9,
  'calle-7-sur-5': casaDeJambas,
  'calle-7-sur-6': casaAlmohadillada,
  'calle-7-sur-7': casaDeDosGradas,
  'calle-7-sur-8': casaAlta,
  'calle-7-sur-9': casaDelPorton,
  'calle-7-sur-10': casaDePiedra,
};
