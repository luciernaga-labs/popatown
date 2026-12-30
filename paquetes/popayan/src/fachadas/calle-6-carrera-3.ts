import type { Detalle } from '@popatown/core';
import { desagues, faroles } from './adornos.ts';
import { alNorte, alSur, barandas, casona, peldanos, puertas, rejas, ventanas } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { canal, conMarco, deBarriga, deRejaSalida, MADERA, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 6, de la carrera 3 a la 4, con las cuatro esquinas de la carrera 3. Se miró en una serie de Mapillary de
// kaxtillo (21-05-2020), en carro hacia el occidente. El orden de puertas, ventanas y faroles es visto; los puestos
// salen de la perspectiva, con ±1,5 m, y las alturas y los vuelos son estimados (±0,5 m). Los letreros de esas fotos
// no van: nadie ha confirmado que esos locales sigan.
// Los puestos son metros por la calle desde la carrera 6 hacia el oriente. Por la carrera 3 se cuentan desde el eje
// de la calle 6 hacia el sur, y hacia el norte van con signo menos.

const BLANCO = 0xf4f2ec;
const CREMA = 0xf0e7d0;
const OCRE = 0xb79a5f;
const ROJO = 0x7d3b30;
const TERRACOTA = 0x9a5b45;
const OSCURA = 0x2a2320;
const UN_PISO = 4.5;

// --- Acera norte. Quien la mira tiene la carrera 3 a la derecha ---

const enLaDeLaTerracota = alNorte(295.6, 306.1);
const porLaCarrera3 = alSur(-16.9, -1.2);
const REJAS_POR_LA_3 = porLaCarrera3([-4.2, -7.6]);
/** La esquina: portada de pilastras ocre casi en la punta y zócalo de baldosa. */
const esquinaDeLaTerracota: Receta = casona(
  UN_PISO,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    sur: [
      zocalo(TERRACOTA, 1.2),
      conMarco(enLaDeLaTerracota([303.6]), {
        ancho: 1.5,
        base: 0,
        alto: 2.8,
        marco: 0.3,
        piedra: OCRE,
        hoja: MADERA,
        forma: 'rebajado',
      }),
      // Las pilastras y el dintel.
      relieve(enLaDeLaTerracota([302.4, 304.8]), 0.34, 0, 3.05, 0.14, OCRE),
      relieve(enLaDeLaTerracota([303.6]), 2.9, 3.05, 0.28, 0.2, OCRE),
      conMarco(enLaDeLaTerracota([298.9]), {
        ancho: 1.3,
        base: 1.3,
        alto: 1.8,
        marco: 0.18,
        piedra: OCRE,
      }),
      rejas(enLaDeLaTerracota([298.9]), 1.3, 1.8, 1.3),
      canal(10.5, UN_PISO),
      desagues(enLaDeLaTerracota([297.2]), UN_PISO),
    ],
    oriente: [
      zocalo(TERRACOTA, 1.2),
      conMarco(REJAS_POR_LA_3, { ancho: 1.2, base: 1.3, alto: 1.8, marco: 0.16, piedra: CREMA }),
      rejas(REJAS_POR_LA_3, 1.3, 1.8, 1.2),
      puertas(porLaCarrera3([-11.2, -14.6]), 1.1, MADERA),
      faroles(porLaCarrera3([-9.4]), 2.5, 0.7),
      canal(15.7, UN_PISO),
    ],
  },
);

const enLaLarga = alNorte(269.8, 295.6);
/** Casa larga y baja, con ventanas de barriga sin zócalo. */
const casaCremaLarga: Receta = casona(
  4.1,
  { muro: CREMA, techo: TEJA, hierro: HIERRO, carpinteria: OSCURA },
  {
    sur: [
      ...deBarriga(enLaLarga([293.4, 290.7, 285.6, 280.6, 278.3, 276, 271.2]), {
        ancho: 1.05,
        alto: 1.95,
        madera: 0x35251d,
      }),
      puertas(enLaLarga([288.1, 282.8, 273.7]), 1.15, MADERA),
      faroles(enLaLarga([284.2, 272.5]), 2.35, 0.7),
      canal(25.8, 4.1),
      desagues(enLaLarga([289.4, 274.8]), 4.1),
    ],
  },
);

