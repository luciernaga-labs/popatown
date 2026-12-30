import type { Coordenada, Detalle } from '@popatown/core';
import { bajantes, faroles } from './adornos.ts';
import { alNorte, casona, peldanos, portada, puertas, ventanasDeReja } from './casona.ts';
import { HIERRO, TEJA } from './colores.ts';
import { balconesConMarco, canal, MADERA, relieve } from './piezas.ts';
import type { Receta } from './receta.ts';

// Museo Guillermo Valencia y la casa que comparte su contorno por la calle 3. Los puestos se calcularon por
// perspectiva: el frente de la plazoleta, con fotos de Mapillary (alejo1595, 08-08-2016) y Aliman5040
// (27-01-2014), ±1 m; el de la calle 3, con otras de alejo1595 (08 y 12-08-2016), ±2 m. Las alturas tienen ±10 %.

/** El de OpenStreetMap, con la esquina de la calle 3 en punta: en las fotos no es redonda. */
const CONTORNO: readonly Coordenada[] = [
  [-76.6046621, 2.4437091],
  [-76.6047575, 2.4434354],
  [-76.6047749, 2.4433854],
  [-76.6048077, 2.443397],
  [-76.6048246, 2.4433491],
  [-76.6047917, 2.4433374],
  [-76.6048183, 2.4432609],
  [-76.6048668, 2.4432781],
  [-76.6049276, 2.4431065],
  [-76.6048782, 2.4430891],
  [-76.6049274, 2.442948],
  [-76.6053171, 2.4430869],
  [-76.6051911, 2.4434405],
  [-76.6049745, 2.4433639],
  [-76.6049183, 2.4435227],
  [-76.6048409, 2.4434953],
  [-76.6048159, 2.4435658],
  [-76.6047772, 2.4435521],
  [-76.6047154, 2.4437264],
];

const ALTO = 9;
const PISO = 4.7;
const CREMA = 0xd9cdb0;
const OCRE = 0xc08c33;
const PIEDRA_CLARA = 0xb9ad98;
const PUERTA_ROJIZA = 0x6b3527;

/** Los balcones, su repisa corrida y las rejas de abajo. */
const dosPisos = (
  altos: readonly number[],
  bajos: readonly number[],
  piedra: number,
): readonly Detalle[] => [
  ...balconesConMarco(altos, { piso: PISO, ancho: 1.75, barrotes: 6, marco: 0.22, piedra }),
  relieve(altos, 1.95, PISO - 0.2, 0.2, 0.45, piedra),
  ...ventanasDeReja(bajos, 1.1, undefined, 1.1, 2.3),
];

// --- Plazoleta, en metros al norte desde la calle 3 ---

const LARGO_DE_LA_PLAZOLETA = 41.7;
/** El muro mira al occidente: el norte queda a la izquierda. */
const enLaPlazoleta = (puestos: readonly number[]) =>
  puestos.map((puesto) => LARGO_DE_LA_PLAZOLETA / 2 - puesto);
const [ENTRADA = 0] = enLaPlazoleta([23.1]);

const porLaPlazoleta: readonly Detalle[] = [
  canal(LARGO_DE_LA_PLAZOLETA, ALTO),
  relieve([0], LARGO_DE_LA_PLAZOLETA, PISO - 0.35, 0.18, 0.08, CREMA),
  ...dosPisos(
    enLaPlazoleta([2.9, 7.1, 11.3, 15.4, 18.9, 23.1, 27.9, 31.2, 35.2, 38.5]),
    enLaPlazoleta([2.9, 11.3, 15.4, 18.9, 27.9, 31.2, 38.5]),
    CREMA,
  ),
  puertas(enLaPlazoleta([7.1, 35.2]), 1.4, PUERTA_ROJIZA),
  ...portada(ENTRADA, {
    piso: 0.3,
    alto: 2.9,
    dintel: 0.55,
    piedra: PIEDRA_CLARA,
    hoja: PUERTA_ROJIZA,
  }),
  // El óvalo del dintel, hecho en rombo.
  {
    tipo: 'silueta',
    en: [ENTRADA],
    base: 3.28,
    puntos: [
      [-0.3, 0.2],
      [0, 0],
      [0.3, 0.2],
      [0, 0.4],
    ],
    vuelo: 0.22,
    fondo: 0,
    color: CREMA,
  },
  // Dos escalones.
  {
    tipo: 'relieve',
    en: [ENTRADA],
    ancho: 1.8,
    base: 0,
    alto: 0.3,
    vuelo: 0.15,
    color: PIEDRA_CLARA,
  },
  peldanos([ENTRADA], 2),
  faroles(enLaPlazoleta([5, 20.9, 25.4]), 2.7, 0.8),
  bajantes(enLaPlazoleta([5.4, 13.4, 21, 29.6, 36.9]), ALTO, 4.5),
];

// --- Calle 3, en metros desde la carrera 6 ---

const enLaCalle3 = alNorte(7.7, 53.7);
/** Donde el museo da paso a la casa de balcones ocres. */
const LINDERO = 36.5;
const [PORTADA_VIEJA = 0] = enLaCalle3([44.4]);

const porLaCalle3: readonly Detalle[] = [
  canal(46, ALTO),
  relieve(enLaCalle3([(7.7 + LINDERO) / 2]), LINDERO - 7.7, PISO - 0.35, 0.18, 0.08, CREMA),
  relieve(enLaCalle3([(LINDERO + 53.7) / 2]), 53.7 - LINDERO, PISO - 0.35, 0.18, 0.08, OCRE),
  ...dosPisos(
    enLaCalle3([10.6, 16.2, 19.8, 23.4, 27.6, 31.6]),
    enLaCalle3([10.6, 16.2, 19.8, 24.6, 28.2, 31.6]),
    CREMA,
  ),
  ...dosPisos(enLaCalle3([40.6, 46.6, 51.2]), enLaCalle3([49]), OCRE),
  puertas(enLaCalle3([39.4, 52]), 1.4, MADERA),
  ...portada(PORTADA_VIEJA, { alto: 2.8, dintel: 0.45, piedra: 0x6f6559 }),
  // Zócalo gris de la casa ocre, entre sus puertas.
  relieve(enLaCalle3([48.4]), 4.4, 0, 0.8, 0.05, 0x8d8a85),
  faroles(enLaCalle3([21.8, 47.1]), 2.7, 0.8),
  bajantes(enLaCalle3([13.6, 18, 21.7, 25.6, 34.6]), ALTO, 4.5),
];

export const museoValencia: Receta = {
  ...casona(
    ALTO,
    { muro: 0xf5f4f0, techo: TEJA, carpinteria: 0x4a2b20, hierro: HIERRO },
    { occidente: porLaPlazoleta, sur: porLaCalle3 },
  ),
  contorno: CONTORNO,
};
