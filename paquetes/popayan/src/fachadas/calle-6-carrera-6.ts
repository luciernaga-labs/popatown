import type { Detalle } from '@popatown/core';
import { faroles } from './adornos.ts';
import { balconEsquinero } from './balcon-esquinero.ts';
import { costadoDeLaBotica, costadoDeLaNororiental } from './carrera-6-sur.ts';
import {
  alNorte,
  alSur,
  balcones,
  barandas,
  casona,
  franja,
  puertas,
  rejas,
  ventanas,
  ventanasDeReja,
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { asomar, canal, conMarco, MADERA, relieve, sobreLaCalle } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 6, de la carrera 7 a la 6, con la esquina nororiental de la carrera 6. Los puestos salen de dieciocho
// fotos seguidas de augusto_ibarra (2-10-2016), ajustadas entre sí y con los linderos de OpenStreetMap: ±1 m.
// Las alturas salen de las mismas fotos, ±0,5 m; los vuelos y los fondos son estimados. Los letreros de esas
// fotos no van: nadie ha confirmado que esos locales sigan. Los frentes de estas casas sobre las carreras 6 y 7
// no tienen receta, menos los tres que dan a la carrera 6: los demás los llenan las estimadas.

/** Metros desde la carrera 9 hacia el oriente, y metros hacia el sur desde el eje de la calle. */
const punto = sobreLaCalle([-76.60898042, 2.44130406], [-76.60634597, 2.4404327]);

const BLANCO = 0xf4f2ec;
const PERSIANA = 0x8d9092;
const OCRE = 0xc9a45c;
const PIEDRA_OSCURA = 0x5f5a55;

// --- Esquina nororiental de la carrera 6 ---

const enLaNororiental = alNorte(315.5, 336.8);
const BALCONES_DE_LA_NORORIENTAL = enLaNororiental([318.1, 324.2, 328.7]);

/** Los últimos cinco metros hacia el oriente no salen en las fotos y quedan lisos. */
const nororiental: Receta = casona(
  7.8,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    sur: [
      franja(3.7, 0.22, 0.12),
      ...balcones(BALCONES_DE_LA_NORORIENTAL, { piso: 4, ancho: 1.8, ovalos: true }),
      puertas(enLaNororiental([318.9, 324.3, 328.7]), 1.3),
      faroles(enLaNororiental([320.6]), 2.6, 0.7),
      canal(21.2, 7.8),
    ],
    occidente: costadoDeLaNororiental,
  },
);

// --- Esquina noroccidental de la carrera 6 ---

const LINDERO_DE_LA_ESQUINA = 278.9;
const enLaEsquina = alNorte(LINDERO_DE_LA_ESQUINA, 304.6);
const SEGUNDO = 3.5;
const TERCERO = 6.1;
const ALERO_DE_TRES = 8.4;

/**
 * Tres pisos, con un balcón que dobla la esquina y otro corrido. En las fotos, el pedazo del occidente está
 * más bajo y metido unos dos metros; aquí solo baja, porque el muro sigue el mapa.
 */
