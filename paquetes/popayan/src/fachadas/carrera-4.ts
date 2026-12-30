import type { Cuerpo, Detalle } from '@popatown/core';
import { bajantes, faroles } from './adornos.ts';
import { asomar, canal, HIERRO, relieve } from './calle-4.ts';
import { barandas, casona, desdeLaIzquierda, ventanas } from './casona.ts';
import type { Receta } from './receta.ts';

// Carrera 4, de la calle 4 a la 5. Los puestos se calcularon por perspectiva sobre trece fotos seguidas de
// Mapillary (augusto_ibarra, 02-10-2016), ajustadas entre sí y a las esquinas del mapa: ±1 m. Se cotejaron con
// otra serie del mismo autor (06-08-2016). Las alturas tienen ±10 %; los vuelos y los fondos son estimados.
// La Casa Rosada y la casa de un piso están en las cuadras de la calle 4. Aquí van el claustro y lo demás.

const BLANCO = 0xf4f3ef;
const MADERA_OSCURA = 0x2b2320;

// --- Claustro de Santo Domingo, acera occidental ---

const ALERO = 7.5;
const PISO = 4.5;
const LADRILLO = 0x945f4e;
const PIEDRA_VIEJA = 0x857d72;
/** Puertas y nichos cerrados con tablas blancas. */
const TAPIADO = 0xd6d3cb;

/** En metros desde la calle 4, por el eje de la carrera. */
const CLAUSTRO_DESDE = 37.4;
const QUIEBRE = 53.3;
const CALLE_5 = 98.2;

/** Quien mira al occidente tiene la calle 4 a la derecha. */
const enElClaustro = (desde: number, hasta: number) => (puestos: readonly number[]) =>
  puestos.map((puesto) => (desde + hasta) / 2 - puesto);

/** Ventanas altas y angostas de postigo, cada una con su repisa gruesa de ladrillo. */
const deRepisaDeLadrillo = (en: readonly number[]): readonly Detalle[] => [
  ventanas(en, PISO + 0.05, 2.4, 0.8),
  relieve(en, 1.35, PISO - 0.32, 0.36, 0.2, LADRILLO),
];

const puertasHondas = (en: readonly number[], color?: number): Detalle => ({
  tipo: 'vano',
  en,
  ancho: 1,
  base: 0,
  alto: 2.9,
  fondo: 0.45,
  ...(color !== undefined && { color }),
});

const bandas: readonly Detalle[] = [
  { tipo: 'relieve', base: PISO - 0.28, alto: 0.24, vuelo: 0.1, color: LADRILLO },
  { tipo: 'relieve', base: 7.02, alto: 0.24, vuelo: 0.12, color: 0xc4903f },
];

const enLoLargo = enElClaustro(QUIEBRE, CALLE_5);
const ALTAS = enLoLargo([56.4, 59.6, 63, 66.4, 70.1, 74, 78.2, 82.5, 86.9, 91.2, 95.2]);

/** Del quiebre a la calle 5. Las cuatro ventanas del sur son estimadas: siguen el ritmo de las otras. */
export const claustroEnLaCarrera4: readonly Detalle[] = [
  canal(CALLE_5 - QUIEBRE, ALERO),
  ...bandas,
  ...deRepisaDeLadrillo(ALTAS),
  puertasHondas(enLoLargo([56.5, 59.8, 67.9, 73.1, 95.4])),
  puertasHondas(enLoLargo([79.4, 84.3, 89.2]), TAPIADO),
  faroles(enLoLargo([70.6, 93.8]), 2.7, 0.75),
  bajantes(enLoLargo([61.3, 72, 80.3, 89]), ALERO, PISO + 0.1, HIERRO),
  // Bloques de piedra a la vista en la esquina de la calle 5.
  ...(
    [
      [0.75, 0, 0.8],
      [0.45, 0.8, 0.7],
      [0.7, 1.5, 0.6],
      [0.4, 2.1, 0.7],
      [0.6, 2.8, 0.6],
    ] as const
  ).map(([ancho, base, alto]) =>
    relieve(
      [(QUIEBRE - CALLE_5) / 2 + ancho / 2],
      ancho,
      base,
      alto,
      0.04,
      base === 0.8 || base === 2.1 ? 0x9a907f : PIEDRA_VIEJA,
    ),
  ),
];

