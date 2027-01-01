import type { Cuerpo, Detalle } from '@popatown/core';
import { faroles } from './adornos.ts';
import {
  alNorte,
  alSur,
  barandas,
  casona,
  puertas,
  rejas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { conHoja } from './hojas.ts';
import { DE_LA_10A_A_LA_11, enLaCalle7, FONDO } from './lotes-de-la-calle-7-a.ts';
import { canal, LADRILLO, pintada, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 7, de la carrera 10A a la 11. Se miró en Mapillary: kaxtillo, 21-05-2020. Son vistos el orden de las casas, sus
// pisos, sus colores y qué puertas y ventanas tienen; los puestos van con ±1,5 m y las alturas con ±0,5 m. Todo se cuenta
// en metros desde la carrera 10A hacia el occidente.

const BLANCO = 0xf3f1eb;
const CREMA = 0xe9e0ca;
const COLORES = { muro: BLANCO, techo: TEJA, hierro: HIERRO } as const;
const NEGRO = 0x2a2725;
const CAFE = 0x53301f;
const ROJIZA = 0x69443c;
const TERRACOTA = 0x957362;
const VINOTINTO = 0x69504b;
const PERSIANA_BLANCA = 0xd5d2c9;
const PISO_DE_ARRIBA = 3.7;

/** El ladrillo sin revocar de una medianera, por encima de la casa baja del occidente. */
export const medianera = (desde: number, altura: number): readonly Detalle[] => [
  relieve([0], FONDO - 0.2, desde, altura - desde - 0.4, 0.02, LADRILLO),
];

/** Una esquina de dos pisos junto a una casa baja, cuando el mapa las trae como una sola. */
export const conAla = (baja: Receta, ala: Cuerpo): Receta => ({
  ...baja,
  ...(baja.fachada && { fachada: { ...baja.fachada, cuerpos: [ala] } }),
});

// --- Acera sur, de la carrera 11 a la 10A ---

const enLaDrogueria = alNorte(40.4, 56);
const porLa11 = alNorte(0, FONDO);
/** La esquina y la casa de la puerta roja comparten techo, canal y zócalo. */
const drogueria: Receta = casona(4.5, COLORES, {
  norte: [
    zocalo(TERRACOTA, 1),
    puertas(enLaDrogueria([54.5]), 1.9, NEGRO),
    faroles(enLaDrogueria([52]), 2.6, 0.75),
    ...ventanasDeReja(enLaDrogueria([50.3]), 1.1, undefined, 1.1, 1.9),
    ...conHoja('metalica', [puertas(enLaDrogueria([48.6]), 1.2, NEGRO)]),
    ...ventanasDeReja(enLaDrogueria([45.3]), 0.9, undefined, 1.2, 1.8),
    puertas(enLaDrogueria([42]), 1.6, ROJIZA),
    canal(15.6, 4.5, CAFE),
  ],
  occidente: [
    zocalo(TERRACOTA, 1),
    ventanas(porLa11([2]), 0.35, 2.4, 3, NEGRO),
    ventanas(porLa11([6]), 0.35, 2.4, 1.5, NEGRO),
  ],
});

const AZUL = 0xa9b6c6;
const AZUL_VIVO = 0x6a829c;
const enLaAzul = alNorte(28.4, 40.4);
/** Dos balcones sobre repisas azules y, al lado, dos ventanas de cuadrícula encima de un portón dorado. */
const casaAzul: Receta = casona(
  6.9,
  { ...COLORES, muro: AZUL },
  {
    norte: [
      ...ventanasDeReja(enLaAzul([39.1]), 1.3, undefined, 1, 1.7),
      puertas(enLaAzul([37.6]), 0.9, NEGRO),
      puertas(enLaAzul([35.3]), 2.4, 0x6f6a60),
      puertas(enLaAzul([31.5]), 2.9, 0xa8976a),
      puertas(enLaAzul([29.2]), 0.7, 0xa8976a),
      // Las columnas y la franja que enmarcan el local.
      relieve(enLaAzul([28.6, 33.5]), 0.4, 0, 3.3, 0.04, AZUL_VIVO),
      relieve(enLaAzul([31.1]), 5.2, 3.3, 0.15, 0.1, AZUL_VIVO),
      ventanas(enLaAzul([29.5, 31.9]), 4.1, 1.7, 1.5, 0x59605c),
      rejas(enLaAzul([29.5, 31.9]), 4.1, 1.7, 1.5),
      relieve(enLaAzul([29.5, 31.9]), 1.8, 3.98, 0.12, 0.15, AZUL_VIVO),
      ventanas(enLaAzul([35.2, 38.3]), PISO_DE_ARRIBA, 2.4, 1.1, NEGRO),
      relieve(enLaAzul([35.2, 38.3]), 1.8, PISO_DE_ARRIBA - 0.35, 0.25, 0.45, AZUL_VIVO),
      { ...barandas(enLaAzul([35.2, 38.3]), 2.2, PISO_DE_ARRIBA, 1, 0.6), cantidad: 8 },
      faroles(enLaAzul([40]), 2.6, 0.75),
    ],
  },
);

const enLaCrema = alNorte(23.3, 28.4);
const casaCrema: Receta = casona(
  6.7,
  { ...COLORES, muro: CREMA },
  {
    norte: [
      puertas(enLaCrema([25.5]), 2.9, 0x8f9f7c),
      faroles(enLaCrema([27.8]), 2.6, 0.75),
      ventanas(enLaCrema([24.7, 27]), 4.2, 1.6, 0.9, NEGRO),
      rejas(enLaCrema([24.7, 27]), 4.2, 1.6, 0.9),
    ],
  },
);

const enLaDePersianas = alNorte(18, 23.3);
const casaDePersianas: Receta = casona(4.1, COLORES, {
  norte: [
    ...conHoja('metalica', [puertas(enLaDePersianas([22.1]), 1.8, 0xe3e1db)]),
    puertas(enLaDePersianas([19.6]), 2.1, PERSIANA_BLANCA),
    canal(5.3, 4.1, 0xdedbd2),
  ],
});

const enLaTurquesa = alNorte(11.4, 18);
const casaDeLaPuertaTurquesa: Receta = casona(6.6, COLORES, {
  norte: [
    puertas(enLaTurquesa([16.7]), 0.8, 0x5b8a84),
    puertas(enLaTurquesa([14.4]), 2, PERSIANA_BLANCA),
    puertas(enLaTurquesa([12.2]), 0.9, ROJIZA),
    ventanas(enLaTurquesa([15]), 4.3, 1.5, 1.2, 0x59605c),
  ],
  occidente: medianera(4.1, 6.6),
});

const enLaEsquina = alNorte(5, 11.4);
const esquinaDeLa10A: Receta = casona(4.2, COLORES, {
  norte: [
    ...conHoja('metalica', [puertas(enLaEsquina([10.1]), 2, 0xd9d7d0)]),
    faroles(enLaEsquina([8.6]), 2.6, 0.75),
    puertas(enLaEsquina([7]), 1.7, CAFE),
  ],
});

// --- Acera norte, de la carrera 11 a la 10A ---

const ALA = { desde: 52, hasta: 59.6, altura: 6.9, fondo: 14 } as const;
const enElAla = alSur(ALA.desde, ALA.hasta);
const enLaBaja = alSur(38, ALA.desde);
/** La esquina de dos pisos y la casa baja que le sigue, que el mapa junta. */
const esquinaDeLosBalcones: Receta = (() => {
  const baja = casona(4.4, COLORES, {
    sur: [
      ...ventanasDeReja(enLaBaja([50.7]), 1, undefined, 1.1, 1.8),
      ...conHoja('metalica', [puertas(enLaBaja([48.6]), 1.1, NEGRO)]),
      ...ventanasDeReja(enLaBaja([44.5]), 0.9, undefined, 1.1, 1.8),
      puertas(enLaBaja([43, 38.9]), 1, NEGRO),
      ...ventanasDeReja(enLaBaja([41.4]), 0.9, undefined, 1.1, 1.8),
      faroles(enLaBaja([46.3, 40.2]), 2.6, 0.75),
      canal(14, 4.4),
    ],
  });
  return conAla(baja, {
    contorno: enLaCalle7(DE_LA_10A_A_LA_11, 'norte', [
      [ALA.desde, 0],
      [ALA.hasta, 0],
      // El muro de la carrera 11 va en diagonal, como en el mapa.
      [60.25, 1.72],
      [61.03, ALA.fondo],
      [ALA.desde, ALA.fondo],
    ]),
    altura: ALA.altura,
    techo: 'teja',
    colores: { ...COLORES, muro: CREMA },
    frentes: [
      {
        mira: 'sur',
        pisos: [],
        detalles: [
          zocalo(VINOTINTO, 1.1),
          puertas(enElAla([57.6]), 1.2, 0x8f8672),
          ...ventanasDeReja(enElAla([54.5]), 1, undefined, 1.1, 1.8),
          ventanas(enElAla([57.3, 54.3]), PISO_DE_ARRIBA, 2.4, 1, NEGRO),
          relieve(enElAla([57.3, 54.3]), 1.6, PISO_DE_ARRIBA - 0.4, 0.3, 0.45, 0x57403a),
          {
            ...barandas(enElAla([57.3, 54.3]), 2, PISO_DE_ARRIBA, 1, 0.55),
            cantidad: 8,
          },
        ],
      },
      {
        mira: 'occidente',
        pisos: [],
        detalles: [
          zocalo(VINOTINTO, 1.1),
          puertas(alSur(1.72, ALA.fondo)([4.2]), 2.6, PERSIANA_BLANCA),
        ],
      },
    ],
  });
})();

const enLaDeLadrillo = alSur(32.3, 38);
const casaDeLaMedianera: Receta = casona(
  6.7,
  { ...COLORES, muro: 0xdfe3d8 },
  {
    sur: [
      puertas(enLaDeLadrillo([36.4]), 1.5, CAFE),
      puertas(enLaDeLadrillo([33.8]), 1, NEGRO),
      // El alerito de lámina que separa los dos pisos.
      relieve(enLaDeLadrillo([35.15]), 5.6, 3.3, 0.12, 0.7, 0x6b4038),
      ventanas(enLaDeLadrillo([36.6, 34]), 4.3, 1.6, 1, NEGRO),
    ],
    occidente: [relieve([0], 16, 4.2, 2.1, 0.02, LADRILLO)],
  },
);

const DEL_MEDIO = { desde: 17.3, hasta: 26.7 } as const;
const enLaLarga = alSur(6, 32.3);
/** Tres casas bajas que el mapa junta: crema con pilastras, blanca y crema en la esquina. */
const tresCasas: Receta = casona(
  4.3,
  { ...COLORES, muro: 0xe6dcbc },
  {
    sur: [
      ...conHoja('metalica', [puertas(enLaLarga([30.2]), 1.6, NEGRO)]),
      puertas(enLaLarga([27.8]), 1, NEGRO),
      relieve(enLaLarga([31.9, 28.9, 26.9]), 0.35, 0, 3.6, 0.06, 0xd8cfb8),
      ...pintada(
        {
          desde: enLaLarga([DEL_MEDIO.hasta])[0] ?? 0,
          hasta: enLaLarga([DEL_MEDIO.desde])[0] ?? 0,
          alto: 3.9,
          color: BLANCO,
        },
        [puertas(enLaLarga([21.8]), 1.9, CAFE)],
      ),
      canal(DEL_MEDIO.hasta - DEL_MEDIO.desde, 4.3, 0x604541, enLaLarga([22])[0]),
      faroles(enLaLarga([17.7, 6.9]), 2.6, 0.75),
      ...ventanasDeReja(enLaLarga([14.5, 8.8]), 1.2, undefined, 0.9, 2.1),
      puertas(enLaLarga([12]), 1.2, 0x8f8060),
    ],
  },
);

export const calle7Carrera10A: Readonly<Record<string, Receta>> = {
  'calle-7-sur-k10a-1': esquinaDeLa10A,
  'calle-7-sur-k10a-2': casaDeLaPuertaTurquesa,
  'calle-7-sur-k10a-3': casaDePersianas,
  'calle-7-sur-k10a-4': casaCrema,
  'calle-7-sur-k10a-5': casaAzul,
  'calle-7-sur-k10a-6': drogueria,
  'conjunto-10400841': esquinaDeLosBalcones,
  'edificio-754728421': casaDeLaMedianera,
  'conjunto-10400840': tresCasas,
};