const enLaOcre = alNorte(249.3, 269.8);
/** Más alta que las vecinas: portada de marco labrado y dos puertas con peldaño rojo. */
const casaOcre: Receta = casona(
  5,
  { muro: 0xd9b878, techo: TEJA, hierro: HIERRO, carpinteria: OSCURA },
  {
    sur: [
      conMarco(enLaOcre([266.6]), {
        ancho: 1.6,
        base: 0,
        alto: 2.9,
        marco: 0.32,
        piedra: CREMA,
        hoja: OSCURA,
      }),
      relieve(enLaOcre([266.6]), 2.7, 3.24, 0.2, 0.18, CREMA),
      relieve(enLaOcre([266.6]), 1.3, 3.44, 0.26, 0.1, CREMA),
      conMarco(enLaOcre([262]), { ancho: 1.3, base: 1, alto: 2, marco: 0.22, piedra: CREMA }),
      rejas(enLaOcre([262]), 1, 2, 1.3),
      relieve(enLaOcre([262]), 1.1, 3.24, 0.3, 0.1, CREMA),
      puertas(enLaOcre([256.4, 252]), 1.15, MADERA),
      ...[peldanos(enLaOcre([256.4]))].map((grada) => ({ ...grada, color: ROJO })),
      // El zócalo rojo solo va junto a la última puerta.
      relieve(enLaOcre([250.4]), 1.9, 0, 0.9, 0.05, ROJO),
      relieve(enLaOcre([253.6]), 1.7, 0, 0.9, 0.05, ROJO),
      faroles(enLaOcre([259.3]), 2.6, 0.75),
      canal(20.5, 5),
      desagues(enLaOcre([264.4, 254.4]), 5),
    ],
  },
);

const enLaDelPorton = alNorte(237.3, 249.3);
const casaDelPorton: Receta = casona(
  4.6,
  { muro: BLANCO, techo: 0x855a45, hierro: HIERRO },
  {
    sur: [
      puertas(enLaDelPorton([246.6]), 2.4, 0x5b3a26),
      // La franja calada del portón.
      rejas(enLaDelPorton([246.6]), 2.05, 0.65, 2.4),
      puertas(enLaDelPorton([243.2, 239.8]), 1.1, OSCURA),
      rejas(enLaDelPorton([243.2, 239.8]), 0, 2.7, 1.1),
      faroles(enLaDelPorton([241.6]), 2.5, 0.7),
      canal(12, 4.6),
    ],
  },
);

const enLaDeTresPuertas = alNorte(224, 237.3);
const casaDeTresPuertas: Receta = casona(
  4.3,
  { muro: 0xf1eee5, techo: TEJA, hierro: HIERRO },
  {
    sur: [
      ...deBarriga(enLaDeTresPuertas([235]), { ancho: 1.3, alto: 2, madera: 0x4a3a2c }),
      relieve(enLaDeTresPuertas([235]), 1.1, 3.4, 0.26, 0.1),
      puertas(enLaDeTresPuertas([232.2, 230.1, 228]), 0.9, OSCURA),
      ventanas(enLaDeTresPuertas([225.6]), 0, 2.6, 1.7, 0x8b8a86),
      faroles(enLaDeTresPuertas([226.9, 236.6]), 2.4, 0.7),
      canal(13.3, 4.3),
      desagues(enLaDeTresPuertas([233.6]), 4.3),
    ],
  },
);

const enLaDePersianas = alNorte(210.1, 224);
/** Esquina de la carrera 4. Por la carrera no se ve de frente: ese lado queda estimado. */
const casaDePersianas: Receta = casona(
  4.6,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    sur: [
      ventanas(enLaDePersianas([221.9]), 0, 2.7, 2.1, 0x33312f),
      ventanas(enLaDePersianas([216.8, 213.6]), 0, 2.7, 1.9, 0xa9a69e),
      puertas(enLaDePersianas([211.2]), 1, OSCURA),
      rejas(enLaDePersianas([211.2]), 0, 2.7, 1),
      faroles(enLaDePersianas([219.1, 215.2]), 2.55, 0.75),
      canal(13.9, 4.6, 0xdedbd2),
    ],
  },
);

// --- Acera sur. Quien la mira tiene la carrera 3 a la izquierda ---

