import { faroles } from './adornos.ts';
import { conAla, medianera } from './calle-7-carrera-10a.ts';
import { alNorte, alSur, barandas, casona, puertas, ventanas, ventanasDeReja } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { conHoja } from './hojas.ts';
import { DE_LA_10_A_LA_10A, enLaCalle7, FONDO } from './lotes-de-la-calle-7-a.ts';
import { canal, conMarco, plano, relieve, tabla, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 7, de la carrera 10 a la 10A. Se miró en Mapillary: kaxtillo, 21-05-2020. Son vistos el orden de las casas, sus
// pisos, sus colores y qué puertas y ventanas tienen; los puestos van con ±1,5 m y las alturas con ±0,5 m. Todo se cuenta
// en metros desde la carrera 10 hacia el occidente. Lo que da a la carrera 10 no se ve en las fotos: es estimado.

const BLANCO = 0xf3f1eb;
const CREMA = 0xe9e0ca;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;
const NEGRO = 0x2a2725;
const CAFE = 0x53301f;
const TERRACOTA = 0x8a655a;
const PERSIANA_BLANCA = 0xd5d2c9;
const PERSIANA_OCRE = 0xa08a63;
const PISO_DE_ARRIBA = 3.7;

// --- Acera sur, de la carrera 10A a la 10 ---

const enLaVieja = alNorte(84.4, 91);
const porLa10A = alNorte(0, FONDO);
const esquinaVieja: Receta = casona(4.1, COLORES, {
  norte: [
    puertas(enLaVieja([89.8]), 0.9, CAFE),
    ...ventanasDeReja(enLaVieja([87.7]), 0.8, undefined, 1.2, 1.5),
    puertas(enLaVieja([85.5]), 1.5, PERSIANA_OCRE),
  ],
  occidente: [
    puertas(porLa10A([2.6]), 1.3, CAFE),
    puertas(porLa10A([6.6]), 1.1, 0x5a4636),
    ventanas(porLa10A([8.6]), 1.3, 1.5, 0.8, NEGRO),
    faroles(porLa10A([5.6]), 2.6, 0.75),
  ],
});

const enLaAngosta = alNorte(80.5, 84.4);
const casaAngosta: Receta = casona(6.4, COLORES, {
  norte: [
    zocalo(0xd3c3a0, 1),
    ventanas(enLaAngosta([83.2]), 1.1, 1.8, 1.3, NEGRO),
    puertas(enLaAngosta([81.3]), 0.8, NEGRO),
    ventanas(enLaAngosta([83.2]), 4.2, 1.6, 1.3, NEGRO),
    ventanas(enLaAngosta([81.4]), PISO_DE_ARRIBA, 2.2, 0.9, NEGRO),
    { ...barandas(enLaAngosta([81.4]), 1.6, PISO_DE_ARRIBA, 1, 0.6), cantidad: 6 },
  ],
  occidente: medianera(3.9, 6.4),
});

const enLaDeLaLosa = alNorte(71.6, 80.5);
/** Una losa corrida sostiene los dos balcones, entre pilares que se abren abajo. */
const casaDeLaLosa: Receta = casona(7.2, COLORES, {
  norte: [
    puertas(enLaDeLaLosa([79.6]), 0.8, NEGRO),
    puertas(enLaDeLaLosa([77.9]), 1.8, 0x8b887d),
    puertas(enLaDeLaLosa([73.9]), 2.6, 0x8b887d),
    relieve(enLaDeLaLosa([72.1, 75.7]), 0.75, 0, 1.1, 0.06, 0x6f5a50),
    relieve(enLaDeLaLosa([76.4]), 0.45, 0, 3.5, 0.16),
    relieve(enLaDeLaLosa([76.05]), 8.9, 3.5, 0.18, 0.7),
    ventanas(enLaDeLaLosa([78.2, 74.2]), PISO_DE_ARRIBA, 2.5, 1, NEGRO),
    { ...barandas(enLaDeLaLosa([78.2, 74.2]), 2.2, PISO_DE_ARRIBA, 1, 0.68), cantidad: 8 },
    faroles(enLaDeLaLosa([76.1]), 2.6, 0.75),
  ],
});

const enLaDeCelosias = alNorte(63.4, 71.6);
const LISTON = 0xe9e7e0;
const casaDeCelosias: Receta = casona(
  6.3,
  { ...COLORES, hierro: LISTON },
  {
    norte: [
      ...conHoja('metalica', [puertas(enLaDeCelosias([70, 66]), 2.1, 0xdad8d1)]),
      // La celosía: tablillas blancas sobre el hueco.
      ventanas(enLaDeCelosias([69.4]), 4, 1.7, 2, NEGRO),
      ...[4.2, 4.6, 5, 5.4].map((base) =>
        relieve(enLaDeCelosias([69.4]), 2, base, 0.14, 0.03, LISTON),
      ),
      ventanas(enLaDeCelosias([65.6]), PISO_DE_ARRIBA, 2.1, 1.3, 0x59605c),
      { ...barandas(enLaDeCelosias([65.6]), 2.6, PISO_DE_ARRIBA, 0.95, 0.6), cantidad: 6 },
    ],
  },
);

const enLaDeBloque = alNorte(55.1, 63.4);
const casaDeBloque: Receta = casona(4.3, COLORES, {
  norte: [
    ...conHoja('metalica', [
      puertas(enLaDeBloque([62.5]), 1.3, NEGRO),
      puertas(enLaDeBloque([59.4]), 2.3, NEGRO),
    ]),
    puertas(enLaDeBloque([56.1]), 1, 0x4a4641),
    canal(8.3, 4.3, 0xa9a494),
  ],
});

const enLaDelAlero = alNorte(47.8, 55.1);
/** La del alero de madera medio caído. */
const casaDelAlero: Receta = casona(
  4,
  { ...COLORES, muro: 0xe9e5da, techo: 0x6b5143 },
  {
    norte: [
      ...ventanasDeReja(enLaDelAlero([53.7]), 1.1, undefined, 1.1, 1.8),
      puertas(enLaDelAlero([51.8]), 0.9, NEGRO),
      ...ventanasDeReja(enLaDelAlero([49.2]), 1, undefined, 1.1, 1.7),
      // Las cabezas de las vigas.
      relieve(enLaDelAlero([48.6, 50.1, 51.6, 53.1, 54.6]), 0.14, 3.42, 0.14, 0.8, 0x4d3a2e),
    ],
  },
);

const enElParqueadero = alNorte(40, 47.8);
const parqueadero: Receta = casona(4.5, COLORES, {
  norte: [
    zocalo(TERRACOTA, 1),
    ...conHoja('porton', [puertas(enElParqueadero([46.2]), 2, 0x4a4641)]),
    ventanas(enElParqueadero([42]), 1.2, 1.8, 1.5, 0x59605c),
    { ...barandas(enElParqueadero([42]), 1.7, 1.15, 1.9, 0.15), cantidad: 6 },
    canal(7.8, 4.5, 0x8d8671),
  ],
});

const enLaDeDosRejas = alNorte(33.5, 40);
const casaDeDosRejas: Receta = casona(4.2, COLORES, {
  norte: [
    ...conHoja('metalica', [
      puertas(enLaDeDosRejas([38.3]), 2.2, NEGRO),
      puertas(enLaDeDosRejas([34.7]), 1, NEGRO),
    ]),
    canal(6.5, 4.2, 0x8d8671),
  ],
});

const enLaDelCanalVerde = alNorte(27.9, 33.5);
const casaDelCanalVerde: Receta = casona(
  4,
  { ...COLORES, muro: 0xe6e4d8 },
  {
    norte: [
      ...conHoja('metalica', [puertas(enLaDelCanalVerde([32.6]), 1, 0x2f3a46)]),
      puertas(enLaDelCanalVerde([30.2]), 1.8, 0x5f6b60),
      relieve(enLaDelCanalVerde([30.2]), 2.3, 2.9, 0.12, 0.05, 0xa9bfa8),
      faroles(enLaDelCanalVerde([31.9]), 2.6, 0.75),
      canal(5.6, 4, 0x93a893),
    ],
  },
);

const enLaDeBaldosa = alNorte(5, 27.9);
/** Las tres ventanas altas llevan reja y una repisa de madera encima. */
const esquinaDeBaldosa: Receta = casona(4.5, COLORES, {
  norte: [
    zocalo(0x94766b, 1.05),
    ...conHoja('metalica', [
      puertas(enLaDeBaldosa([26.4, 20.8]), 1.1, CAFE),
      puertas(enLaDeBaldosa([11.7]), 1.4, CAFE),
    ]),
    ventanas(enLaDeBaldosa([23.4, 16.9, 7.5]), 1.15, 1.95, 1.2, CAFE),
    {
      ...barandas(enLaDeBaldosa([23.4, 16.9, 7.5]), 1.2, 1.15, 1.95, 0),
      cantidad: 3,
      sinPasamanos: true,
    },
    relieve(enLaDeBaldosa([23.4, 16.9, 7.5]), 1.6, 3.12, 0.1, 0.35, 0x3b2a22),
    faroles(enLaDeBaldosa([9.2]), 2.6, 0.75),
  ],
});

// --- Acera norte, de la carrera 10A a la 10 ---

const CELESTE = 0xa9c1d1;
const MADERA_ROJIZA = 0x5f3029;
const enLaCeleste = alSur(79.5, 93.6);
const porLa10ADelNorte = alSur(0, 19.2);
const casaCeleste: Receta = casona(
  6.9,
  { ...COLORES, muro: CELESTE },
  {
    sur: [
      zocalo(0xb9ab9a, 1),
      puertas(enLaCeleste([90.6]), 1.6, 0x7a4a3a),
      puertas(enLaCeleste([85.6]), 2.2, 0x8a5a45),
      ventanas(enLaCeleste([90.2, 86.2]), PISO_DE_ARRIBA, 2.4, 1, MADERA_ROJIZA),
      relieve(enLaCeleste([90.2, 86.2]), 1.9, PISO_DE_ARRIBA - 0.35, 0.28, 0.45, BLANCO),
      { ...barandas(enLaCeleste([90.2, 86.2]), 1.9, PISO_DE_ARRIBA, 1, 0.5), cantidad: 8 },
      faroles(enLaCeleste([88.2]), 2.6, 0.75),
    ],
    occidente: [
      zocalo(0xb9ab9a, 1),
      ventanas(porLa10ADelNorte([2.2]), 1, 1.7, 1.3, 0x7a4a3a),
      ventanas(porLa10ADelNorte([2.2]), PISO_DE_ARRIBA, 2.4, 1.3, MADERA_ROJIZA),
      relieve(porLa10ADelNorte([2.2]), 2, PISO_DE_ARRIBA - 0.35, 0.28, 0.45, BLANCO),
      { ...barandas(porLa10ADelNorte([2.2]), 2, PISO_DE_ARRIBA, 1, 0.5), cantidad: 8 },
    ],
  },
);

const enLaDelAlerito = alSur(68.9, 79.5);
const casaDelAlerito: Receta = casona(
  6.5,
  { ...COLORES, muro: 0xddd0b2 },
  {
    sur: [
      zocalo(0xb5a080, 0.9),
      puertas(enLaDelAlerito([78.4, 70]), 1.1, CAFE),
      puertas(enLaDelAlerito([76.6]), 0.9, NEGRO),
      puertas(enLaDelAlerito([74.2]), 1.7, 0x7a6f55),
      puertas(enLaDelAlerito([72.3]), 0.9, CAFE),
      relieve(enLaDelAlerito([74.2]), 10.5, 3.2, 0.14, 0.8, 0x6b5a4c),
      ventanas(enLaDelAlerito([77.6, 74.6, 71.6]), 4, 1.8, 0.9, NEGRO),
      faroles(enLaDelAlerito([71.2]), 2.3, 0.7),
    ],
  },
);

const enLaDeLadrillo = alSur(56.3, 68.9);
const casaDelZocaloDeLadrillo: Receta = casona(4.4, COLORES, {
  sur: [
    zocalo(0xa08468, 0.95),
    ventanas(enLaDeLadrillo([67.2, 60.9]), 1.15, 1.9, 1.1, NEGRO),
    { ...barandas(enLaDeLadrillo([67.2, 60.9]), 1.1, 1.15, 1.9, 0), cantidad: 4 },
    puertas(enLaDeLadrillo([65]), 1, NEGRO),
    ...conHoja('porton', [puertas(enLaDeLadrillo([58.1]), 1.7, 0x3f352e)]),
    faroles(enLaDeLadrillo([63.2]), 2.6, 0.75),
  ],
});

const enLaDeCopetes = alSur(43.2, 56.3);
/** Las rejas altas acaban en un copete labrado. */
const casaDeLosCopetes: Receta = casona(4.4, COLORES, {
  sur: [
    puertas(enLaDeCopetes([55.3, 44.6]), 0.9, NEGRO),
    ventanas(enLaDeCopetes([53, 51.2, 47.6]), 1.2, 1.9, 1.3, NEGRO),
    { ...barandas(enLaDeCopetes([53, 51.2, 47.6]), 1.3, 1.2, 1.9, 0), cantidad: 3 },
    plano(enLaDeCopetes([53, 51.2, 47.6]), 3.1, 0.03, tabla(0.5, 0.22), HIERRO),
    faroles(enLaDeCopetes([49.3]), 2.6, 0.75),
  ],
});

const enLaDeLocales = alSur(30.1, 43.2);
const casaDeLocales: Receta = casona(4.3, COLORES, {
  sur: [
    relieve(enLaDeLocales([41.3, 38]), 0.9, 0, 0.95, 0.04, TERRACOTA),
    puertas(enLaDeLocales([42.3]), 0.7, NEGRO),
    ...conHoja('metalica', [puertas(enLaDeLocales([39.7]), 1.5, 0x3a4438)]),
    puertas(enLaDeLocales([35.6]), 2, PERSIANA_BLANCA),
    puertas(enLaDeLocales([32.9]), 0.9, CREMA),
  ],
});

const GRIS = 0x5b5a56;
const MATERAS = 0x7a4540;
const ESQUINA = { desde: 2.9, hasta: 14.4, altura: 6.9, fondo: 14 } as const;
const enLaBaja = alSur(ESQUINA.hasta, 30.1);
const enLaPunta = alSur(ESQUINA.desde, ESQUINA.hasta);
/** Una casa baja de vanos con marco gris y la esquina de dos pisos, que el mapa junta. */
const esquinaDeMarcosGrises: Receta = (() => {
  const baja = casona(4.3, COLORES, {
    sur: [
      ...conHoja('metalica', [puertas(enLaBaja([28.4, 25.4]), 2, 0x8b887d)]),
      conMarco(enLaBaja([21.3]), {
        ancho: 1.5,
        base: 0.5,
        alto: 2.1,
        marco: 0.2,
        piedra: GRIS,
        hoja: NEGRO,
      }),
      conMarco(enLaBaja([18.6]), {
        ancho: 0.9,
        base: 0,
        alto: 2.6,
        marco: 0.2,
        piedra: GRIS,
        hoja: NEGRO,
      }),
      conMarco(enLaBaja([16.3]), {
        ancho: 0.9,
        base: 0.5,
        alto: 2.1,
        marco: 0.2,
        piedra: GRIS,
        hoja: NEGRO,
      }),
      canal(15.7, 4.3),
    ],
  });
  return conAla(baja, {
    contorno: enLaCalle7(DE_LA_10_A_LA_10A, 'norte', [
      [ESQUINA.desde, 0],
      [ESQUINA.hasta, 0],
      [ESQUINA.hasta, ESQUINA.fondo],
      [3.03, ESQUINA.fondo],
    ]),
    altura: ESQUINA.altura,
    techo: 'teja',
    colores: COLORES,
    frentes: [
      {
        mira: 'sur',
        pisos: [],
        detalles: [
          zocalo(GRIS, 0.5),
          faroles(enLaPunta([13.7, 8.6]), 2.6, 0.75),
          conMarco(enLaPunta([12]), {
            ancho: 1.6,
            base: 0,
            alto: 2.6,
            marco: 0.2,
            piedra: GRIS,
            hoja: 0x6a5140,
          }),
          conMarco(enLaPunta([5.6]), {
            ancho: 1.3,
            base: 0.5,
            alto: 2.2,
            marco: 0.2,
            piedra: GRIS,
            hoja: NEGRO,
          }),
          ventanas(enLaPunta([11.6, 6.6]), PISO_DE_ARRIBA, 2.4, 1.1, NEGRO),
          relieve(enLaPunta([11.6, 6.6]), 1.9, PISO_DE_ARRIBA - 0.4, 0.3, 0.45, GRIS),
          { ...barandas(enLaPunta([11.6, 6.6]), 2, PISO_DE_ARRIBA, 1, 0.5), cantidad: 8 },
          // Las materas del balcón de la punta.
          {
            tipo: 'adorno',
            en: enLaPunta([6, 7.2]),
            base: PISO_DE_ARRIBA + 0.75,
            separacion: 0.62,
            piezas: [
              {
                forma: 'caja',
                centro: [0, 0.1, 0],
                medidas: [0.35, 0.25, 0.25],
                color: MATERAS,
              },
            ],
          },
        ],
      },
      {
        // Estimado: las fotos no muestran lo que da a la carrera 10.
        mira: 'oriente',
        pisos: [],
        detalles: [
          zocalo(GRIS, 0.5),
          puertas([-3.5], 1.3, CAFE),
          ventanas([0.5, 4], 1.1, 1.6, 1, NEGRO),
          ventanas([-3.5, 0.5, 4], PISO_DE_ARRIBA + 0.5, 1.6, 1, NEGRO),
        ],
      },
    ],
  });
})();

export const calle7Carrera10: Readonly<Record<string, Receta>> = {
  'calle-7-sur-k10-1': esquinaDeBaldosa,
  'calle-7-sur-k10-2': casaDelCanalVerde,
  'calle-7-sur-k10-3': casaDeDosRejas,
  'calle-7-sur-k10-4': parqueadero,
  'calle-7-sur-k10-5': casaDelAlero,
  'calle-7-sur-k10-6': casaDeBloque,
  'calle-7-sur-k10-7': casaDeCelosias,
  'calle-7-sur-k10-8': casaDeLaLosa,
  'calle-7-sur-k10-9': casaAngosta,
  'calle-7-sur-k10-10': esquinaVieja,
  'edificio-754728455': casaCeleste,
  'edificio-754728454': casaDelAlerito,
  'conjunto-10400845': casaDelZocaloDeLadrillo,
  'conjunto-10400844': casaDeLosCopetes,
  'conjunto-10400843': casaDeLocales,
  'edificio-754728450': esquinaDeMarcosGrises,
};
