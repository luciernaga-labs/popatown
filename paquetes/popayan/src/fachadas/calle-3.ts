import type { Coordenada, Cuerpo, Detalle, Pieza } from '@popatown/core';
import { desagues, faroles, matas } from './adornos.ts';
import { ALTO_DE_ARTES, artesEnLaCarrera6 } from './carrera-6.ts';
import { costadoDeLaCarrera7 } from './carrera-7-calle-3.ts';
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
} from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { ESQUINA_DE_LA_CALLE_3 } from './lotes-del-molino.ts';
import {
  asomar,
  canal,
  conMarco,
  deRejaSalida,
  MADERA,
  portadaDeArco,
  relieve,
  sobreLaCalle,
} from './piezas.ts';
import type { Receta } from './receta.ts';

// Calle 3, de la carrera 7 a la 6, sin la biblioteca. Se miró en fotos de kaxtillo (23-09-2016). Los puestos van en
// metros desde la punta occidental de cada frente y son estimados: las fotos se tomaron en marcha y de lado.

const BLANCO = 0xf6f4ee;
const ALTO = 7.7;
const BAJO = 4.5;
/** Lo que entran en la manzana las casas de un piso, hasta el patio. Estimado. */
const HONDO = 8;

const unPiso = (receta: Receta, contorno: readonly Coordenada[]): Cuerpo => ({
  ...receta.fachada,
  contorno: asomar(contorno),
  altura: receta.altura ?? BAJO,
});

// --- Acera norte ---

const norte = sobreLaCalle([-76.6062202, 2.4433505], [-76.6057566, 2.4432076]);
const LARGO_NORTE = 53.94;
/** Donde la casa de dos pisos le da paso a la de uno. */
const LINDERO_NORTE = 31;
const enLaAlta = alNorte(0, LINDERO_NORTE);
const enLaBaja = alNorte(LINDERO_NORTE, LARGO_NORTE);
const BALCONES = enLaAlta([3, 8, 13, 18, 23]);
const [PORTON = 0] = enLaAlta([13]);
const [BALCON_DE_MADERA = 0] = enLaAlta([28]);

const casaAlta: readonly Detalle[] = [
  { tipo: 'relieve', base: 4.02, alto: 0.2, vuelo: 0.12, color: 0x4a423c },
  ...balcones(BALCONES, { ancho: 1.8, barrotes: 9 }),
  matas(BALCONES, 5.35, { ancho: 1.3, caida: 0.3, flores: 0xb3322e }),
  ventanas(enLaAlta([3, 8, 18, 23]), 1.05, 2, 1.15),
  rejas(enLaAlta([3, 8, 18, 23]), 1.05, 2, 1.15),
  ...portadaDeArco(PORTON, { ancho: 1.9, alto: 2.9, piedra: BLANCO }),
  // El balcón de madera, en la punta oriental, con una puerta de arco debajo.
  ventanas([BALCON_DE_MADERA], 4.4, 2.4, 1.6, MADERA),
  relieve([BALCON_DE_MADERA], 3.4, 4.24, 0.16, 0.8, MADERA),
  {
    tipo: 'adorno',
    en: [BALCON_DE_MADERA],
    base: 4.4,
    separacion: 0.72,
    piezas: [
      { forma: 'caja', centro: [0, 0.95, 0], medidas: [3.3, 0.1, 0.1], color: MADERA },
      ...[-1.6, -1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2, 1.6].map(
        (x): Pieza => ({
          forma: 'caja',
          centro: [x, 0.45, 0],
          medidas: [0.07, 0.9, 0.07],
          color: MADERA,
        }),
      ),
      ...[-1.6, 1.6].map(
        (x): Pieza => ({
          forma: 'caja',
          centro: [x, 0.95, -0.36],
          medidas: [0.1, 0.1, 0.72],
          color: MADERA,
        }),
      ),
    ],
  },
  {
    tipo: 'vano',
    en: [BALCON_DE_MADERA],
    ancho: 1.5,
    base: 0,
    alto: 2.8,
    forma: 'arco',
    fondo: 0.3,
    color: 0x2b2623,
  },
  desagues(enLaAlta([1, 10.5, 20.5]), ALTO),
];

