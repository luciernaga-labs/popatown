import type { Detalle } from '@popatown/core';
import { bajantes, faroles, materas } from './adornos.ts';
import { casaBlancaEnLaCalle6 } from './calle-6-carrera-4.ts';
import { casaDeLosArcosEnLaCalle6 } from './calle-6-carrera-5.ts';
import {
  balcones,
  barandas,
  casona,
  desdeLaIzquierda,
  franja,
  parejos,
  portada,
  puertas,
  rejas,
  ventanas,
} from './casona.ts';
import { FLORES, HIERRO, TEJA } from './colores.ts';
import { piedrasDeEsquina, relieve } from './piezas.ts';
import type { Receta } from './receta.ts';

// Carrera 5, de la calle 4 a la 6, por las dos aceras. Los puestos salen de una serie de Mapillary de
// augusto_ibarra (6-08-2016), ajustada al largo de los muros en OpenStreetMap: ±0,7 m de la calle 4 a la 5 y
// ±2 m de la 5 a la 6. Las esquinas de piedra se miraron además en tres fotos de kaxtillo (29-07-2016).
// Las alturas se calcularon con la gente que pasa y con las de la calle 5: ±12 %. Vuelos y fondos, estimados.
// Los edificios que dan también a otra calle tienen su receta en esa cuadra y de aquí toman este costado.

const BLANCO = 0xf4f3ef;

// --- De la calle 5 a la 4, acera oriental: el claustro de Santo Domingo ---

const PISO_DEL_CLAUSTRO = 4.5;
const ALERO_DEL_CLAUSTRO = 7.5;
/** El mapa parte este muro en dos: el ala de la esquina y lo demás. */
const LARGO_DEL_ALA = 12.71;
const LARGO_DEL_CLAUSTRO = 60.5;
/** Metros desde la calle 5, que en este muro queda a la derecha. */
const enElAla = (puestos: readonly number[]) => puestos.map((puesto) => LARGO_DEL_ALA / 2 - puesto);
const enElClaustro = (puestos: readonly number[]) =>
  puestos.map((puesto) => LARGO_DEL_ALA + LARGO_DEL_CLAUSTRO / 2 - puesto);

const altasDelClaustro = (en: readonly number[]) => ventanas(en, PISO_DEL_CLAUSTRO, 2.3, 0.95);

/** Las piezas que el claustro ya usa en la calle 5. */
interface PiezasDelClaustro {
  readonly cinta: Detalle;
  readonly puertaDeLadrillo: (en: readonly number[]) => Detalle;
}

/** La puerta y la ventana de arriba se ven desde la calle 5. Lo que hay del metro 5 al 10 es estimado. */
export const alaEnLaCarrera5 = ({
  cinta,
  puertaDeLadrillo,
}: PiezasDelClaustro): readonly Detalle[] => [
  cinta,
  altasDelClaustro(enElAla([3.9, 7.5, 11.4])),
  puertaDeLadrillo(enElAla([3.9])),
  ventanas(enElAla([11.2]), 1.35, 1.8, 0.95),
  bajantes(enElAla([5.7, 9.5]), ALERO_DEL_CLAUSTRO, PISO_DEL_CLAUSTRO),
  ...piedrasDeEsquina(LARGO_DEL_ALA / 2, -1, [
    [1.7, 0.38],
    [1.55, 0.38],
    [1.33, 0.38],
    [1.23, 0.36],
    [1.07, 0.36],
  ]),
];

