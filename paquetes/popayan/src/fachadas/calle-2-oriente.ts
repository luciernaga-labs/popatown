import type { Coordenada, Cuerpo, Detalle, Medida, Pieza } from '@popatown/core';
import { bajantes, faroles } from './adornos.ts';
import { alNorte, alSur, barandas, casona, rejas, ventanas } from './casona.ts';
import { TEJA } from './colores.ts';
import { asomar, canal, conMarco, relieve, sobreLaCalle, zocalo } from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 2, de la carrera 5 al Puente del Humilladero, por fotos propias del proyecto de diciembre de 2026. Los puestos
// de puertas y ventanas se midieron por perspectiva: ±1 m. Las alturas son estimadas y el fondo de cada casa también.
// Los letreros, los murales y las placas que se ven en las fotos no van.

const CREMA = 0xf0e4bf;
const BLANCO = 0xf3f1ea;
const ROJO = 0x6b3335;
const OCRE = 0xa88c62;
const MADERA = 0x6e4526;
const TEJA_VIEJA = 0x8d705a;
const CANAL_BLANCA = 0xeceae4;
const VIDRIO = 0x2a2725;
const REJA = 0x1f1d1d;

// --- Acera norte: la hilera de casas bajas ---

const ALTO = 3.7;
const BASE = 0.95;

const barrotes = (
  en: readonly number[],
  base: number,
  alto: number,
  ancho: number,
  cantidad: number,
): Detalle => ({ ...barandas(en, ancho, base, alto, 0), cantidad });

/** Ventana de reja con su marco pintado. */
const deReja = (en: readonly number[], marco: number, ancho = 1.15): readonly Detalle[] => [
  conMarco(en, { ancho, base: BASE, alto: 1.75, marco: 0.13, piedra: marco, hoja: VIDRIO }),
  barrotes(en, BASE, 1.75, ancho, 7),
];
const puerta = (en: readonly number[], marco: number): Detalle =>
  conMarco(en, { ancho: 1.05, base: 0, alto: 2.45, marco: 0.16, piedra: marco, hoja: MADERA });
const canalBlanca = (largo: number, alto: number) => canal(largo, alto, CANAL_BLANCA);

const bajas = { muro: CREMA, techo: TEJA_VIEJA, hierro: REJA } as const;

const LARGO_DE_LA_PRIMERA = 24.9;
const DONDE_SIGUE = 7.2;
/** Sin llegar al patio. */
const FONDO_DE_LA_BLANCA = 5;
const PIE: Coordenada = [-76.6047756, 2.443841];
const enLaHilera = sobreLaCalle(PIE, [-76.6045652, 2.4437657]);
const enLaBlanca = alNorte(0, DONDE_SIGUE);
const enLaPrimera = alNorte(DONDE_SIGUE, LARGO_DE_LA_PRIMERA);

/** Una ruana colgada: tres franjas de tela, sin copiar ningún tejido. */
const ruana = (x: number, y: number, tonos: readonly [number, number, number]): Pieza[] =>
  tonos.map((color, i) => {
    const [arriba, abajo] = [y - i * 0.24, y - (i + 1) * 0.24];
    const fila = (alto: number, ancho: number): Medida[] => [
      [x - ancho, alto, 0.16 + (i % 2) * 0.01],
      [x + ancho, alto, 0.2],
    ];
    return {
      forma: 'lamina',
      filas: [fila(arriba, 0.26 + i * 0.03), fila(abajo, 0.29 + i * 0.03)],
      color,
    };
  });
const ruanas: Detalle = {
  tipo: 'adorno',
  en: enLaBlanca([4.6]),
  base: 0,
  piezas: [
    ...ruana(-1.35, 2.35, [0x2f2c33, 0x9c2f3a, 0x2f2c33]),
    ...ruana(-0.72, 2.3, [0x7d3f86, 0xd8cdb8, 0x3b5a7a]),
    ...ruana(-0.08, 2.38, [0xa8323b, 0x26242a, 0xc9bda6]),
    ...ruana(0.55, 2.3, [0x4a6a52, 0x8c2c36, 0x24262e]),
    ...ruana(1.18, 2.36, [0xb8a88c, 0x5a4334, 0xb8a88c]),
    ...ruana(-1.05, 1.5, [0x3a5c78, 0xb9423f, 0x3a5c78]),
    ...ruana(-0.35, 1.46, [0x8e3440, 0xcfc3ae, 0x35333c]),
    { forma: 'caja', centro: [0, 2.42, 0.18], medidas: [3.2, 0.04, 0.04], color: 0x5a4a3a },
  ],
};

