import type { Detalle } from '@popatown/core';
import { faroles } from './adornos.ts';
import {
  alNorte,
  alSur,
  barandas,
  casona,
  desdeLaIzquierda,
  puertas,
  rejas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import { TEJA } from './colores.ts';
import { barra, canal, circulo, PIEDRA_CAFE, plano, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 6, de la carrera 10 a la 9. Los puestos salen de dos series de Mapillary del 7-10-2021, de paolaguzman y
// edwincamilo, ajustadas con los linderos de OpenStreetMap. La acera norte se ve casi de frente: ±0,5 m. La sur
// solo se ve de lado: el orden es seguro y los puestos, ±1,5 m. Alturas y fondos, estimados. Sin fotos de las
// casas vecinas a la carrera 9 en la acera sur: siguen estimadas.

const BLANCO = 0xf1f0ec;
const GRIS = 0x6f6e6c;
const NEGRA = 0x1f1e1f;
const CAFE = 0x5a2f22;
const ROJA = 0x6e231c;
const PERSIANA = 0x9a9b9c;
const CLARA = 0xe6e6e2;

/** Reja blanca de piso a dintel, delante de una puerta de vidrio. */
const rejaBlanca = (en: readonly number[], ancho: number, vidrio: number): readonly Detalle[] => [
  puertas(en, ancho, vidrio),
  plano(
    en.flatMap((x) => [-0.4, -0.2, 0, 0.2, 0.4].map((parte) => x + parte * ancho)),
    0.05,
    0.02,
    barra([0, 0], [0, 2.6], 0.05),
    CLARA,
  ),
];

// --- Acera norte, de occidente a oriente ---

const enLaDeComputadores = alNorte(183.8, 193.2);

/** Esquina nororiental de la carrera 10. */
const casaDeLaCarrera10: Receta = casona(
  4.2,
  { muro: BLANCO, techo: TEJA },
  {
    sur: [
      ventanas(enLaDeComputadores([185.8]), 1.1, 1.6, 0.95),
      rejas(enLaDeComputadores([185.8]), 1.1, 1.6, 0.95),
      puertas(enLaDeComputadores([187.8]), 1.3),
      puertas(enLaDeComputadores([191.1]), 1),
      faroles(enLaDeComputadores([192.5]), 2.3, 0.65),
    ],
  },
);

const enLaDePortada = alNorte(193.2, 207);

/** Un piso, zócalo gris, tres locales y una puerta roja entre jambas de piedra. */
const casaDeJambas: Receta = casona(
  4.2,
  { muro: BLANCO, techo: TEJA },
  {
    sur: [
      zocalo(GRIS, 0.85),
      puertas(enLaDePortada([194.8]), 1.2, 0x3b1d1b),
      ventanas(enLaDePortada([196.3]), 1.1, 1.6, 0.75),
      rejas(enLaDePortada([196.3]), 1.1, 1.6, 0.75),
      {
        tipo: 'vano',
        en: enLaDePortada([197.8]),
        ancho: 0.9,
        base: 0,
        alto: 2.5,
        fondo: 0.3,
        marco: { ancho: 0.32, color: GRIS },
        color: 0x9a6236,
      },
      puertas(enLaDePortada([199.8]), 1.2, CAFE),
      puertas(enLaDePortada([202]), 1.05, NEGRA),
      ...ventanasDeReja(enLaDePortada([204.1]), 1.05, undefined, 0.95, 2),
      puertas(enLaDePortada([206]), 1.35, ROJA),
      relieve(enLaDePortada([205.12, 206.84]), 0.32, 0, 2.7, 0.12, PIEDRA_CAFE),
      canal(13.6, 4.2),
    ],
  },
);

const enLaDeRepisa = alNorte(207, 221.3);

/** Un piso más bajo que las vecinas: dos ventanas de reja con repisa corrida, dos locales y un portón. */
const casaDeRepisa: Receta = casona(
  3.7,
  { muro: BLANCO, techo: TEJA },
  {
    sur: [
      zocalo(GRIS, 0.75),
      ...ventanasDeReja(enLaDeRepisa([209, 211.85]), 1.25, undefined, 1.1, 1.65),
      relieve(enLaDeRepisa([210.4]), 5.2, 0.95, 0.12, 0.12, GRIS),
      relieve(enLaDeRepisa([210.4]), 5.6, 2.95, 0.14, 0.06, GRIS),
      puertas(enLaDeRepisa([214.3]), 0.95, NEGRA),
      puertas(enLaDeRepisa([217.6]), 1.6, NEGRA),
      puertas(enLaDeRepisa([220.2]), 1.6, CAFE),
      faroles(enLaDeRepisa([208.1]), 2.2, 0.65),
      canal(14.1, 3.7),
    ],
  },
);

const enLaDeRejasBlancas = alNorte(221.3, 230.1);

const casaDeRejasBlancas: Receta = casona(
  5.9,
  { muro: BLANCO, techo: TEJA },
  {
    sur: [
      ...ventanasDeReja(enLaDeRejasBlancas([221.95, 223.8]), 0.85, undefined, 3.85, 1.2),
      ...ventanasDeReja(enLaDeRejasBlancas([227]), 2.7, undefined, 3.8, 1.3),
      ...rejaBlanca(enLaDeRejasBlancas([223]), 2, 0x7fae9d),
      puertas(enLaDeRejasBlancas([225.2]), 0.95, 0x1f2b3d),
      ...rejaBlanca(enLaDeRejasBlancas([227.7]), 2.2, 0x7fae9d),
      faroles(enLaDeRejasBlancas([229.5]), 2.4, 0.65),
    ],
  },
);

const enLaDeLocales = alNorte(230.1, 256.3);

/** Dos pisos y siete locales seguidos. De los 247 m hacia la carrera 9 no hay foto de frente: ahí sigue el ritmo. */
const casaDeLocales: Receta = casona(
  6.2,
  { muro: BLANCO, techo: TEJA },
  {
    sur: [
      ...ventanasDeReja(
        enLaDeLocales([231.4, 235.6, 242.3, 245.7, 249.6, 253.6]),
        1.6,
        undefined,
        3.9,
        1.3,
      ),
      puertas(enLaDeLocales([231.4]), 1.9, NEGRA),
      puertas(enLaDeLocales([233.5]), 0.95, 0x8a3a26),
      puertas(enLaDeLocales([235.8]), 2.1, NEGRA),
      puertas(enLaDeLocales([238.4]), 1.25, NEGRA),
      {
        tipo: 'vano',
        en: enLaDeLocales([240.3]),
        ancho: 1.1,
        base: 0,
        alto: 2.75,
        fondo: 0.3,
        marco: { ancho: 0.22, color: NEGRA },
        color: 0x2c2b2d,
      },
      puertas(enLaDeLocales([242.3, 244, 245.8, 249.6, 253.6]), 1.35, PERSIANA),
      canal(26, 6.2),
    ],
  },
);

// --- Acera sur, de occidente a oriente ---

const enLaDeZocaloRojo = alSur(180.8, 189.9);

/** Esquina suroriental de la carrera 10. */
const casaDeZocaloRojo: Receta = casona(
  4.4,
  { muro: BLANCO, techo: TEJA },
  {
    norte: [
      zocalo(0x722b2c, 1.15),
      ...ventanasDeReja(enLaDeZocaloRojo([186]), 1.6, undefined, 1.75, 1.9),
    ],
  },
);

const enElRestaurante = alSur(189.9, 204.2);

const casaDelRestaurante: Receta = casona(
  4.4,
  { muro: BLANCO, techo: TEJA },
  {
    norte: [
      puertas(enElRestaurante([191, 193.2]), 1.25, 0x6b3a26),
      puertas(enElRestaurante([196.4, 199.2]), 1.5, NEGRA),
      puertas(enElRestaurante([202.2]), 1.4, CLARA),
      faroles(enElRestaurante([194.6]), 2.5, 0.65),
    ],
  },
);

const enLaDePersianas = alSur(204.2, 215.1);

/** Dos persianas negras sobre un zócalo enchapado en piedra, y dos puertas de madera. */
const casaDePersianas: Receta = casona(
  4.4,
  { muro: BLANCO, techo: TEJA },
  {
    norte: [
      relieve(enLaDePersianas([212.5]), 5, 0, 0.8, 0.04, 0xa3917c),
      puertas(enLaDePersianas([205.5]), 1.5, 0x7a4028),
      puertas(enLaDePersianas([207.4]), 1.4, 0x1f2a36),
      puertas(enLaDePersianas([209.1]), 1.1, PERSIANA),
      ventanas(enLaDePersianas([211.5, 214]), 0.8, 2, 1.8, NEGRA),
    ],
  },
);

const MARCO_ROJO = 0x7c2a2b;
const enLaDePilastras = alSur(215.1, 231.1);

/** Pilastras de piedra gris, un local de marco rojo y una puerta de hierro labrado. */
const casaDePilastras: Receta = casona(
  4.6,
  { muro: BLANCO, techo: TEJA },
  {
    norte: [
      relieve(enLaDePilastras([215.8, 217.6]), 0.55, 0, 3, 0.18, GRIS),
      puertas(enLaDePilastras([216.7]), 1.25, NEGRA),
      relieve(enLaDePilastras([218.7, 220.65, 222.6]), 0.4, 0, 2.7, 0.06, MARCO_ROJO),
      relieve(enLaDePilastras([220.65]), 4.3, 2.7, 0.3, 0.06, MARCO_ROJO),
      puertas(enLaDePilastras([219.6, 221.7]), 1.35, NEGRA),
      puertas(enLaDePilastras([225.2]), 1.7, NEGRA),
      ...ventanasDeReja(enLaDePilastras([228.6]), 1.3, undefined, 0.9, 2),
      faroles(enLaDePilastras([218.2]), 2.9, 0.65),
    ],
  },
);

const enLaDeVitrina = alSur(231.1, 242.1);

const casaDeVitrina: Receta = casona(
  4.6,
  { muro: BLANCO, techo: TEJA },
  {
    norte: [
      puertas(enLaDeVitrina([234.2]), 1.3, NEGRA),
      ventanas(enLaDeVitrina([237.3]), 0.9, 1.9, 2.3, 0x4d5a60),
      ...rejaBlanca(enLaDeVitrina([240.1]), 1.8, 0x59605f),
      faroles(enLaDeVitrina([232.2]), 2.6, 0.65),
    ],
  },
);

// --- Esquina noroccidental de la carrera 10 ---

const enLaEsquina = alNorte(164.9, 176.1);
const enLaEsquinaPorLaCarrera = (puestos: readonly number[]) => desdeLaIzquierda(15.6, puestos);
const TABLA = 0x7d5434;

/** Ventana redonda detrás de una reja cuadrada de volutas. */
const ojos = (en: readonly number[]): readonly Detalle[] => [
  plano(en, 3.75, 0.02, circulo(0.38, 10), NEGRA),
  { ...barandas(en, 0.9, 3.3, 0.9, 0), material: 'rombos', cantidad: 3 },
];

/** Un piso alto y sin tejas a la vista: puertas de tabla y ventanas redondas en los dos frentes. */
const esquinaDeLasVentanasRedondas: Receta = casona(
  4.9,
  { muro: BLANCO, techo: TEJA },
  {
    sur: [
      puertas(enLaEsquina([167]), 1.7, NEGRA),
      puertas(enLaEsquina([170.5]), 1.6, TABLA),
      puertas(enLaEsquina([172.75]), 0.7, NEGRA),
      puertas(enLaEsquina([174.35]), 1.5, TABLA),
      ...ojos(enLaEsquina([166.4, 174.1])),
      faroles(enLaEsquina([173.5]), 2.8, 0.75),
    ],
    oriente: [
      puertas(enLaEsquinaPorLaCarrera([1.9, 5.5]), 1.4, TABLA),
      puertas(enLaEsquinaPorLaCarrera([4]), 1.1, PERSIANA),
      ...ojos(enLaEsquinaPorLaCarrera([3.9, 5.7])),
      ...ventanasDeReja(enLaEsquinaPorLaCarrera([8]), 1.3, undefined, 1.2, 2.2),
    ],
  },
);

export const calle6Carrera9: Readonly<Record<string, Receta>> = {
  'edificio-754717554': esquinaDeLasVentanasRedondas,
  'edificio-754717582': casaDeLaCarrera10,
  'edificio-754717581': casaDeJambas,
  'edificio-754717577': casaDeRepisa,
  'edificio-754717576': casaDeRejasBlancas,
  'edificio-754717573': casaDeLocales,
  'edificio-754717469': casaDeZocaloRojo,
  'edificio-754717468': casaDelRestaurante,
  'edificio-754717505': casaDePersianas,
  'edificio-754717504': casaDePilastras,
  'edificio-754717502': casaDeVitrina,
};
