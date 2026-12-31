import type { Detalle } from '@popatown/core';
import { desagues, materas } from './adornos.ts';
import { balcones, casona, desdeLaIzquierda, puertas, rejas, ventanas } from './casona.ts';
import { FLORES, HIERRO, TEJA } from './colores.ts';
import { canal, MADERA, pintada, relieve } from './piezas.ts';
import type { Receta } from './receta.ts';

// Carrera 11, de la calle 3 a la calle 1 del barrio, acera occidental. Al frente hay un muro. Se miró en una serie de
// Mapillary de kaxtillo (24-06-2016), en carro hacia el norte. El orden de las casas, los colores, los balcones y los
// locales son vistos; los puestos (±1,5 m) y las alturas (±0,5 m) son estimados. En la foto hay más casas que en el
// mapa: varias van juntas en un mismo contorno, y una de ladrillo antes de la calle 2 no cupo. Los letreros no van:
// nadie ha confirmado que esos locales sigan.
// Los puestos son metros desde la izquierda, vistos desde la calle: de sur a norte.

const BLANCO = 0xf3f1ea;
const CREMA = 0xe8dcb8;
const AMARILLO = 0xd9ae45;
const AZUL = 0x27405e;
const OSCURA = 0x2a2320;
const PERSIANA = 0x55565a;
const DOS_PISOS = 6.8;
const PISO = 3.6;
const FRANJA = 0x9a3a33;
const EN_HIERRO = { piso: PISO, barrotes: 7, mensula: false } as const;

const deReja = (en: readonly number[], base: number, alto: number, ancho: number): Detalle[] => [
  ventanas(en, base, alto, ancho),
  rejas(en, base, alto, ancho),
];

// --- De la calle 3 a la calle 2 ---

const enLaEsquina = (puestos: readonly number[]) => desdeLaIzquierda(12.2, puestos);
/** Por la calle 3 los puestos van desde el fondo hacia la carrera. */
const porLaCalle3 = (puestos: readonly number[]) => desdeLaIzquierda(25.2, puestos);
const BALCONES_DE_LA_3 = porLaCalle3([14.2, 19.6]);
const esquinaDeLaCalle3: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      { tipo: 'relieve', base: 3.35, alto: 0.12, vuelo: 0.06, color: FRANJA },
      { tipo: 'relieve', base: 0, alto: 0.5, vuelo: 0.05, color: FRANJA },
      ventanas(enLaEsquina([3]), 4, 1.7, 2.4, 0x5a4337),
      ventanas(enLaEsquina([7.6, 10.8]), 4.1, 1.5, 1.3, 0x5a4337),
      ventanas(enLaEsquina([3.2]), 0, 2.7, 3, OSCURA),
      puertas(enLaEsquina([8]), 1.1, OSCURA),
      canal(12.2, DOS_PISOS),
    ],
    sur: [
      { tipo: 'relieve', base: 3.35, alto: 0.12, vuelo: 0.06, color: FRANJA },
      { tipo: 'relieve', base: 0, alto: 0.5, vuelo: 0.05, color: FRANJA },
      ...balcones(BALCONES_DE_LA_3, { ...EN_HIERRO, ancho: 1.7, color: MADERA }),
      ventanas(porLaCalle3([17.4]), 0, 2.7, 2.2, OSCURA),
      puertas(porLaCalle3([23.4]), 1.7, OSCURA),
      ventanas(porLaCalle3([12.4]), 1.2, 1.3, 1.6),
      canal(25.2, DOS_PISOS),
      desagues(porLaCalle3([10]), DOS_PISOS),
    ],
  },
);

const enLaDelPortonRojo = (puestos: readonly number[]) => desdeLaIzquierda(10.5, puestos);
const casaDelPortonRojo: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      ...deReja(enLaDelPortonRojo([2.4]), 4, 1.6, 2.4),
      ...balcones(enLaDelPortonRojo([7]), { ...EN_HIERRO, ancho: 2.6, color: OSCURA }),
      ...deReja(enLaDelPortonRojo([2.4]), 0.8, 1.8, 2.6),
      ventanas(enLaDelPortonRojo([6.6]), 0, 2.6, 2.8, 0x7d3524),
      puertas(enLaDelPortonRojo([9.4]), 1, 0x7d3524),
      canal(10.5, DOS_PISOS),
      desagues(enLaDelPortonRojo([4.6]), DOS_PISOS),
    ],
  },
);