/** La del final, más baja y blanca, con la venta de ruanas. */
const casitaBlanca: Cuerpo = {
  ...casona(
    3.2,
    { ...bajas, muro: BLANCO },
    {
      sur: [
        conMarco(enLaBlanca([1.6]), {
          ancho: 1,
          base: 1,
          alto: 1.2,
          marco: 0.08,
          piedra: 0x3a3632,
        }),
        rejas(enLaBlanca([1.6]), 1, 1.2, 1),
        ventanas(enLaBlanca([4.6]), 0, 2.3, 1.1, VIDRIO),
        ruanas,
        faroles(enLaBlanca([3]), 2.1, 0.6),
        canalBlanca(DONDE_SIGUE, 3.2),
      ],
    },
  ).fachada,
  altura: 3.2,
  contorno: asomar([
    PIE,
    enLaHilera(DONDE_SIGUE, 0),
    enLaHilera(DONDE_SIGUE, -FONDO_DE_LA_BLANCA),
    enLaHilera(0, -FONDO_DE_LA_BLANCA),
  ]),
};

const primera: Receta = (() => {
  const { altura, fachada } = casona(ALTO, bajas, {
    sur: [
      ...deReja(enLaPrimera([9.2, 12.3]), CANAL_BLANCA, 0.85),
      puerta(enLaPrimera([14.6, 17.3]), OCRE),
      ...deReja(enLaPrimera([19.8]), ROJO),
      puerta(enLaPrimera([22.9]), ROJO),
      faroles(enLaPrimera([10.8, 15.9, 21.4]), 2.25, 0.62),
      relieve(enLaPrimera([8.3]), 1.6, 0, 0.85, 0.04, 0xd7d2c4),
      canalBlanca(LARGO_DE_LA_PRIMERA - DONDE_SIGUE, ALTO),
    ],
  });
  return {
    ...(altura === undefined ? {} : { altura }),
    fachada: { ...fachada, cuerpos: [casitaBlanca] },
  };
})();

const LARGO_DE_LA_SEGUNDA = 11.9;
const enLaSegunda = alNorte(0, LARGO_DE_LA_SEGUNDA);
const segunda: Receta = casona(ALTO, bajas, {
  sur: [
    ...deReja(enLaSegunda([1.6, 7.4]), ROJO, 1.25),
    puerta(enLaSegunda([4.4, 10.2]), ROJO),
    faroles(enLaSegunda([3, 8.9]), 2.25, 0.62),
    canalBlanca(LARGO_DE_LA_SEGUNDA, ALTO),
  ],
});

// --- Acera sur: la casa crema de dos pisos, junto al muro de piedra, y los locales que la siguen ---

const ALTO_DE_LA_CREMA = 7.7;
const ANCHO_DE_LA_CREMA = 9.4;
const FONDO_DE_LA_CREMA = 13;
const DONDE_VAN_LOS_LOCALES = 9.9;
const FRENTE_SUR = 18.4;
const PISO = 4.35;
const PIEDRA = 0x9aa0a5;
const ALERO = 0x4e3b30;
const REJA_CLARA = 0xb4b6b8;

const enElFrente = sobreLaCalle([-76.6046621, 2.4437091], [-76.6045053, 2.4436546]);
const enLaCrema = alSur(0, ANCHO_DE_LA_CREMA);
const enLosLocales = alSur(DONDE_VAN_LOS_LOCALES, FRENTE_SUR);
/** De occidente a oriente: la ventana, la puerta y el portón, con un balcón encima de cada uno. */
const EJES = enLaCrema([1.6, 4.4, 7.35]);

const enArco = (en: readonly number[], ancho: number, base: number, alto: number): Detalle =>
  conMarco(en, { ancho, base, alto, marco: 0.27, piedra: PIEDRA, hoja: 0x6d7274, forma: 'arco' });

