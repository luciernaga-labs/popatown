import type { Detalle } from '@popatown/core';
import { desagues, faroles, materas } from './adornos.ts';
import {
  alNorte,
  alSur,
  balcones,
  barandas,
  casona,
  franja,
  parejos,
  puertas,
  rejas,
  ventanas,
} from './casona.ts';
import { FLORES, HIERRO, TEJA } from './colores.ts';
import { canal, conMarco, deRejaSalida, LADRILLO, MADERA, relieve, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 6, de la carrera 4 a la 5. Se miró en una serie de Mapillary de augusto_ibarra (02-10-2016), en marcha hacia
// el occidente; la esquina de la carrera 4, además, en la de kaxtillo (21-05-2020). El orden de los vanos es visto;
// los puestos salen de la perspectiva, con ±1,5 m, y las alturas y los vuelos son estimados (±0,5 m). La acera norte
// se ve más de lado: ahí también es estimada la cantidad. Los letreros no van: nadie los ha confirmado.
// Los puestos son metros por la calle desde la carrera 6 hacia el oriente.

const BLANCO = 0xf4f2ec;
const ROJO = 0x7d3b30;
const OSCURA = 0x2a2320;
const PERSIANA = 0x6d6a66;
const UN_PISO = 4.6;

// --- Acera norte. Quien la mira tiene la carrera 4 a la derecha ---

const enLaDeLosArquitos = alNorte(182.3, 203.5);
const casaDeLosArquitos: Receta = casona(
  UN_PISO,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    sur: [
      zocalo(ROJO, 0.95),
      puertas(enLaDeLosArquitos([201.6, 199.4, 197.2]), 0.9, OSCURA),
      conMarco(enLaDeLosArquitos([193.4, 190.4, 187.4, 184.4]), {
        ancho: 1.3,
        base: 0,
        alto: 2.8,
        marco: 0.2,
        piedra: 0xe4dfd2,
        hoja: OSCURA,
        forma: 'arco',
      }),
      faroles(enLaDeLosArquitos([195.4, 185.9]), 2.6, 0.75),
      canal(21.2, UN_PISO, 0xdedbd2),
      desagues(enLaDeLosArquitos([200.5, 191.9]), UN_PISO),
    ],
  },
);

const PISO = 4.1;
/** Los balcones de materas rojas. El mapa parte la casa en dos lotes. */
const deMateras = (
  largo: number,
  ejes: readonly number[],
  abiertas: readonly number[],
  conReja: readonly number[],
): Receta =>
  casona(
    7.8,
    { muro: BLANCO, techo: TEJA, hierro: HIERRO },
    {
      sur: [
        franja(PISO - 0.37, 0.2, 0.08),
        ...balcones(ejes, { piso: PISO, ancho: 1.6, barrotes: 8 }),
        materas(ejes, PISO + 1, FLORES),
        puertas(abiertas, 1.2, MADERA),
        ...deRejaSalida(conReja),
        canal(largo, 7.8),
      ],
    },
  );
const enLaDeMateras = alNorte(166.7, 182.3);
const enLaQueSigue = alNorte(158.4, 166.7);

const LARGO_DE_LA_BLANCA = 52.9;
const EJES_DE_LA_BLANCA = parejos(LARGO_DE_LA_BLANCA, 13);
const cada = (cuantos: number, primero: number) =>
  EJES_DE_LA_BLANCA.filter((_, i) => i % cuantos === primero);
const PISO_DE_LA_BLANCA = 3.55;
/**
 * La casa larga de la esquina de la carrera 5, cuya receta está en `carrera-5.ts`. Se ven ocho puertas-balcón de
 * repisa de yeso, parejas; las otras cinco siguen su ritmo.
 */