const enLaDelJardin = alSur(278.9, 304.9);
const alSurPorLa3 = alSur(6.3, 36.7);
const REJAS_DEL_JARDIN = enLaDelJardin([302.6, 299.4, 293]);
const REJAS_DE_LA_3 = alSurPorLa3([9, 13, 22.5, 33.6]);
/** Esquina de la carrera 3, con un frente en cada calle. El zócalo rojo solo va por la carrera. */
const casaDelJardin: Receta = casona(
  UN_PISO,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      ventanas(REJAS_DEL_JARDIN, 1, 2.05, 1.15),
      rejas(REJAS_DEL_JARDIN, 1, 2.05, 1.15),
      puertas(enLaDelJardin([296.2, 289.6]), 1.2, MADERA),
      rejas(enLaDelJardin([296.2, 289.6]), 0, 2.7, 1.2),
      puertas(enLaDelJardin([285.8, 283.9]), 0.85, OSCURA),
      ventanas(enLaDelJardin([281]), 1.3, 1.2, 1.2),
      faroles(enLaDelJardin([291.3, 282.4]), 2.5, 0.7),
      canal(26, UN_PISO),
      desagues(enLaDelJardin([298, 287.6]), UN_PISO),
    ],
    oriente: [
      zocalo(ROJO, 1),
      ventanas(REJAS_DE_LA_3, 1.05, 2, 1.1),
      rejas(REJAS_DE_LA_3, 1.05, 2, 1.1),
      conMarco(alSurPorLa3([17.6]), {
        ancho: 1.3,
        base: 0,
        alto: 2.8,
        marco: 0.18,
        piedra: CREMA,
        hoja: MADERA,
        forma: 'arco',
      }),
      puertas(alSurPorLa3([27.8]), 2.3, MADERA),
      faroles(alSurPorLa3([15.4, 30.4]), 2.5, 0.7),
      canal(30.4, UN_PISO),
      desagues(alSurPorLa3([11, 25]), UN_PISO),
    ],
  },
);

const enLaDelZocaloRojo = alSur(223.9, 278.9);
/** Se ven cuatro o cinco ventanas de copete seguidas; hacia la carrera 4 los puestos son estimados. */
const casaDelZocaloRojo: Receta = casona(
  4.4,
  { muro: CREMA, techo: 0x855a45, hierro: HIERRO },
  {
    norte: [
      zocalo(ROJO, 0.9),
      ...deBarriga(enLaDelZocaloRojo([276, 270, 262.4, 259]), {
        ancho: 1.15,
        base: 1,
        alto: 2,
        madera: 0x3a2a20,
      }),
      ...deRejaSalida(enLaDelZocaloRojo([249, 245.4, 241.8, 238.2, 234.6])),
      relieve(enLaDelZocaloRojo([249, 245.4, 241.8, 238.2, 234.6]), 0.9, 3.24, 0.24, 0.12),
      puertas(enLaDelZocaloRojo([273, 266.2, 255.4, 252.4, 231, 227]), 1.15, MADERA),
      faroles(enLaDelZocaloRojo([267.9, 253.9, 229]), 2.5, 0.7),
      canal(55, 4.4),
      desagues(enLaDelZocaloRojo([264.4, 247.2, 232.8]), 4.4),
    ],
  },
);

const enLaAngosta = alSur(215.7, 223.9);
const casaAngosta: Receta = casona(
  UN_PISO,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      ventanas(enLaAngosta([221.8]), 0, 2.65, 1.9, 0xa9a69e),
      puertas(enLaAngosta([218.3]), 1, MADERA),
      faroles(enLaAngosta([219.9]), 2.5, 0.7),
      canal(8.2, UN_PISO),
    ],
  },
);

const enLaDeLaEsquina = alSur(208.3, 215.7);
const esquinaDeLaCarrera4: Receta = casona(
  UN_PISO,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      ventanas(enLaDeLaEsquina([213.8, 210.4]), 0, 2.65, 1.9, 0xa9a69e),
      faroles(enLaDeLaEsquina([212.1]), 2.5, 0.7),
      canal(7.4, UN_PISO),
    ],
  },
);

// --- Al otro lado de la carrera 3 ---