/** Los tres manchones sin revoque que se ven abajo en 2016 no van. */
export const claustroEnLaCarrera5 = ({
  cinta,
  puertaDeLadrillo,
}: PiezasDelClaustro): readonly Detalle[] => [
  cinta,
  altasDelClaustro(enElClaustro([15.3, 20.7, 26.6, 31.3, 41.5, 50.6, 58.8, 65.9])),
  ventanas(enElClaustro([15.1]), 1.35, 1.8, 0.95),
  ventanas(enElClaustro([18.9, 27.3]), 1.35, 1.8, 0.7),
  puertaDeLadrillo(enElClaustro([22.2, 31.3])),
  ventanas(enElClaustro([40.7, 51.2, 57.6]), 1.9, 1.4, 0.75),
  ventanas(enElClaustro([65.9]), 1.9, 1.2, 0.55),
  faroles(enElClaustro([25.6, 50.2, 71]), 2.7),
  bajantes(
    enElClaustro([13.3, 17.6, 24, 29.2, 36.9, 46.4, 55, 62.8, 69.9]),
    ALERO_DEL_CLAUSTRO,
    PISO_DEL_CLAUSTRO,
  ),
];

// --- Acera occidental: la casa de la esquina de la calle 5 ---

const LARGO_DE_LA_CASA = 44.12;
/** Metros desde la calle 5, que en esta acera queda a la izquierda. */
const enLaCasa = (puestos: readonly number[]) => desdeLaIzquierda(LARGO_DE_LA_CASA, puestos);
const EJES_DE_LA_CASA = enLaCasa([2, 6.7, 11.6, 17, 21.8, 26.1, 33.1, 39]);
const PUERTAS_DE_LA_CASA = enLaCasa([2, 6.7, 17, 26.1]);

/** Debajo de cada balcón hay una puerta o una ventana de reja. Los balcones y las ventanas son los de la calle 5. */
export const casaEnLaCarrera5 = (
  balconesDeLaCasa: (en: readonly number[]) => readonly Detalle[],
  ventanasDeLaCasa: (en: readonly number[]) => readonly Detalle[],
): readonly Detalle[] => [
  franja(3.6, 0.3, 0.1),
  ...balconesDeLaCasa(EJES_DE_LA_CASA),
  materas(EJES_DE_LA_CASA, 5.1, FLORES),
  {
    tipo: 'vano',
    en: PUERTAS_DE_LA_CASA,
    ancho: 1.15,
    base: 0,
    alto: 2.75,
    fondo: 0.3,
    marco: { ancho: 0.18 },
  },
  ...ventanasDeLaCasa(enLaCasa([11.6, 21.8, 33.1, 39])),
  faroles(enLaCasa([4.2, 14.3, 36]), 2.65),
  ...piedrasDeEsquina(-LARGO_DE_LA_CASA / 2, 1, [
    [0.4, 0.27],
    [0.32, 0.27],
    [0.4, 0.27],
    [0.32, 0.27],
    [0.4, 0.27],
    [0.32, 0.27],
    [0.4, 0.25],
  ]),
];

/** La misma esquina por la calle 5: ahí la piedra se ve más y sube en escalera. */
export const piedraDeLaCasa = (orilla: number, hacia: 1 | -1) =>
  piedrasDeEsquina(orilla, hacia, [
    [1.05, 0.27],
    [0.95, 0.27],
    [0.95, 0.27],
    [0.85, 0.27],
    [0.84, 0.27],
    [0.69, 0.27],
    [0.43, 0.25],
  ]);

// --- La casa larga, que sigue hasta la calle 4 ---

const DESDE_LA_CASA_LARGA = 44.1;
const LARGO_DE_LA_LARGA = 47.28;
const enLaLarga = (puestos: readonly number[]) =>
  desdeLaIzquierda(
    LARGO_DE_LA_LARGA,
    puestos.map((puesto) => puesto - DESDE_LA_CASA_LARGA),
  );
const CON_REJA = enLaLarga([55.7, 61, 68.1, 77, 81.2, 85, 88.6]);
const [PORTADA_VIEJA = 0, ARCO = 0] = enLaLarga([49.7, 72.8]);
const PIEDRA_OSCURA = 0x6f6052;

