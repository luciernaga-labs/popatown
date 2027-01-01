import type { Cuerpo } from '@popatown/core';
import { faroles } from './adornos.ts';
import {
  alNorte,
  alSur,
  balcones,
  barandas,
  casona,
  franja,
  peldanos,
  puertas,
  puertasEnBajada,
  rejas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { conHoja } from './hojas.ts';
import { enElMapa } from './lotes-del-molino.ts';
import {
  asomar,
  canal,
  circulo,
  conMarco,
  LADRILLO,
  MADERA,
  pintada,
  plano,
  relieve,
  zocalo,
} from './piezas.ts';
import type { Receta } from './receta.ts';

// Carrera 9, de la calle 7 a la 5. El orden de los vanos se vio en dos series de Mapillary: la de augusto_ibarra
// (6-08-2016), en marcha hacia el sur, y la de edwincamilo (7-10-2021), que solo cubre la mitad norte de la cuadra de
// abajo. Los puestos son estimados sobre la perspectiva y los linderos del mapa (±1,5 m; ±3 m llegando a la calle 7), y
// las alturas también (±0,5 m). Los letreros de esas fotos no van: nadie ha confirmado que esos locales sigan. Cada
// casa se cuenta en metros desde su punta sur hacia el norte, que es para donde sube la carrera.

const BLANCO = 0xf4f2ec;
const CREMA = 0xece4d2;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;
const YESO = 0xfaf9f5;
const NEGRO = 0x2a2725;
const PERSIANA = 0x55504a;
const CAFE = 0x5a3220;
const GRANATE = 0x7c4a44;
const ROJO = 0x955248;
const MOSAICO = 0x9c6a4e;
const DE_LADRILLO = { marco: 0.24, piedra: LADRILLO } as const;

/** Lo que sube la carrera en cada metro: de la calle 7 a la 6, y de la 6 a la 5. */
const SUBE_ABAJO = 0.0117;
const SUBE_ARRIBA = 0.0189;

/** Ventana con reja de copete en punta, a ras del muro. */
const deCopete = (en: readonly number[], ancho = 1.1, base = 0.9, alto = 2.2) => [
  ventanas(en, base, alto, ancho),
  { ...barandas(en, ancho + 0.2, base - 0.1, alto + 0.35, 0.12), cantidad: 6 },
];
const deHierro = (en: readonly number[], ancho = 1) => [
  puertas(en, ancho, NEGRO),
  rejas(en, 0, 2.7, ancho),
];

// --- De la calle 7 a la 6, acera oriental. Quien la mira tiene el sur a la derecha ---

const enLaDeTresPuertas = alSur(0, 8.8);
const casaDeTresPuertas: Receta = casona(4.3, COLORES, {
  occidente: [
    puertas(enLaDeTresPuertas([1, 4.4, 7.8]), 1, 0x35322f),
    ...deCopete(enLaDeTresPuertas([2.7, 6.1]), 0.9),
    canal(8.8, 4.3),
  ],
});

const enLaDeLadrillo = alSur(0, 10.5);
/** Jambas y zócalo de ladrillo. */
const casaDeLadrillo: Receta = casona(4.3, COLORES, {
  occidente: [
    zocalo(LADRILLO, 0.7),
    faroles(enLaDeLadrillo([1.2]), 2.4, 0.7),
    conMarco(enLaDeLadrillo([3]), { ancho: 1.1, base: 0.9, alto: 1.9, ...DE_LADRILLO }),
    rejas(enLaDeLadrillo([3]), 0.9, 1.9, 1.1),
    conMarco(enLaDeLadrillo([6]), { ancho: 1.3, base: 0, alto: 2.5, ...DE_LADRILLO, hoja: NEGRO }),
    relieve(enLaDeLadrillo([6]), 2, 2.75, 0.16, 0.16, 0x2b2522),
    puertas(enLaDeLadrillo([9]), 1.9, PERSIANA),
    canal(10.5, 4.3),
  ],
});

const enLaDeCornisas = alSur(0, 21.3);
const BAJA_LA_DE_CORNISAS = { alta: -8, caida: SUBE_ABAJO } as const;
/** Dos entradas de local con cornisa honda de yeso. */
const casaDeCornisas: Receta = casona(4.6, COLORES, {
  occidente: [
    relieve(enLaDeCornisas([2.9, 7.5]), 3.2, 3.1, 0.35, 0.3, YESO),
    ...puertasEnBajada(BAJA_LA_DE_CORNISAS, enLaDeCornisas([2.9]), 1.3, NEGRO),
    ventanas(enLaDeCornisas([1.5, 4.3]), 1, 1.7, 0.5),
    faroles(enLaDeCornisas([5.3]), 2.4, 0.75),
    ...puertasEnBajada(BAJA_LA_DE_CORNISAS, enLaDeCornisas([7.5]), 2.2, NEGRO),
    ...ventanasDeReja(enLaDeCornisas([11, 13.1]), 1, undefined, 1, 1.9),
    ...puertasEnBajada(BAJA_LA_DE_CORNISAS, enLaDeCornisas([15.2]), 1.2, 0x35322f),
    faroles(enLaDeCornisas([16.5]), 2.5, 0.75),
    ...ventanasDeReja(enLaDeCornisas([18.8]), 1.3, undefined, 0.9, 2.1),
    canal(21.3, 4.6),
  ],
});

const OVALO = circulo(0.3, 10).map(([x, y]) => [x * 1.3, y * 0.8] as const);
const enLaDeOvalos = alSur(0, 8.75);
const casaDeOvalos: Receta = casona(4.5, COLORES, {
  occidente: [
    plano(enLaDeOvalos([2.2, 5]), 3.5, 0.03, OVALO, 0x6d6a64),
    puertas(enLaDeOvalos([2.2]), 1, 0x35322f),
    faroles(enLaDeOvalos([3.6]), 2.3, 0.7),
    puertas(enLaDeOvalos([6.8]), 2.2, PERSIANA),
    canal(8.75, 4.5),
  ],
});

const enLaDeRejas = alSur(0, 6.78);
const casaDeRejas: Receta = casona(4.4, COLORES, {
  occidente: [
    ...deHierro(enLaDeRejas([1, 2.7])),
    ventanas(enLaDeRejas([4.1]), 2, 0.6, 0.6),
    ...deHierro(enLaDeRejas([5.7])),
    canal(6.78, 4.4),
  ],
});

// --- De la calle 7 a la 6, acera occidental. Quien la mira tiene el norte a la derecha ---

const enLaDeBloque = alNorte(0, 15.84);
const casaDeBloque: Receta = casona(4.4, COLORES, {
  oriente: [
    puertas(enLaDeBloque([2, 4.3, 6.6]), 1, NEGRO),
    ...ventanasDeReja(enLaDeBloque([9]), 0.9, undefined, 1.1, 1.9),
    // El paño de bloque blanco y el zócalo rojo del local.
    conMarco(enLaDeBloque([11.7]), {
      ancho: 1.5,
      base: 0,
      alto: 2.6,
      marco: 0.3,
      piedra: YESO,
      hoja: NEGRO,
    }),
    relieve(enLaDeBloque([14.3]), 2.6, 0, 0.7, 0.06, ROJO),
    ventanas(enLaDeBloque([14.3]), 0.7, 2.1, 2, 0x56626a),
    canal(15.84, 4.4),
  ],
});

const LARGO_DEL_MOSAICO = 29.43;
const enLaDelMosaico = alNorte(0, LARGO_DEL_MOSAICO);
const BAJA_LA_DEL_MOSAICO = { alta: 13, caida: SUBE_ABAJO } as const;
/** La mitad sur tiene jambas rojas, y la norte, un zócalo de mosaico. */
const casaDelMosaico: Receta = casona(
  4.5,
  { ...COLORES, muro: CREMA },
  {
    oriente: [
      relieve(enLaDelMosaico([13.4]), 3, 0, 0.8, 0.05, LADRILLO),
      conMarco(enLaDelMosaico([2]), {
        ancho: 1.1,
        base: 0,
        alto: 2.45,
        marco: 0.2,
        piedra: ROJO,
        hoja: NEGRO,
      }),
      ventanas(enLaDelMosaico([5.2]), 0.5, 2.1, 1.3, 0x56626a),
      conMarco(enLaDelMosaico([8.3]), {
        ancho: 1.1,
        base: 0,
        alto: 2.5,
        marco: 0.2,
        piedra: ROJO,
        hoja: 0x6d7376,
      }),
      faroles(enLaDelMosaico([10.6]), 2.4, 0.75),
      conMarco(enLaDelMosaico([12.6]), { ancho: 1, base: 0.8, alto: 1.9, ...DE_LADRILLO }),
      ...conHoja('porton', [
        conMarco(enLaDelMosaico([16.6]), {
          ancho: 2,
          base: 0,
          alto: 2.6,
          ...DE_LADRILLO,
          hoja: CAFE,
        }),
      ]),
      ...ventanasDeReja(enLaDelMosaico([22.2]), 1.1, undefined, 1, 2.1),
      faroles(enLaDelMosaico([23.8]), 2.5, 0.75),
      ...pintada(
        { desde: 4.5, hasta: LARGO_DEL_MOSAICO / 2, alto: 0.9, vuelo: 0.05, color: MOSAICO },
        puertasEnBajada(BAJA_LA_DEL_MOSAICO, enLaDelMosaico([19.9, 28.2]), 1.1, NEGRO),
      ),
      canal(LARGO_DEL_MOSAICO, 4.5),
    ],
  },
);

const LARGO_DE_LOS_LOCALES = 18.17;
const enLosLocales = alNorte(0, LARGO_DE_LOS_LOCALES);
const locales: Receta = casona(4.4, COLORES, {
  oriente: [
    puertas(enLosLocales([2.6]), 2.8, PERSIANA),
    faroles(enLosLocales([5.1]), 2.4, 0.75),
    ...deHierro(enLosLocales([6.4])),
    ...ventanasDeReja(enLosLocales([8.5]), 0.9, undefined, 1.1, 1.8),
    puertas(enLosLocales([10.8]), 1, 0x35322f),
    relieve(enLosLocales([10.8]), 1.5, 0, 0.18, 0.3, ROJO),
    ...deCopete(enLosLocales([13]), 1.1),
    ...conHoja('dos-hojas', [puertas(enLosLocales([16]), 2.1, CAFE)]),
    canal(LARGO_DE_LOS_LOCALES, 4.4),
  ],
});

/** Lo que el mapa deja detrás de los locales. Desde la calle solo asoma el techo. */
const delFondo: Receta = casona(4.2, COLORES, {});

const enLaDeLaCalle6 = alNorte(0, 16.9);
const casaDeLaCalle6: Receta = casona(4.5, COLORES, {
  oriente: [
    puertas(enLaDeLaCalle6([1.3, 3, 4.7]), 1, 0x35322f),
    faroles(enLaDeLaCalle6([6.2]), 2.5, 0.75),
    ...deCopete(enLaDeLaCalle6([8, 11.2]), 1.2),
    puertas(enLaDeLaCalle6([14.2]), 1.5, NEGRO),
    canal(16.9, 4.5),
  ],
});

// --- De la calle 6 a la 5, acera oriental. Quien la mira tiene el sur a la derecha ---

const DOS_PISOS = 7.4;
const PISO = 4;
const AZUL = 0x27374f;

// La casa de la calle 6: un piso en la esquina y dos hacia el norte.
const LARGO_DE_LA_AZUL = 27.04;
const DONDE_SUBE = 15;
const enLaEsquinaLisa = alSur(0, DONDE_SUBE);
const enLaAzul = alSur(DONDE_SUBE, LARGO_DE_LA_AZUL);
const casaAzul: Cuerpo = {
  ...casona(DOS_PISOS, COLORES, {
    occidente: [
      franja(PISO - 0.35, 0.3, 0.16),
      ...balcones(enLaAzul([17.2, 20.6, 24.4]), {
        piso: PISO,
        ancho: 1.4,
        barrotes: 6,
        color: AZUL,
      }),
      ...puertasEnBajada({ alta: -5, caida: SUBE_ARRIBA }, enLaAzul([16.2, 18]), 0.9, AZUL),
      faroles(enLaAzul([19.2]), 2.5, 0.75),
      ...ventanasDeReja(enLaAzul([20.8]), 1, undefined, 0.9, 2.1),
      conMarco(enLaAzul([22.8]), {
        ancho: 1.1,
        base: 0,
        alto: 2.6,
        marco: 0.3,
        piedra: YESO,
        hoja: NEGRO,
      }),
      relieve(enLaAzul([22.8]), 2.1, 2.9, 0.2, 0.28, YESO),
      ...ventanasDeReja(enLaAzul([25.3]), 1.3, undefined, 0.8, 2.4),
      canal(LARGO_DE_LA_AZUL - DONDE_SUBE, DOS_PISOS),
    ],
  }).fachada,
  altura: DOS_PISOS,
  contorno: asomar(
    enElMapa([
      [-286.92, 47.28],
      [-282.94, 35.92],
      [-274.92, 38.74],
      [-278.9, 50.1],
    ]),
  ),
};
const frenteLiso = casona(4.6, COLORES, {
  occidente: [
    relieve(enLaEsquinaLisa([10.8]), 5.4, 0, 0.8, 0.05, LADRILLO),
    ventanas(enLaEsquinaLisa([3.6]), 0.6, 2.4, 1.2, NEGRO),
    faroles(enLaEsquinaLisa([5]), 2.5, 0.75),
    ...puertasEnBajada({ alta: -14, caida: SUBE_ARRIBA }, enLaEsquinaLisa([7.4]), 1.1, CAFE),
    canal(DONDE_SUBE, 4.6),
  ],
});
const casaDeLaEsquinaLisa: Receta = {
  ...frenteLiso,
  fachada: { ...frenteLiso.fachada, cuerpos: [casaAzul] },
};

const enLaDeBalconesNegros = alSur(0, 7.54);
const casaDeBalconesNegros: Receta = casona(DOS_PISOS, COLORES, {
  occidente: [
    franja(PISO - 0.35, 0.3, 0.16),
    ...balcones(enLaDeBalconesNegros([2, 5.6]), { piso: PISO, ancho: 1.4, barrotes: 6 }),
    puertas(enLaDeBalconesNegros([1.8]), 1.1, NEGRO),
    ...ventanasDeReja(enLaDeBalconesNegros([3.8]), 0.9, undefined, 1, 2),
    puertas(enLaDeBalconesNegros([5.9]), 1.5, PERSIANA),
    canal(7.54, DOS_PISOS),
  ],
});

const LARGO_DE_LA_DE_MATERAS = 25.7;
const DONDE_BAJA = 13.5;
const enLaDeMateras = alSur(0, DONDE_BAJA);
const enLaVieja = alSur(DONDE_BAJA, LARGO_DE_LA_DE_MATERAS);
const DE_MATERAS = enLaDeMateras([2.4, 6.8, 11.2]);
/** La parte baja, de muro gastado. */
const casaVieja: Cuerpo = {
  ...casona(4.7, COLORES, {
    occidente: [
      ventanas(enLaVieja([15.1]), 0.9, 1.2, 0.8),
      rejas(enLaVieja([15.1]), 0.9, 1.2, 0.8),
      faroles(enLaVieja([16.5]), 2.5, 0.75),
      puertas(enLaVieja([18.6]), 1.2, 0x3c211a),
      puertas(enLaVieja([23]), 2, MADERA),
      canal(LARGO_DE_LA_DE_MATERAS - DONDE_BAJA, 4.7),
    ],
  }).fachada,
  altura: 4.7,
  contorno: asomar(
    enElMapa([
      [-275.96, 16.07],
      [-271.92, 4.56],
      [-263.84, 7.39],
      [-267.88, 18.9],
    ]),
  ),
};
const frenteDeMateras = casona(8, COLORES, {
  occidente: [
    // Cada balcón lleva su jardinera roja por delante.
    ...balcones(DE_MATERAS, { piso: 4.3, ancho: 1.5, barrotes: 6 }),
    relieve(DE_MATERAS, 1.6, 3.85, 0.3, 0.55, ROJO),
    ventanas(enLaDeMateras([4.6, 9]), 4.9, 1.7, 0.8),
    ...puertasEnBajada(
      { alta: -14, caida: SUBE_ARRIBA },
      enLaDeMateras([1.6, 5, 11.9]),
      1.1,
      NEGRO,
    ),
    ...ventanasDeReja(enLaDeMateras([8.4]), 1.1, undefined, 1, 2),
    canal(DONDE_BAJA, 8),
  ],
});
const casaDeMateras: Receta = {
  ...frenteDeMateras,
  fachada: { ...frenteDeMateras.fachada, cuerpos: [casaVieja] },
};

// --- De la calle 6 a la 5, acera occidental. Quien la mira tiene el norte a la derecha ---

const LARGO_DE_LA_GRANATE = 28.1;
const enLaGranate = alNorte(0, LARGO_DE_LA_GRANATE);
const casaGranate: Receta = casona(4.8, COLORES, {
  oriente: [
    ...pintada(
      { desde: -LARGO_DE_LA_GRANATE / 2, hasta: -5.3, alto: 0.9, vuelo: 0.05, color: GRANATE },
      [
        conMarco(enLaGranate([2, 7.2]), {
          ancho: 1,
          base: 0,
          alto: 2.4,
          marco: 0.18,
          piedra: GRANATE,
          hoja: NEGRO,
        }),
        ...deCopete(enLaGranate([4.6]), 1.5, 0.95, 2.4),
      ],
    ),
    ...puertasEnBajada({ alta: 11.5, caida: SUBE_ARRIBA }, enLaGranate([11.2, 20.6]), 1.1, NEGRO),
    faroles(enLaGranate([13, 22.3]), 2.5, 0.75),
    ...ventanasDeReja(enLaGranate([15.4, 18]), 1.1, undefined, 0.9, 2.2),
    ...deCopete(enLaGranate([25.4]), 1.4, 0.9, 2.4),
    canal(LARGO_DE_LA_GRANATE, 4.8),
  ],
});

const enLaDelParqueadero = alNorte(0, 7.36);
const casaDelParqueadero: Receta = casona(4.5, COLORES, {
  oriente: [
    puertas(enLaDelParqueadero([2.6]), 2.4, NEGRO),
    faroles(enLaDelParqueadero([4.5]), 2.5, 0.75),
    puertas(enLaDelParqueadero([6]), 1, 0x35322f),
    canal(7.36, 4.5),
  ],
});

const PIEDRA_CLARA = 0xa9906c;
const enLaDelPortico = alNorte(0, 7.24);
/** Una entrada entre dos pilares de piedra. El mapa la deja 2 m atrás y más angosta; en las fotos sigue el muro. */
const casaDelPortico: Receta = {
  ...casona(4.5, COLORES, {
    oriente: [
      ...ventanasDeReja(enLaDelPortico([1.8]), 1, undefined, 1, 2),
      puertas(enLaDelPortico([5.1]), 1.5, 0x4a4540),
      relieve(enLaDelPortico([4.1, 6.1]), 0.4, 0, 2.9, 0.2, PIEDRA_CLARA),
      relieve(enLaDelPortico([5.1]), 2.6, 2.9, 0.3, 0.26, PIEDRA_CLARA),
      canal(7.24, 4.5),
    ],
  }),
  contorno: enElMapa([
    [-285.61, 26.66],
    [-283.27, 19.67],
    [-285.53, 18.89],
    [-304.78, 12.28],
    [-309.49, 10.65],
    [-310.53, 13.68],
    [-302.56, 20.84],
  ]),
};

const LARGO_DE_LA_DE_GRADAS = 15.6;
const enLaDeGradas = alNorte(0, LARGO_DE_LA_DE_GRADAS);
const casaDeGradas: Receta = casona(DOS_PISOS, COLORES, {
  oriente: [
    franja(PISO - 0.35, 0.3, 0.14),
    ...balcones(enLaDeGradas([2.6, 7.8, 13]), {
      piso: PISO,
      ancho: 1.7,
      barrotes: 7,
      color: CAFE,
    }),
    ventanas(enLaDeGradas([2.2]), 0.35, 2.4, 1.5, PERSIANA),
    peldanos(enLaDeGradas([2.2]), 1.9),
    ventanas(enLaDeGradas([5.4]), 1, 1.9, 0.8),
    puertas(enLaDeGradas([8, 11]), 1.1, CAFE),
    puertas(enLaDeGradas([13.8]), 1.2, AZUL),
    canal(LARGO_DE_LA_DE_GRADAS, DOS_PISOS),
  ],
});

export const carrera9Sur: Readonly<Record<string, Receta>> = {
  'edificio-750591160': casaDeTresPuertas,
  'edificio-750591159': casaDeLadrillo,
  'edificio-750591156': casaDeCornisas,
  'edificio-750591153': casaDeOvalos,
  'edificio-750591152': casaDeRejas,
  'edificio-754717490': casaDeBloque,
  'conjunto-10400733': casaDelMosaico,
  'carrera-9-locales': locales,
  'edificio-754717495': delFondo,
  'edificio-754717497': delFondo,
  'edificio-754717496': casaDeLaCalle6,
  'edificio-712155007': casaDeLaEsquinaLisa,
  'edificio-712155008': casaDeBalconesNegros,
  'edificio-712155010': casaDeMateras,
  'edificio-754717572': casaGranate,
  'edificio-754717571': casaDelParqueadero,
  'edificio-754717569': casaDelPortico,
  'edificio-754717570': casaDeGradas,
};