const casaBaja: readonly Detalle[] = [
  puertas(enLaBaja([33.2, 44.5]), 1.35, MADERA),
  ventanas(enLaBaja([35.8]), 1.5, 1, 0.8),
  ...deRejaSalida(enLaBaja([38.6, 41.6, 47.6, 51])),
  faroles(enLaBaja([34.7, 46]), 2.4),
  canal(LARGO_NORTE - LINDERO_NORTE, BAJO),
  desagues(enLaBaja([32, 49.3]), BAJO),
];

const aceraNorte = casona(
  ALTO,
  { muro: BLANCO, techo: TEJA, hierro: HIERRO },
  {
    sur: casaAlta,
    occidente: costadoDeLaCarrera7,
  },
);

// --- Acera sur: la Facultad de Artes de la Universidad del Cauca ---

const sur = sobreLaCalle([-76.6059185, 2.4431674], [-76.6054704, 2.4430254]);
const LARGO_SUR = 52.3;
const LINDERO_SUR = 20;
const enLaEsquina = alSur(0, LINDERO_SUR);
const enArtes = alSur(LINDERO_SUR, LARGO_SUR);
const EJES = enArtes([23, 27.5, 32, 36.5, 41, 45.5, 50]);

const rejaDeRombos = (en: readonly number[]): readonly Detalle[] => [
  conMarco(en, { ancho: 1.3, base: 1.1, alto: 2, marco: 0.12, piedra: BLANCO, hoja: 0x3b3936 }),
  { ...barandas(en, 1.3, 1.1, 2, 0), material: 'rombos' },
];

const esquina: readonly Detalle[] = [
  ...rejaDeRombos(enLaEsquina([3, 7, 14.2, 17.8])),
  puertas(enLaEsquina([10.6]), 1.4, MADERA),
  faroles(enLaEsquina([8.9]), 2.4),
  canal(LINDERO_SUR, BAJO),
  desagues(enLaEsquina([1, 12.4, 19]), BAJO),
];

const artes: readonly Detalle[] = [
  franja(4.05, 0.22, 0.12),
  { tipo: 'relieve', base: 8.05, alto: 0.3, vuelo: 0.05, color: 0xc99a45 },
  ...balcones(EJES, { piso: 4.5, ancho: 1.7, barrotes: 6 }),
  conMarco(EJES, { ancho: 1.15, base: 0.95, alto: 2.3, marco: 0.14, piedra: BLANCO }),
  rejas(EJES, 0.95, 2.3, 1.15),
  faroles(enArtes([25.2, 34.7, 43.2]), 2.6),
  canal(LARGO_SUR - LINDERO_SUR, ALTO_DE_ARTES),
  desagues(enArtes([21, 38.8, 51.6]), ALTO_DE_ARTES),
];

const facultadDeArtes = casona(
  ALTO_DE_ARTES,
  { muro: BLANCO, techo: TEJA, carpinteria: 0x33261f, hierro: HIERRO },
  { norte: artes, oriente: artesEnLaCarrera6 },
);

export const calle3: Readonly<Record<string, Receta>> = {
  'conjunto-10302438': {
    ...aceraNorte,
    contorno: ESQUINA_DE_LA_CALLE_3,
    fachada: {
      ...aceraNorte.fachada,
      cuerpos: [
        unPiso(casona(BAJO, { muro: BLANCO, techo: TEJA }, { sur: casaBaja }), [
          norte(LINDERO_NORTE, 0),
          norte(LARGO_NORTE, 0),
          norte(LARGO_NORTE, -HONDO),
          norte(LINDERO_NORTE, -HONDO),
        ]),
      ],
    },
  },
  'conjunto-7969311': {
    ...facultadDeArtes,
    fachada: {
      ...facultadDeArtes.fachada,
      cuerpos: [
        unPiso(
          casona(
            BAJO,
            { muro: BLANCO, techo: TEJA },
            { norte: esquina, occidente: rejaDeRombos([0]) },
          ),
          [sur(0, 0), sur(LINDERO_SUR, 0), sur(LINDERO_SUR, HONDO), sur(0, HONDO)],
        ),
      ],
    },
  },
};