/** Los canes: las puntas de las vigas que sostienen el alero. */
const canes: Detalle = {
  tipo: 'adorno',
  en: Array.from({ length: 12 }, (_, i) => (i - 5.5) * 0.78),
  base: ALTO_DE_LA_CREMA - 0.42,
  piezas: [{ forma: 'caja', centro: [0, 0, 0.4], medidas: [0.13, 0.17, 0.8], color: ALERO }],
};

const casaCrema: Cuerpo = {
  ...casona(
    ALTO_DE_LA_CREMA,
    { muro: 0xefe6c9, techo: TEJA, hierro: REJA_CLARA, piedra: PIEDRA },
    {
      norte: [
        enArco(EJES.slice(0, 1), 0.95, 0.95, 2.05),
        enArco(EJES.slice(1, 2), 1.05, 0, 3),
        enArco(EJES.slice(2), 2.5, 0, 3.35),
        barrotes(EJES.slice(0, 1), 0.95, 1.7, 0.95, 6),
        barrotes(EJES.slice(1, 2), 0, 2.5, 1.05, 6),
        barrotes(EJES.slice(2), 0, 2.4, 2.5, 12),
        enArco(EJES, 1.05, PISO, 2.35),
        { ...barandas(EJES, 1.3, PISO, 1, 0.16), cantidad: 7 },
        zocalo(PIEDRA, 0.25),
        relieve([0], ANCHO_DE_LA_CREMA, PISO - 0.42, 0.24, 0.12, PIEDRA),
        relieve(enLaCrema([0.22, 9.18]), 0.44, 0, ALTO_DE_LA_CREMA - 0.5, 0.06, PIEDRA),
        canes,
        faroles(enLaCrema([0.7]), 2.7, 0.65),
        bajantes(enLaCrema([0.15]), ALTO_DE_LA_CREMA),
      ],
    },
  ).fachada,
  altura: ALTO_DE_LA_CREMA,
  contorno: asomar([
    enElFrente(0, 0),
    enElFrente(ANCHO_DE_LA_CREMA, 0),
    enElFrente(ANCHO_DE_LA_CREMA, FONDO_DE_LA_CREMA),
    enElFrente(0, FONDO_DE_LA_CREMA),
  ]),
};

/** La culata se quedó en ladrillo, a la vista por encima de los locales. */
const culata: Cuerpo = {
  techo: 'plano',
  frentes: [],
  colores: { muro: 0x8c6b5b, techo: 0x7d5a48 },
  altura: ALTO_DE_LA_CREMA - 0.3,
  contorno: asomar([
    enElFrente(ANCHO_DE_LA_CREMA, 0),
    enElFrente(DONDE_VAN_LOS_LOCALES, 0),
    enElFrente(DONDE_VAN_LOS_LOCALES, 9),
    enElFrente(ANCHO_DE_LA_CREMA, 9),
  ]),
};

const locales: Receta = (() => {
  const { altura, fachada } = casona(
    3.8,
    { muro: 0x35323a, techo: TEJA_VIEJA },
    {
      norte: [
        ventanas(enLosLocales([11.6, 16.8]), 0, 2.4, 2, 0x25211f),
        ventanas(enLosLocales([14.15]), 0, 2.4, 1.1, MADERA),
        {
          // El tejadillo rojo que sale sobre las puertas.
          tipo: 'adorno',
          en: enLosLocales([14.15]),
          base: 2.75,
          piezas: [
            {
              forma: 'casco',
              cortes: [-4.2, 4.2].map((x): Medida[] => [
                [x, 0.42, 0],
                [x, 0.36, 0],
                [x, 0, 1.5],
                [x, 0.06, 1.5],
              ]),
              color: 0x9a3a41,
            },
          ],
        },
      ],
    },
  );
  return {
    ...(altura === undefined ? {} : { altura }),
    fachada: { ...fachada, cuerpos: [casaCrema, culata] },
  };
})();

export const calle2Oriente: Readonly<Record<string, Receta>> = {
  'conjunto-10302437': primera,
  'conjunto-10302436': segunda,
  'edificio-745996463': locales,
};