const enLasCuatro = (puestos: readonly number[]) => desdeLaIzquierda(21.7, puestos);
/** Lo que va de una casa a la otra. */
const tramo = (desde: number, hasta: number) => ({
  desde: desde - 21.7 / 2,
  hasta: hasta - 21.7 / 2,
});
const BALCON_CON_MATAS = enLasCuatro([1.8]);
/** Cuatro casas en un contorno: la blanca de las materas, la crema, la blanca de reja salida y el taller amarillo. */
const cuatroCasas: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      ...balcones(BALCON_CON_MATAS, { ...EN_HIERRO, ancho: 2.2, color: OSCURA }),
      materas(BALCON_CON_MATAS, PISO + 1, FLORES),
      ...deReja(enLasCuatro([5]), 4, 1.7, 2.2),
      puertas(enLasCuatro([1.6]), 2, OSCURA),
      puertas(enLasCuatro([5]), 1.9, PERSIANA),

      ...pintada({ ...tramo(6.9, 12.3), alto: 6.3, color: 0xcfc39c }, [
        ...balcones(enLasCuatro([8.5]), { ...EN_HIERRO, ancho: 1.9, color: MADERA }),
        ventanas(enLasCuatro([11]), 4, 1.5, 1.5, MADERA),
        ...deReja(enLasCuatro([8.6, 11]), 0, 2.6, 2),
      ]),

      ...pintada({ ...tramo(12.4, 17.6), alto: 0.5, vuelo: 0.05, color: FRANJA }, [
        ventanas(enLasCuatro([14]), 0, 2.6, 2.4, OSCURA),
        puertas(enLasCuatro([16.7]), 0.95, OSCURA),
      ]),
      ...deReja(enLasCuatro([14]), 4, 1.7, 1.5),
      ventanas(enLasCuatro([16.5]), 4.1, 1.4, 1.1, OSCURA),

      ...pintada({ ...tramo(17.7, 21.6), alto: 6.3, color: AMARILLO }, [
        ventanas(enLasCuatro([19.7]), 4.2, 1.4, 2, OSCURA),
        ventanas(enLasCuatro([19.7]), 0, 2.8, 2.8, 0x3a342e),
      ]),

      canal(21.7, DOS_PISOS),
      desagues(enLasCuatro([6.8, 12.4, 17.6]), DOS_PISOS),
    ],
  },
);

const DOS_BALCONES = desdeLaIzquierda(7.2, [2, 5.2]);
const casaDeLocalesAzules: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      ...balcones(DOS_BALCONES, { ...EN_HIERRO, ancho: 1.7, color: AZUL }),
      ventanas(DOS_BALCONES, 0, 2.6, 2.2, AZUL),
      canal(7.2, DOS_PISOS),
    ],
  },
);

const enLaDeLaCalle2 = (puestos: readonly number[]) => desdeLaIzquierda(8.1, puestos);
/** Primer piso amarillo y segundo crema. Por la calle 2 no se ve. */
const esquinaAmarilla: Receta = casona(
  DOS_PISOS,
  { muro: CREMA, techo: TEJA, hierro: HIERRO, carpinteria: AZUL },
  {
    oriente: [
      ...balcones(enLaDeLaCalle2([2.4]), { ...EN_HIERRO, ancho: 2, color: AZUL }),
      ventanas(enLaDeLaCalle2([5.9]), 4, 1.5, 1.4, AZUL),
      ...pintada({ desde: -4, hasta: 4, alto: 3.3, color: AMARILLO }, [
        puertas(enLaDeLaCalle2([1.6, 6.6]), 1.2, AZUL),
        ventanas(enLaDeLaCalle2([4.1]), 0, 2.6, 2, AZUL),
      ]),
      canal(8.1, DOS_PISOS),
    ],
  },
);

// --- De la calle 2 a la calle 1 del barrio ---

const EN_LA_CREMA = desdeLaIzquierda(8.7, [2.3, 6.2]);
const casaCrema: Receta = casona(
  DOS_PISOS,
  { muro: CREMA, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      ventanas(EN_LA_CREMA, 3.8, 2.1, 1.2, OSCURA),
      ...pintada(
        { desde: -4.3, hasta: 4.3, alto: 3.3, color: 0xdcc07a },
        deReja(EN_LA_CREMA, 0, 2.6, 2.4),
      ),
      canal(8.7, DOS_PISOS),
    ],
  },
);

const casaBlancaAngosta: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      ventanas(desdeLaIzquierda(5.5, [1.6, 3.9]), 4, 1.5, 1.1, OSCURA),
      puertas(desdeLaIzquierda(5.5, [1.3]), 1, MADERA),
      ...deReja(desdeLaIzquierda(5.5, [3.7]), 0.9, 1.7, 1.7),
      canal(5.5, DOS_PISOS),
    ],
  },
);

/** El local rojo: dos fajas y vidriera oscura. */
const localRojo: Receta = casona(
  5.6,
  { muro: 0x8f2f2b, techo: 0x77706a, hierro: HIERRO },
  {
    oriente: [
      ventanas(desdeLaIzquierda(6.2, [1.8, 4.5]), 0, 2.5, 2.3, OSCURA),
      relieve([0], 6, 2.7, 0.8, 0.12, 0xa8322c),
      relieve([0], 6, 4, 0.8, 0.12, 0xa8322c),
      canal(6.2, 5.6),
    ],
  },
);

const enLaUltima = (puestos: readonly number[]) => desdeLaIzquierda(10.1, puestos);
const casaDelFinal: Receta = casona(
  DOS_PISOS,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    oriente: [
      ventanas(enLaUltima([1.8, 5, 8.2]), 4, 1.5, 1.3, OSCURA),
      puertas(enLaUltima([2, 5.6]), 1.1, MADERA),
      ...deReja(enLaUltima([8]), 0.8, 1.8, 2),
      canal(10.1, DOS_PISOS),
      desagues(enLaUltima([3.4]), DOS_PISOS),
    ],
  },
);

export const carrera11Calle2: Readonly<Record<string, Receta>> = {
  'edificio-754705495': esquinaDeLaCalle3,
  'edificio-754705496': casaDelPortonRojo,
  'edificio-754705497': cuatroCasas,
  'edificio-754705500': casaDeLocalesAzules,
  'edificio-95172963': esquinaAmarilla,
  'edificio-95177750': casaCrema,
  'edificio-754705477': casaBlancaAngosta,
  'edificio-754705476': localRojo,
  'edificio-754705456': casaDelFinal,
};