/** De portada para acá cambia el muro: tiene zócalo, y solo hay balcón sobre la portada y sobre el arco. */
export const casaLargaEnLaCarrera5 = (
  ventanasDeLaLarga: (en: readonly number[]) => readonly Detalle[],
): readonly Detalle[] => [
  franja(3.85, 0.45, 0.16),
  ...ventanasDeLaLarga([...enLaLarga([45.35]), ...CON_REJA]),
  ventanas(CON_REJA, 4.5, 2.5, 1.05),
  barandas(CON_REJA, 1.05, 4.5, 0.9, 0),
  ...balcones([...enLaLarga([45.35]), PORTADA_VIEJA, ARCO], { piso: 4.5, ancho: 1.5, barrotes: 6 }),
  materas([PORTADA_VIEJA], 5.4, FLORES),
  // Estas barandas van a ras del muro, y sus materas también.
  materas(CON_REJA, 5.4, FLORES, 0.15),
  ...portada(PORTADA_VIEJA, { alto: 2.7, dintel: 0.35, piedra: PIEDRA_OSCURA, hoja: 0x2b1d17 }),
  {
    tipo: 'vano',
    en: [ARCO],
    ancho: 1.5,
    base: 0,
    alto: 3.1,
    forma: 'arco',
    fondo: 0.35,
    marco: { ancho: 0.3 },
  },
  // El zócalo se corta en el arco.
  relieve(enLaLarga([61.85]), 19.3, 0, 1.15, 0.06),
  relieve(enLaLarga([82.5]), 17.2, 0, 1.15, 0.06),
  faroles(enLaLarga([47.6, 53.4, 79.2, 86.9]), 2.75),
];

// --- De la calle 6 a la 5, acera occidental: el Colegio Mayor del Cauca, en el claustro de La Encarnación ---

const LARGO_DEL_COLEGIO = 62.8;
/** Metros desde su punta sur, que queda a la izquierda. */
const enElColegio = (puestos: readonly number[]) => desdeLaIzquierda(LARGO_DEL_COLEGIO, puestos);
const PISO_DEL_COLEGIO = 4.8;
const ALTAS_DEL_COLEGIO = enElColegio([
  6.3, 11.3, 17, 22.4, 27.2, 33.8, 39.8, 45.6, 50.2, 54.8, 59.4,
]);
const CREMA = 0xefe3cd;

/** Muro grueso color crema: abajo, vanos pequeños sin orden; arriba, ventanas de arco rebajado muy seguidas. */
const colegioMayor: Receta = casona(
  8,
  { muro: CREMA, techo: TEJA, carpinteria: 0x2a211d, hierro: HIERRO, piedra: CREMA },
  {
    oriente: [
      relieve([0], LARGO_DEL_COLEGIO, 4.45, 0.22, 0.13, 0xe6d6b8),
      {
        tipo: 'vano',
        en: ALTAS_DEL_COLEGIO,
        ancho: 0.95,
        base: PISO_DEL_COLEGIO,
        alto: 2.1,
        forma: 'rebajado',
        fondo: 0.3,
      },
      { ...barandas(ALTAS_DEL_COLEGIO, 0.95, PISO_DEL_COLEGIO, 0.8, 0), cantidad: 4 },
      ventanas(enElColegio([6.3]), 0, 2.9, 1.9, 0x33241d),
      ventanas(enElColegio([45.1, 59]), 0, 2.7, 1.15),
      ventanas(enElColegio([10.2, 17.6, 33.6, 39.3, 41.9]), 1.8, 1.4, 0.75),
      ventanas(enElColegio([52.6, 55.3, 57.1]), 1.8, 1.4, 0.65),
      ventanas(enElColegio([22.7, 27.7]), 1.7, 1.55, 1.05),
      rejas(enElColegio([22.7, 27.7]), 1.7, 1.55, 1.05),
      faroles(enElColegio([15.6, 37.5, 43.6, 47.9, 60.6]), 2.75),
      bajantes(
        enElColegio([3.2, 8.8, 14.4, 19.8, 24.8, 30.6, 36.8, 42.7, 48, 52.5, 57]),
        8,
        PISO_DEL_COLEGIO,
      ),
    ],
  },
);