const noroccidental: Receta = {
  altura: ALERO_DE_TRES,
  fachada: {
    ...casona(
      ALERO_DE_TRES,
      { muro: BLANCO, techo: TEJA, hierro: HIERRO },
      {
        sur: [
          franja(SEGUNDO - 0.25, 0.22, 0.12),
          ventanas(
            enLaEsquina([280.4, 282.8, 285.4, 287.8, 294.7, 296.7, 299.1, 302.4]),
            SEGUNDO,
            2.1,
            0.95,
          ),
          { ...barandas(enLaEsquina([284.1]), 9, SEGUNDO, 1, 0.55), mensula: true, cantidad: 44 },
          balconEsquinero({
            en: enLaEsquina([304.6])[0] ?? 0,
            piso: SEGUNDO,
            frente: 11.2,
            lado: 3,
            vuelo: 0.55,
            losa: BLANCO,
            baranda: { color: HIERRO, grosor: 0.03, cada: 0.22 },
          }),
          ventanas(enLaEsquina([281.7, 283.9, 293.1, 295.1, 297.4, 300]), 6.7, 1.2, 0.8),
          ventanas(enLaEsquina([287.9]), TERCERO, 1.9, 0.9),
          { ...barandas(enLaEsquina([287.8]), 1.8, TERCERO, 0.95, 0.5), cantidad: 8 },
          puertas(enLaEsquina([282.4, 285.1, 291, 293.8, 296.6, 299.5]), 1.1),
          faroles(enLaEsquina([287.7, 301.3]), 2.4, 0.7),
          canal(25.6, ALERO_DE_TRES),
        ],
        oriente: [
          // Se cuenta desde la esquina, que queda a la izquierda.
          ventanas([-2.9], 0, 2.7, 2.6),
          ventanas([-3.4], TERCERO, 1.9, 0.9),
          { ...barandas([-3.4], 1.5, TERCERO, 0.95, 0.5), cantidad: 7 },
        ],
      },
    ).fachada,
    cuerpos: [
      {
        contorno: asomar([
          punto(262.245, -3.743),
          punto(LINDERO_DE_LA_ESQUINA, -3.574),
          punto(LINDERO_DE_LA_ESQUINA, -14.07),
          punto(262.351, -14.25),
        ]),
        altura: 6.4,
        techo: 'teja',
        colores: { muro: BLANCO, techo: TEJA, hierro: HIERRO },
        frentes: [],
      },
    ],
  },
};

// --- Resto de la acera norte ---

const enLaLarga = alNorte(211.3, 262.2);
const LINDERO_DE_LA_LARGA = 242.1;
const ALERO_DE_LA_LARGA = 7.3;
const BALCONES_DEL_OCCIDENTE = enLaLarga([213.2, 219.6, 225.7, 231.8, 236.4]);
const BALCONES_DEL_ORIENTE = enLaLarga([248.1, 251.4, 254.4, 257, 260]);
const enElMedioDe = (desde: number, hasta: number) => enLaLarga([(desde + hasta) / 2]);

/** Son dos casas en un solo contorno: el piso del balcón y la moldura cambian de una a la otra. */
const casaLarga: Receta = casona(
  ALERO_DE_LA_LARGA,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    sur: [
      relieve(enElMedioDe(211.4, LINDERO_DE_LA_LARGA), 30.7, 3.75, 0.2, 0.12, 0xf8f7f3),
      relieve(enElMedioDe(LINDERO_DE_LA_LARGA, 262.1), 20, 3.35, 0.22, 0.12, 0xf8f7f3),
      ...balcones(BALCONES_DEL_OCCIDENTE, { piso: 4, ancho: 1.5, mensula: false, barrotes: 7 }),
      ...balcones(BALCONES_DEL_ORIENTE, { piso: 3.6, ancho: 1.8, barrotes: 8 }),
      ventanas(enLaLarga([243.7, 245.9]), 5, 1.1, 0.7),
      ventanas(enLaLarga([245.9]), 0, 2.6, 1.1),
      puertas(enLaLarga([248.3, 222.6, 226, 228.9, 231, 236.2]), 1.15),
      puertas(enLaLarga([251.8, 254.8, 259.2]), 1.5, PERSIANA),
      puertas(enLaLarga([213.8]), 1.4),
      rejas(enLaLarga([213.8]), 0, 2.7, 1.4),
      ...ventanasDeReja(enLaLarga([217.3, 219.5]), 1.3, undefined, 0.8, 2.3),
      faroles(enLaLarga([214.9, 224.4, 237.6, 260.8]), 2.4, 0.7),
      canal(50.8, ALERO_DE_LA_LARGA),
    ],
  },
);

// --- Esquina suroccidental de la carrera 6 ---

const enLaBotica = alSur(291.1, 303.2);

const suroccidental: Receta = {
  altura: 7.5,
  fachada: {
    techo: 'teja',
    colores: { muro: BLANCO, techo: TEJA, hierro: HIERRO, carpinteria: 0x2a211d, piedra: 0xf8f7f3 },
    frentes: [
      {
        mira: 'norte',
        // Los dos muros más largos que miran al norte dan al patio.
        muro: 2,
        pisos: [],
        detalles: [
          franja(3.65, 0.2, 0.1),
          ...balcones(enLaBotica([298.7, 292.9]), { piso: 4, ancho: 1.8, barrotes: 10 }),
          puertas(enLaBotica([299.3]), 1.6, 0xe4e2dc),
          puertas(enLaBotica([293.7]), 2.2, PERSIANA),
          faroles(enLaBotica([295.9]), 2.6, 0.7),
          canal(12, 7.5),
        ],
      },
      { mira: 'oriente', pisos: [], detalles: costadoDeLaBotica },
    ],
  },
};