const enLoHundido = enElClaustro(CLAUSTRO_DESDE, QUIEBRE);

/** El primer tramo queda 0,6 m más atrás: el muro y sus molduras hacen un quiebre. */
export const claustroHundido: Cuerpo = {
  ...casona(
    ALERO,
    { muro: BLANCO, techo: 0x7a5545, carpinteria: 0x241f1b, hierro: HIERRO },
    {
      oriente: [
        canal(QUIEBRE - CLAUSTRO_DESDE, ALERO),
        ...bandas,
        ...deRepisaDeLadrillo(enLoHundido([41.2, 45.6, 51.2])),
        puertasHondas(enLoHundido([41.4, 46.4, 51.5])),
        faroles(enLoHundido([50]), 2.7, 0.75),
        bajantes(enLoHundido([43.4, 48.6]), ALERO, PISO + 0.1, HIERRO),
      ],
    },
  ).fachada,
  altura: ALERO,
  contorno: [
    [-76.6041125, 2.441334],
    [-76.6041593, 2.4411995],
    [-76.6042179, 2.4412199],
    [-76.6041712, 2.441354],
  ],
};

// --- Casa de un piso, acera oriental ---

const ALERO_BAJO = 4.7;
const LARGO_DE_LA_BAJA = 15.9;
/** Desde la Casa Rosada, que queda a la izquierda. */
const enLaBaja = (puestos: readonly number[]) => desdeLaIzquierda(LARGO_DE_LA_BAJA, puestos);
const REJAS = enLaBaja([4.4, 9.2, 13.8]);

/** Tres ventanas de reja salida y tres puertas angostas, bajo un alero largo. */
const casaBaja: Receta = {
  ...casona(
    ALERO_BAJO,
    { muro: 0xf1efe9, techo: 0x7c5d4b, carpinteria: MADERA_OSCURA, hierro: HIERRO },
    {
      occidente: [
        canal(LARGO_DE_LA_BAJA, ALERO_BAJO),
        ventanas(REJAS, 1.1, 2.3, 1.05),
        { ...barandas(REJAS, 1.15, 1.05, 2.4, 0.16), cantidad: 6 },
        // La cresta de hierro que remata cada reja.
        relieve(REJAS, 0.7, 3.47, 0.14, 0.12, HIERRO),
        ventanas(enLaBaja([1.4, 6.5]), 0, 2.75, 0.95, 0x43261e),
        ventanas(enLaBaja([11.4]), 0, 2.75, 0.85, 0xb5ab9b),
        faroles(enLaBaja([10.6]), 2.6, 0.65),
        bajantes(enLaBaja([7.9]), ALERO_BAJO, 3.6, HIERRO),
      ],
    },
  ),
  contorno: [
    [-76.6040691, 2.4411796],
    [-76.604116, 2.4410447],
    [-76.6040536, 2.4410242],
    [-76.6040309, 2.4410912],
    [-76.6040079, 2.4411595],
  ],
};

// --- El muro del lote ---

/**
 * En 2016 hay un muro bajo encalado, con una tapa de lámina, y un lote detrás. OpenStreetMap dibuja una casa.
 * No hay fotos más nuevas: falta que alguien de Popayán diga qué hay hoy.
 */
const muroDelLote: Receta = {
  ...casona(
    2.7,
    { muro: 0xe6e2d8, techo: 0x8d5b45 },
    { occidente: [ventanas([1.9], 0, 2.2, 2.2, 0x9c9a92)] },
  ),
  contorno: asomar(
    [
      [-76.604116, 2.4410447],
      [-76.6041417, 2.4409709],
      [-76.6041383, 2.4409697],
      [-76.6041126, 2.4410435],
    ],
    0,
  ),
};

export const carrera4: Readonly<Record<string, Receta>> = {
  'edificio-746033748': casaBaja,
  'edificio-746033749': muroDelLote,
};