/** Esquina de la calle 6. Se ven tres puertas de arco al norte; las otras y el segundo piso son estimados. */
const LARGO_DE_LOS_ARCOS = 21.4;
const ARCOS = desdeLaIzquierda(LARGO_DE_LOS_ARCOS, [3.4, 6.7, 10, 13.3, 16.6, 19.6]);
const PISO_DE_LOS_ARCOS = 4.2;
const casaDeLosArcos: Receta = casona(
  7.4,
  { muro: BLANCO, techo: 0x8a5a45, carpinteria: 0x3a2a22, hierro: HIERRO },
  {
    oriente: [
      franja(3.75, 0.25, 0.1),
      {
        tipo: 'vano',
        en: ARCOS,
        ancho: 1.25,
        base: 0,
        alto: 2.9,
        forma: 'rebajado',
        fondo: 0.4,
        marco: { ancho: 0.22 },
      },
      ventanas(ARCOS, PISO_DE_LOS_ARCOS, 2.2, 0.95),
      { ...barandas(ARCOS, 0.95, PISO_DE_LOS_ARCOS, 0.85, 0), cantidad: 4 },
    ],
    sur: casaDeLosArcosEnLaCalle6,
  },
);

// --- Acera oriental, de la calle 5 a la 6 ---

const PISO_ORIENTAL = 3.55;

const LARGO_DE_LA_LIBRERIA = 33.9;
/** Metros desde la calle 5, que en esta acera queda a la izquierda. */
const enLaLibreria = (puestos: readonly number[]) =>
  desdeLaIzquierda(LARGO_DE_LA_LIBRERIA, puestos);
const EJES_DE_LA_LIBRERIA = enLaLibreria([5.5, 12.6, 17.7, 23.2, 27.5, 31.9]);
const [PORTADA_LABRADA = 0] = enLaLibreria([28.8]);

/** La casa de la esquina suroriental, sin el letrero. Del metro 8 al 18 los carros tapan el primer piso: estimado. */
export const esquinaEnLaCarrera5 = (
  moldura: readonly Detalle[],
  alero: number,
): readonly Detalle[] => [
  ...moldura,
  ventanas(EJES_DE_LA_LIBRERIA, PISO_ORIENTAL, 2.3, 1),
  { ...barandas(EJES_DE_LA_LIBRERIA, 1.5, PISO_ORIENTAL, 0.95, 0.45), cantidad: 6 },
  ventanas(enLaLibreria([5.3, 12.6]), 0, 2.3, 1.15),
  puertas(enLaLibreria([18.4]), 1.1),
  ventanas(enLaLibreria([23.9]), 0, 2.4, 1.9, 0x2b2f33),
  // Puerta con un remate labrado de piedra.
  ventanas([PORTADA_LABRADA], 0, 2.35, 1.2),
  relieve([PORTADA_LABRADA], 1.9, 2.4, 0.3, 0.14, 0x9a8468),
  relieve([PORTADA_LABRADA], 1.2, 2.7, 0.25, 0.1, 0x9a8468),
  faroles(enLaLibreria([1.6, 21.2]), 2.1),
  bajantes(enLaLibreria([3.2, 9.4, 15.1, 20.4, 25.4, 29.8]), alero, PISO_ORIENTAL),
];

const AZUL = 0x33456b;
const AMARILLO = 0xd9b45c;
const enLaAzul = (puestos: readonly number[]) => desdeLaIzquierda(12.2, puestos);
const BALCONES_AZULES = enLaAzul([4, 9.2]);