export const casaBlancaEnLaCalle6: readonly Detalle[] = [
  franja(PISO_DE_LA_BLANCA - 0.3, 0.2, 0.1),
  ventanas(EJES_DE_LA_BLANCA, PISO_DE_LA_BLANCA, 2.3, 0.95),
  { ...barandas(EJES_DE_LA_BLANCA, 1.25, PISO_DE_LA_BLANCA, 0.9, 0.28), cantidad: 4 },
  relieve(EJES_DE_LA_BLANCA, 1, PISO_DE_LA_BLANCA - 0.38, 0.28, 0.2),
  puertas(cada(3, 0), 1.15, OSCURA),
  ventanas(cada(3, 1), 0, 2.6, 1.3, 0xbdbab1),
  ventanas(cada(3, 2), 0, 2.6, 1.2, PERSIANA),
  faroles(
    [2, 6, 10].map((i) => (EJES_DE_LA_BLANCA[i] ?? 0) + 2.03),
    2.35,
    0.65,
  ),
  canal(LARGO_DE_LA_BLANCA, 7),
];

// --- Acera sur. Quien la mira tiene la carrera 4 a la izquierda ---

const enLaDelVano = alSur(185.1, 201.9);
/** El muro liso de la esquina, con un solo vano ancho. */
const esquinaDelVanoAncho: Receta = casona(
  UN_PISO,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      // El zócalo vinotinto solo va en la punta.
      relieve(enLaDelVano([199.4]), 4.9, 0, 1.1, 0.05, ROJO),
      puertas(enLaDelVano([198.6]), 1.1, OSCURA),
      ventanas(enLaDelVano([188.4]), 0, 2.9, 2.6, 0x3a3a3a),
      relieve(enLaDelVano([188.4]), 3.6, 3.05, 0.75, 0.12),
      faroles(enLaDelVano([195.8]), 2.6, 0.75),
      canal(16.8, UN_PISO, 0x3f5648),
      desagues(enLaDelVano([192.4]), UN_PISO),
    ],
  },
);

const enLaDeLadrillo = alSur(173.4, 185.1);
const [PORTADA = 0] = enLaDeLadrillo([179.7]);
const PIEDRA_OSCURA = 0x6b655c;
/** Zócalo de ladrillo con tapa de piedra y portada de jambas de ladrillo con copete en curva. */
const casaDelZocaloDeLadrillo: Receta = casona(
  4.8,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      zocalo(LADRILLO, 0.95),
      relieve([0], 11.6, 0.95, 0.16, 0.09, PIEDRA_OSCURA),
      ...deRejaSalida(enLaDeLadrillo([183.6])),
      puertas(enLaDeLadrillo([181.7, 176.8, 174.5]), 0.95, MADERA),
      puertas([PORTADA], 1.2, OSCURA),
      relieve([PORTADA - 0.78, PORTADA + 0.78], 0.36, 0, 2.7, 0.14, LADRILLO),
      relieve([PORTADA - 0.78, PORTADA + 0.78], 0.42, 1.45, 0.35, 0.17, PIEDRA_OSCURA),
      {
        tipo: 'silueta',
        en: [PORTADA],
        base: 2.7,
        puntos: [
          [-1.05, 0],
          [-1.05, 0.3],
          [-0.7, 0.42],
          [-0.45, 0.72],
          [0.45, 0.72],
          [0.7, 0.42],
          [1.05, 0.3],
          [1.05, 0],
        ],
        vuelo: 0.18,
        fondo: 0,
        color: PIEDRA_OSCURA,
      },
      faroles(enLaDeLadrillo([175.7, 184.6]), 2.6, 0.75),
      canal(11.7, 4.8),
      desagues(enLaDeLadrillo([178.2]), 4.8),
    ],
  },
);

const enLaDeCortinas = alSur(148.7, 169.8);
/** Puertas de persiana entre pilastras blancas. */
const casaDePersianas: Receta = casona(
  4.4,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      ventanas(enLaDeCortinas([167.4, 164.4, 158, 154.8]), 0, 2.75, 1.8, PERSIANA),
      puertas(enLaDeCortinas([161.4, 151.6]), 1.05, OSCURA),
      relieve(
        enLaDeCortinas([169.1, 165.9, 162.8, 159.8, 156.4, 153.1, 150]),
        0.4,
        0,
        3.1,
        0.08,
        0xe6e2d7,
      ),
      canal(21.1, 4.4, 0xdedbd2),
      desagues(enLaDeCortinas([159.8]), 4.4),
    ],
  },
);