// --- Resto de la acera sur ---

// Las fotos dan el lindero de estas dos casas 1,7 m más al occidente que el mapa: los puestos se repartieron.
const enLaBaja = alSur(269, 291.1);
const LADRILLO_BLANCO = 0xe6e3da;

const casaBaja: Receta = casona(
  4.4,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    norte: [
      ventanas(enLaBaja([288.7]), 0, 2.9, 2.2, PERSIANA),
      ventanas(enLaBaja([286.1]), 0, 2.9, 1.8, PERSIANA),
      puertas(enLaBaja([283.9]), 0.95, 0x3f5470),
      puertas(enLaBaja([281.3]), 1),
      puertas(enLaBaja([279.2, 274]), 1.1, PERSIANA),
      relieve(enLaBaja([276.2]), 2.7, 0, 0.9, 0.06, LADRILLO_BLANCO),
      conMarco(enLaBaja([276.2]), {
        ancho: 2.1,
        base: 0.9,
        alto: 2.3,
        marco: 0.25,
        piedra: MADERA,
      }),
      rejas(enLaBaja([276.2]), 0.9, 2.3, 2.1),
      conMarco(enLaBaja([270.8]), {
        ancho: 1.4,
        base: 0,
        alto: 2.65,
        marco: 0.3,
        piedra: PIEDRA_OSCURA,
        hoja: MADERA,
        forma: 'arco',
      }),
      faroles(enLaBaja([277.8]), 2.3, 0.7),
      canal(22, 4.4),
    ],
  },
);

const LINDERO_DEL_VOLADO = 261.2;
const PISO_DEL_VOLADO = 4.3;
const enElVolado = alSur(234.1, LINDERO_DEL_VOLADO);
const enLaAngosta = alSur(LINDERO_DEL_VOLADO, 269);
const VIDRIO = 0x4d5a60;

/** Edificio moderno con el primer piso hundido en un portal. Al oriente lleva una casa de dos pisos, de teja. */
const elVolado: Receta = {
  altura: 7.9,
  fachada: {
    techo: 'plano',
    antepecho: 0.4,
    colores: {
      muro: BLANCO,
      techo: 0x9c978d,
      hierro: HIERRO,
      carpinteria: 0x33302d,
      piedra: 0xf8f7f3,
    },
    frentes: [
      {
        mira: 'norte',
        pisos: [],
        detalles: [
          // La puerta ocre de una sola hoja, con su celosía encima.
          relieve(enElVolado([259.9]), 2.5, 0, 4, 0.06, OCRE),
          ventanas(enElVolado([259.8]), 0, 2.4, 1.1, MADERA),
          ventanas(enElVolado([259.8]), 2.8, 0.9, 1.1, 0x6d5c4a),
          ventanas(enElVolado([256.3]), 0.3, 2.5, 4.2, VIDRIO),
          // El portal hundido. El fondo es estimado.
          {
            tipo: 'vano',
            en: enElVolado([249]),
            ancho: 9.6,
            base: 0,
            alto: 3.7,
            fondo: 1.8,
            color: 0xd9d6cd,
          },
          ventanas(enElVolado([241.8]), 0.9, 1.9, 3.2, VIDRIO),
          { ...barandas(enElVolado([241.8]), 3.2, 0.9, 1.9, 0), cantidad: 14 },
          puertas(enElVolado([236.8]), 2.3),
          { ...barandas(enElVolado([236.8]), 2.3, 0, 2.7, 0), cantidad: 10 },
          ventanas(enElVolado([241.8, 236.8]), 3.2, 0.7, 2.2),
          relieve(enElVolado([247.65]), 27, PISO_DEL_VOLADO - 0.3, 0.2, 0.12),
          ventanas(enElVolado([258.9, 255.4]), PISO_DEL_VOLADO + 0.7, 1.9, 0.9),
          relieve(enElVolado([258.9, 255.4]), 1.3, PISO_DEL_VOLADO + 0.45, 0.25, 0.3),
          ventanas(enElVolado([251.2, 245.7, 242.2, 238.3]), PISO_DEL_VOLADO, 2.6, 0.75),
          {
            ...barandas(enElVolado([251.2, 245.7, 242.2, 238.3]), 1.1, PISO_DEL_VOLADO, 1, 0.3),
            cantidad: 6,
          },
          faroles(enElVolado([239.7]), 2.4, 0.7),
        ],
      },
    ],
    cuerpos: [
      {
        contorno: asomar([
          punto(LINDERO_DEL_VOLADO, 3.457),
          punto(269.009, 3.668),
          punto(268.384, 26.764),
          punto(260.6, 26.554),
        ]),
        altura: 7.4,
        techo: 'teja',
        colores: { muro: BLANCO, techo: TEJA, hierro: HIERRO, carpinteria: 0x2a211d },
        frentes: [
          {
            mira: 'norte',
            pisos: [],
            detalles: [
              ventanas(enLaAngosta([266, 262.9]), 4.4, 2, 0.95),
              puertas(enLaAngosta([267.4, 262.7]), 1.15, PERSIANA),
              puertas(enLaAngosta([265.3]), 1),
              faroles(enLaAngosta([264]), 2.4, 0.7),
              canal(7.7, 7.4),
            ],
          },
        ],
      },
    ],
  },
};