/** Casa de puertas azules y repisas amarillas. El aviso va sin letras. */
const casaDeLasRepisas: Receta = casona(
  6.7,
  { muro: 0xf3ecd9, techo: 0x7a5440, hierro: HIERRO, piedra: AMARILLO },
  {
    occidente: [
      relieve([0], 12.1, 3.1, 0.14, 0.08, AMARILLO),
      ventanas(BALCONES_AZULES, PISO_ORIENTAL, 2.35, 1.05, AZUL),
      { ...barandas(BALCONES_AZULES, 1.6, PISO_ORIENTAL, 0.95, 0.45), cantidad: 7 },
      relieve(BALCONES_AZULES, 1.7, 3.3, 0.2, 0.34, AMARILLO),
      relieve(BALCONES_AZULES, 1.4, 3.12, 0.18, 0.2, AMARILLO),
      {
        tipo: 'vano',
        en: enLaAzul([10.6]),
        ancho: 1.7,
        base: 0,
        alto: 2.5,
        fondo: 0.35,
        marco: { ancho: 0.22, color: AMARILLO },
      },
      ventanas(enLaAzul([6]), 0, 2.3, 1.1),
      relieve(enLaAzul([6]), 2.1, 2.45, 0.55, 0.07, 0x7a4534),
      faroles(enLaAzul([2.2, 7.9]), 2.1),
      bajantes(enLaAzul([1, 6.6]), 6.7, PISO_ORIENTAL),
    ],
  },
);

const LARGO_DEL_CORRIDO = 11.8;
const enElCorrido = (puestos: readonly number[]) => desdeLaIzquierda(LARGO_DEL_CORRIDO, puestos);
const PISO_DEL_CORRIDO = 3.75;

/** Balcón corrido de hierro sobre vigas de madera, y abajo un portón de arco. */
const casaDelBalconCorrido: Receta = casona(
  7.3,
  { muro: 0xf5f2ea, techo: 0x8a5a45, hierro: HIERRO, piedra: BLANCO },
  {
    occidente: [
      ventanas(enElCorrido([2.4, 9.4]), PISO_DEL_CORRIDO, 2.4, 1.1),
      {
        tipo: 'vano',
        en: enElCorrido([5.9]),
        ancho: 1.1,
        base: PISO_DEL_CORRIDO,
        alto: 2.4,
        forma: 'arco',
        fondo: 0.3,
      },
      { ...barandas([0], 11.2, PISO_DEL_CORRIDO, 1, 0.85), cantidad: 34 },
      relieve(parejos(11, 9), 0.14, PISO_DEL_CORRIDO - 0.3, 0.16, 0.75, 0x3a2a20),
      {
        tipo: 'vano',
        en: enElCorrido([2.4]),
        ancho: 1.05,
        base: 0,
        alto: 2.3,
        fondo: 0.3,
        marco: { ancho: 0.2, color: 0xe2dccf },
      },
      {
        tipo: 'vano',
        en: enElCorrido([4.9]),
        ancho: 0.9,
        base: 0.55,
        alto: 1.9,
        forma: 'arco',
        fondo: 0.3,
      },
      {
        tipo: 'vano',
        en: enElCorrido([8.8]),
        ancho: 2.3,
        base: 0,
        alto: 2.95,
        forma: 'arco',
        fondo: 0.4,
      },
      faroles(enElCorrido([3.7, 6.9]), 2.1),
    ],
  },
);

/** Esquina de la calle 6. En las fotos solo se ve de lado y muy cerca: el ritmo y casi todos los vanos son estimados. */
const LARGO_DE_LA_BLANCA = 35.9;
const EJES_DE_LA_BLANCA = parejos(LARGO_DE_LA_BLANCA, 8);
const casaBlanca: Receta = casona(
  7,
  { muro: BLANCO, techo: 0x8a5a45, hierro: HIERRO },
  {
    occidente: [
      franja(3.3, 0.22, 0.1),
      ventanas(EJES_DE_LA_BLANCA, PISO_ORIENTAL, 2.3, 1),
      { ...barandas(EJES_DE_LA_BLANCA, 1, PISO_ORIENTAL, 0.9, 0), cantidad: 4 },
      ventanas(EJES_DE_LA_BLANCA, 0, 2.5, 1.2),
    ],
    sur: casaBlancaEnLaCalle6,
  },
);

export const carrera5: Readonly<Record<string, Receta>> = {
  'conjunto-7969313': colegioMayor,
  'conjunto-9820273': casaDeLosArcos,
  'conjunto-10303010': casaDeLasRepisas,
  'edificio-746033690': casaDelBalconCorrido,
  'conjunto-10303004': casaBlanca,
};
