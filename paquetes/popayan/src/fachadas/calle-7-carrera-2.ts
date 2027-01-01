import type { Detalle } from '@popatown/core';
import { faroles } from './adornos.ts';
import {
  alNorte,
  alSur,
  casona,
  franja,
  peldanos,
  puertas,
  rejas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { conHoja } from './hojas.ts';
import { canal, conMarco, pinaculos, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 7, de la carrera 2 a la 3. Se miró en Mapillary: kaxtillo, 21-05-2020 para las esquinas de la carrera 3, y
// 18-02-2016 para las cinco casas que llegan a la carrera 2. De esas cinco son vistos los colores, el piso y qué tienen;
// dónde empieza cada una y los puestos son estimados. Las del medio no se alcanzan a ver y se quedan sin receta. En metros
// desde la carrera 2 hacia el occidente.

const BLANCO = 0xf3f1eb;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;
const YESO = 0xfaf9f5;
const NEGRO = 0x2a2725;
const CAFE = 0x53301f;
const VIDRIO = 0x4a5256;

// --- Acera sur, desde la carrera 2 ---

const enLaDeLaEsquina = alNorte(6, 15);
const casaDeLaEsquina: Receta = casona(4.3, COLORES, {
  norte: [
    zocalo(0x8a867e, 0.85),
    puertas(enLaDeLaEsquina([8.4]), 1.2, CAFE),
    ...ventanasDeReja(enLaDeLaEsquina([12]), 1.2, YESO, 1, 1.9),
    faroles(enLaDeLaEsquina([10.2]), 2.5, 0.75),
  ],
});

const enLaCeleste = alNorte(15, 24);
const casaCeleste: Receta = casona(
  4.2,
  { ...COLORES, muro: 0xa9c3cd },
  {
    norte: [
      ...conHoja('porton', [puertas(enLaCeleste([17.6]), 2.4, 0xe9e7e0)]),
      ventanas(enLaCeleste([21.6]), 1, 1.8, 1.3, VIDRIO),
    ],
  },
);

const DE_LADRILLO = { marco: 0.16, piedra: 0x8f6a5c } as const;
const enLaDeLadrillo = alNorte(24, 34);
const casaDeLadrillo: Receta = casona(4.4, COLORES, {
  norte: [
    zocalo(DE_LADRILLO.piedra, 0.85),
    conMarco(enLaDeLadrillo([28.8]), {
      ancho: 1.2,
      base: 0,
      alto: 2.6,
      ...DE_LADRILLO,
      hoja: CAFE,
    }),
    conMarco(enLaDeLadrillo([26, 31.8]), { ancho: 1.2, base: 1, alto: 1.8, ...DE_LADRILLO }),
    canal(10, 4.4),
  ],
});

const DE_CAFE = { marco: 0.12, piedra: 0x5e4232 } as const;
const enLaCrema = alNorte(34, 43);
const casaCrema: Receta = casona(
  4.2,
  { ...COLORES, muro: 0xe9dfc6 },
  {
    norte: [
      zocalo(0x564d46, 0.8),
      puertas(enLaCrema([38.5]), 1.1, CAFE),
      conMarco(enLaCrema([36, 41]), { ancho: 1.2, base: 1, alto: 1.8, ...DE_CAFE, hoja: VIDRIO }),
    ],
  },
);

const enLaOcre = alNorte(43, 53);
const casaOcre: Receta = casona(
  4.4,
  { ...COLORES, muro: 0xcba873 },
  {
    norte: [
      zocalo(0x95685a, 0.85),
      ...conHoja('porton', [puertas(enLaOcre([45.8]), 2.4, 0x6a4128)]),
      ...ventanasDeReja(enLaOcre([50.4]), 1.2, undefined, 1, 1.9),
      canal(10, 4.4),
    ],
  },
);

const ALTO_DE_LAS_VITRINAS = 6.6;
const enLaDeVitrinas = alNorte(88, 99);
/** Por la carrera se cuenta desde la calle 7. */
const enSuCarrera = alNorte(0, 11.5);
const marcoBlanco = { marco: 0.14, piedra: YESO, hoja: VIDRIO } as const;
const casaDeVitrinas: Receta = casona(ALTO_DE_LAS_VITRINAS, COLORES, {
  norte: [
    puertas(enLaDeVitrinas([96.9]), 2, 0x3a3532),
    puertas(enLaDeVitrinas([91.5, 93.6]), 0.9, NEGRO),
    conMarco(enLaDeVitrinas([90.2, 94.6]), { ancho: 0.9, base: 4, alto: 1.9, ...marcoBlanco }),
    franja(3.45, 0.12, 0.06),
    faroles(enLaDeVitrinas([95.3, 98.4]), 2.7, 0.75),
  ],
  occidente: [
    ventanas(enSuCarrera([3.2]), 0.25, 2.5, 3.3, 0x35383a),
    puertas(enSuCarrera([8.4]), 3, 0x35383a),
    conMarco(enSuCarrera([3.2]), { ancho: 2.5, base: 4, alto: 1.9, ...marcoBlanco }),
    conMarco(enSuCarrera([8.4]), { ancho: 2.1, base: 4, alto: 1.9, ...marcoBlanco }),
    franja(3.45, 0.12, 0.06),
    faroles(enSuCarrera([0.8, 6, 10.7]), 2.7, 0.75),
  ],
});

const enLaVieja = alNorte(0, 6.5);
const casaVieja: Receta = casona(
  6.3,
  { ...COLORES, muro: 0xd6cbb0, techo: 0x6b4d40 },
  {
    occidente: [
      zocalo(0x77705f, 0.9),
      puertas(enLaVieja([1]), 1.1, CAFE),
      ventanas(enLaVieja([4]), 1.1, 1.3, 2.3, 0x40352c),
      ventanas(enLaVieja([1.9, 5]), 4, 1.5, 1.7, 0x40352c),
      rejas(enLaVieja([4]), 1.1, 1.3, 2.3),
    ],
  },
);

// --- Acera norte, la esquina de la carrera 3 ---

const PERSIANA = 0x4d332c;
const LARGO = { calle: 19.7, carrera: 14.6 } as const;
/** Por la carrera se cuenta desde la calle 7 hacia el norte. */
const enElViejo = alSur(0, LARGO.carrera);
const deArco = { marco: 0.22, piedra: YESO, forma: 'rebajado' } as const;
const cornisas = (base: number, vuelo: number): Detalle => ({
  tipo: 'relieve',
  base,
  alto: 0.26,
  vuelo,
  color: YESO,
});
/** Blanco por la carrera y amarillo por la calle, donde casi no tiene vanos. Los grafitis no se copian. */
const edificioViejo: Receta = {
  altura: 8.6,
  fachada: {
    techo: 'plano',
    antepecho: 0.5,
    colores: { muro: BLANCO, techo: 0x8b8378, hierro: HIERRO, carpinteria: NEGRO },
    frentes: [
      {
        mira: 'occidente',
        pisos: [],
        detalles: [
          conMarco(enElViejo([2.6, 6.2]), {
            ancho: 1.5,
            base: 0.3,
            alto: 2.9,
            ...deArco,
            hoja: PERSIANA,
          }),
          peldanos(enElViejo([2.6, 6.2]), 2),
          relieve(enElViejo([2.6, 6.2]), 1.9, 0.15, 0.15, 0.12, 0x8b857c),
          puertas(enElViejo([10.6]), 2.1, PERSIANA),
          relieve(enElViejo([10.6]), 2.7, 2.75, 0.6, 0.06, 0x8f8a80),
          conMarco(enElViejo([2.6, 6.2, 10.6]), {
            ancho: 1.4,
            base: 5.1,
            alto: 2,
            ...deArco,
            hoja: VIDRIO,
          }),
          cornisas(4.25, 0.16),
          cornisas(8.1, 0.28),
          pinaculos([-7, -2.4, 2.4, 7], 9.1, YESO, -0.15),
        ],
      },
      {
        mira: 'sur',
        pisos: [],
        detalles: [
          relieve([0.3], LARGO.calle - 1, 0, 4.25, 0.02, 0xd8c795),
          relieve([0.3], LARGO.calle - 1, 4.51, 3.59, 0.02, 0xd8c795),
          cornisas(4.25, 0.16),
          cornisas(8.1, 0.28),
        ],
      },
    ],
  },
};

const enElModerno = alSur(61.3, 81.5);
const PISOS = [3.95, 6.85] as const;
const edificioModerno: Receta = {
  altura: 9.5,
  fachada: {
    techo: 'plano',
    antepecho: 0.35,
    colores: { muro: 0xf0efea, techo: 0x9c978d, hierro: HIERRO, carpinteria: NEGRO },
    frentes: [
      {
        mira: 'sur',
        pisos: [],
        detalles: [
          ...PISOS.map((base) =>
            ventanas(
              enElModerno([63.2, 65.8, 68.4, 71, 72.2, 75.6, 76.8, 79.6]),
              base,
              1.9,
              0.75,
              VIDRIO,
            ),
          ),
          puertas(enElModerno([79]), 2.3, 0xc9c6bd),
          ventanas(enElModerno([75.4, 76.6]), 1, 1.7, 0.7, VIDRIO),
          puertas(enElModerno([70.8]), 1.8, NEGRO),
          ventanas(enElModerno([65.6]), 0.9, 1.7, 3, VIDRIO),
          relieve(enElModerno([69.6]), 6.4, 3, 0.25, 1, 0xf6f5f0),
        ],
      },
    ],
  },
};

export const calle7Carrera2: Readonly<Record<string, Receta>> = {
  'calle-7-sur-k2-1': casaDeLaEsquina,
  'calle-7-sur-k2-2': casaCeleste,
  'calle-7-sur-k2-3': casaDeLadrillo,
  'calle-7-sur-k2-4': casaCrema,
  'calle-7-sur-k2-5': casaOcre,
  'calle-7-sur-k2-9': casaDeVitrinas,
  'carrera-3-sur-k7': casaVieja,
  'edificio-1594299897': edificioViejo,
  'edificio-1594305950': edificioModerno,
};