// --- Esquina suroriental de la carrera 7 ---

const enLaDeTres = alSur(211.9, 234.1);
const VENTANAS_DE_LA_DE_TRES = enLaDeTres([232.2, 229.6, 226.7, 223.6, 220.6, 217.7, 215.3]);

/** Dos hileras de ventanas angostas sobre una marquesina corrida. El remate de arriba es estimado. */
const hilera = (piso: number, alto: number): readonly Detalle[] => [
  relieve(enLaDeTres([223]), 22, piso - 0.2, 0.16, 0.3),
  conMarco(VENTANAS_DE_LA_DE_TRES, {
    ancho: 0.95,
    base: piso + 0.25,
    alto,
    marco: 0.16,
    piedra: 0xfbfaf6,
  }),
  relieve(VENTANAS_DE_LA_DE_TRES, 1.4, piso + 0.05, 0.16, 0.34),
];

const suroriental: Receta = {
  altura: 10.4,
  fachada: {
    techo: 'plano',
    antepecho: 0.5,
    colores: {
      muro: BLANCO,
      techo: 0x9c978d,
      hierro: HIERRO,
      carpinteria: 0x33302d,
      piedra: 0xefede6,
    },
    frentes: [
      {
        mira: 'norte',
        pisos: [],
        detalles: [
          ventanas(enLaDeTres([232.9]), 0, 2.8, 1.9, PERSIANA),
          ventanas(enLaDeTres([230.2]), 0, 2.8, 1.8, PERSIANA),
          puertas(enLaDeTres([227.4]), 1.3, VIDRIO),
          puertas(enLaDeTres([224.4]), 1.8, PERSIANA),
          puertas(enLaDeTres([220.3]), 1.4),
          puertas(enLaDeTres([215.9]), 1.3, 0xb9b4a8),
          relieve(enLaDeTres([213]), 2, 0, 1, 0.06, LADRILLO_BLANCO),
          relieve(enLaDeTres([223.4]), 21, 3.2, 0.2, 1.1),
          ventanas(enLaDeTres([231, 227.4, 223.8, 220.2, 216.6]), 3.75, 0.55, 1.4),
          ...hilera(4.8, 2.1),
          ...hilera(7.7, 2),
          faroles(enLaDeTres([228.7, 218.3]), 2.2, 0.7),
        ],
      },
    ],
  },
};

export const calle6Carrera6: Readonly<Record<string, Receta>> = {
  'conjunto-9820275': nororiental,
  'edificio-706175556': noroccidental,
  'conjunto-9820283': casaLarga,
  'edificio-750591213': suroccidental,
  'edificio-750591212': casaBaja,
  'edificio-750591211': elVolado,
  'edificio-750591210': suroriental,
};