const enLaDeDosPisos = alSur(311.1, 334.4);
const PORTON = enLaDeDosPisos([320.6]);
/** Crema arriba y blanco abajo. Del portón al oriente no se ve: lo de allá es estimado. */
const casaDeDosPisos: Receta = casona(
  7,
  { muro: CREMA, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      { tipo: 'relieve', base: 0, alto: 3.3, vuelo: 0.05, color: BLANCO },
      ventanas(enLaDeDosPisos([314.6]), 0.9, 2.1, 1.7),
      ventanas(PORTON, 0, 2.9, 3, 0x2f3133),
      puertas(enLaDeDosPisos([325.2, 330.6]), 1.1, MADERA),
      ...[314.6, 320.6, 326, 331].map((s) => ventanas(enLaDeDosPisos([s]), 4.3, 1.6, 1.7)),
      faroles(enLaDeDosPisos([317.4]), 2.5, 0.7),
      canal(23.3, 7),
    ],
    occidente: [
      { tipo: 'relieve', base: 0, alto: 3.3, vuelo: 0.05, color: BLANCO },
      // La ventana alta de cuadrícula.
      ventanas([0.4], 3.7, 2.4, 1.9),
      { ...barandas([0.4], 1.9, 3.7, 2.4, 0), cantidad: 4 },
      relieve([0.4], 1.9, 4.86, 0.08, 0.04, HIERRO),
    ],
  },
);

const LADRILLO_DEL_MARCO = 0x8f5a44;
/** Jambas de ladrillo en escalera, más anchas abajo. */
const escalonado = (en: readonly number[], base: number, alto: number): readonly Detalle[] =>
  [0.42, 0.3, 0.18].map((ancho, i) =>
    relieve(
      en.flatMap((puesto) => [puesto - 0.55 - ancho / 2, puesto + 0.55 + ancho / 2]),
      ancho,
      base + (alto / 3) * i,
      alto / 3,
      0.06,
      LADRILLO_DEL_MARCO,
    ),
  );

const enLaOjival = alNorte(313.4, 336);
const ojivalPorLa3 = alNorte(-23.5, -8.6);
const OJIVAS = ojivalPorLa3([-10.8, -14, -20.6]);
const PUERTA_OJIVAL = ojivalPorLa3([-17.4]);
/** Un vano de punta: el rectángulo y encima la ojiva de madera. */
const ojiva = (en: readonly number[], base: number, alto: number): readonly Detalle[] => [
  ventanas(en, base, alto, 1.1, OSCURA),
  {
    tipo: 'silueta',
    en,
    base: base + alto,
    puntos: [
      [-0.55, 0],
      [-0.4, 0.32],
      [0, 0.65],
      [0.4, 0.32],
      [0.55, 0],
    ],
    vuelo: 0.03,
    soloCara: true,
    color: OSCURA,
  },
];
/** La casa blanca de ventanas en punta. El mapa no la trae: el largo y el fondo son estimados. */
const casaOjival: Receta = casona(
  4.4,
  { muro: BLANCO, techo: 0x7a5440, hierro: HIERRO },
  {
    sur: [
      ventanas(enLaOjival([317.6]), 1, 1.9, 1.1, OSCURA),
      ...escalonado(enLaOjival([317.6]), 1, 1.9),
      canal(22.6, 4.4),
    ],
    occidente: [
      zocalo(ROJO, 1),
      ...ojiva(OJIVAS, 1.05, 1.6),
      rejas(OJIVAS, 1.05, 1.6, 1.1),
      ...ojiva(PUERTA_OJIVAL, 0, 2.55),
      faroles(ojivalPorLa3([-12.4]), 2.5, 0.7),
      canal(14.9, 4.4),
    ],
  },
);

export const calle6Carrera3: Readonly<Record<string, Receta>> = {
  'edificio-746033707': esquinaDeLaTerracota,
  'edificio-746033706': casaCremaLarga,
  'edificio-746033704': casaOcre,
  'edificio-746033701': casaDelPorton,
  'conjunto-10303011': casaDeTresPuertas,
  'edificio-746033699': casaDePersianas,
  'edificio-746033650': casaDelJardin,
  'conjunto-10303001': casaDelZocaloRojo,
  'edificio-746033656': casaAngosta,
  'edificio-746033657': esquinaDeLaCarrera4,
  'edificio-1594305956': casaDeDosPisos,
  'calle-6-esquina-carrera-3': casaOjival,
};