const enLaDeDosPisos = alSur(143, 148.7);
const BALCONES = enLaDeDosPisos([147.3, 144.5]);
const casaAngostaDeDosPisos: Receta = casona(
  7.3,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      ...balcones(BALCONES, { piso: PISO, ancho: 1.5, barrotes: 7 }),
      ventanas(BALCONES, 0, 2.75, 1.6, PERSIANA),
      // La reja calada que va encima de las persianas.
      relieve(BALCONES, 1.6, 2.85, 0.45, 0.05, HIERRO),
      faroles(enLaDeDosPisos([145.9]), 2.6, 0.75),
      canal(5.7, 7.3),
    ],
  },
);

const HOJA_DE_ARCO = 0x4b4845;
/** El portal corrido de arcos rebajados que baja hasta la carrera 5. El mapa lo parte en tres. */
const deArcos = (
  largo: number,
  anchos: readonly number[],
  angostos: readonly number[],
  luces: readonly number[],
  otros: readonly Detalle[] = [],
): Receta =>
  casona(
    UN_PISO,
    { muro: BLANCO, techo: TEJA, hierro: HIERRO },
    {
      norte: [
        {
          tipo: 'vano',
          en: anchos,
          ancho: 2.2,
          base: 0,
          alto: 3,
          forma: 'rebajado',
          fondo: 0.45,
          color: HOJA_DE_ARCO,
        },
        {
          tipo: 'vano',
          en: angostos,
          ancho: 1.3,
          base: 0,
          alto: 2.95,
          forma: 'rebajado',
          fondo: 0.45,
          color: HOJA_DE_ARCO,
        },
        ...otros,
        faroles(luces, 2.65, 0.75),
        canal(largo, UN_PISO, 0x4a4744),
      ],
    },
  );
const enElPrimero = alSur(129.4, 143);
const enElSegundo = alSur(116.7, 129.4);
const enElTercero = alSur(106.3, 116.7);
const VITRINA = enElTercero([107.9]);

export const calle6Carrera4: Readonly<Record<string, Receta>> = {
  'conjunto-10303007': casaDeLosArquitos,
  'conjunto-10303006': deMateras(
    15.6,
    enLaDeMateras([180.2, 176.3, 172.4, 168.6]),
    enLaDeMateras([176.3, 168.6]),
    enLaDeMateras([180.2, 172.4]),
  ),
  'edificio-746033675': deMateras(
    8.3,
    enLaQueSigue([164.4, 160.5]),
    enLaQueSigue([160.5]),
    enLaQueSigue([164.4]),
  ),
  'edificio-746033626': esquinaDelVanoAncho,
  'edificio-746033625': casaDelZocaloDeLadrillo,
  'conjunto-10302999': casaDePersianas,
  'edificio-746033623': casaAngostaDeDosPisos,
  'edificio-746033620': deArcos(
    13.6,
    enElPrimero([137.2, 133.6]),
    enElPrimero([140.4, 130.9]),
    enElPrimero([141.8, 132.1]),
  ),
  'edificio-746033619': deArcos(
    12.7,
    enElSegundo([127.2, 120.4]),
    enElSegundo([124.4, 122.4, 117.9]),
    enElSegundo([125.6]),
  ),
  'edificio-746033618': deArcos(
    10.4,
    enElTercero([114.4]),
    enElTercero([111.9]),
    enElTercero([110]),
    [
      // La vitrina de arco de la esquina.
      conMarco(VITRINA, {
        ancho: 1.5,
        base: 0.35,
        alto: 2.7,
        marco: 0.12,
        piedra: 0xe4dfd2,
        hoja: 0x3b4448,
        forma: 'arco',
      }),
      rejas(VITRINA, 0.35, 1.9, 1.5),
    ],
  ),
};
