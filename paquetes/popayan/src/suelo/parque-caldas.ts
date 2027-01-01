import {
  type Coordenada,
  crearAzar,
  crearProyeccion,
  type DibujoPuesto,
  type Suelo,
  type Via,
} from '@popatown/core';
import piezas from '../../datos/parque-caldas.json' with { type: 'json' };
import { arboles } from '../arboles/parque-caldas.ts';
import { ORIGEN } from '../origen.ts';
import { ANCHO_SENDA, LARGO_TABLERO, LOSA, TIERRA } from './dibujos.ts';

/**
 * El anillo peatonal del Parque Caldas. OpenStreetMap solo trae sus cuatro calles como líneas; estas
 * zonas llenan la franja entre las fachadas y el jardín, que allí mide de 18 a 20 m.
 * El material se vio en fotos de 2016, 2020 y 2025. Los anchos y las alturas son estimados.
 */

/** Donde empieza la explanada y termina la calle. Las esquinas curvas se vieron solo en la suroccidental. */
const BORDE_EXPLANADA: readonly Coordenada[] = [
  [-76.6065442, 2.4423951],
  [-76.6058065, 2.4421621],
  [-76.6057964, 2.442157],
  [-76.6057883, 2.442149],
  [-76.6057831, 2.4421389],
  [-76.6057814, 2.4421277],
  [-76.6057833, 2.4421163],
  [-76.6060371, 2.4413665],
  [-76.6060424, 2.4413565],
  [-76.6060505, 2.4413486],
  [-76.6060607, 2.4413437],
  [-76.606072, 2.4413421],
  [-76.6060825, 2.4413439],
  [-76.6068439, 2.4415954],
  [-76.606854, 2.4416006],
  [-76.6068619, 2.4416087],
  [-76.606867, 2.4416188],
  [-76.6068686, 2.44163],
  [-76.6068662, 2.4416422],
  [-76.6065886, 2.4423736],
  [-76.606583, 2.4423834],
  [-76.6065746, 2.442391],
  [-76.6065642, 2.4423956],
  [-76.6065529, 2.4423967],
];

const losas: readonly Suelo[] = [
  {
    id: 'anillo-explanada',
    superficie: 'piedra',
    contorno: BORDE_EXPLANADA,
  },
  // Calle de losa: 7 m en el norte y 6 m en los otros costados.
  {
    id: 'anillo-calle',
    superficie: 'piedra',
    nivel: -0.15,
    contorno: [
      [-76.6066057, 2.4424805],
      [-76.6056999, 2.4421943],
      [-76.6060146, 2.4412648],
      [-76.60695, 2.4415737],
    ],
    huecos: [BORDE_EXPLANADA],
  },
  // Andenes de 3 m. Entran bajo las casas para llenar los retiros, como el de la Catedral.
  {
    id: 'anden-norte',
    superficie: 'piedra',
    contorno: [
      [-76.6065295, 2.4424567],
      [-76.6057308, 2.4422042],
      [-76.6057145, 2.4422556],
      [-76.6065132, 2.4425081],
    ],
  },
  {
    id: 'anden-oriente',
    superficie: 'piedra',
    contorno: [
      [-76.60571, 2.4421633],
      [-76.6059877, 2.4413427],
      [-76.6059366, 2.4413254],
      [-76.6056589, 2.442146],
    ],
  },
  {
    id: 'anden-sur',
    superficie: 'piedra',
    contorno: [
      [-76.6060774, 2.4412854],
      [-76.6068706, 2.4415473],
      [-76.6068875, 2.4414961],
      [-76.6060944, 2.4412342],
    ],
  },
  // El atrio: el muro de la Catedral va unos 2 m detrás del que trae OpenStreetMap.
  {
    id: 'atrio-catedral',
    superficie: 'piedra',
    contorno: [
      [-76.606377, 2.4413276],
      [-76.606606, 2.4414032],
      [-76.6066245, 2.4413464],
      [-76.6063962, 2.4412717],
    ],
  },
  {
    id: 'anden-occidente',
    superficie: 'piedra',
    // Su punta sur termina en la línea del bordillo de la calle 5.
    contorno: [
      [-76.6069279, 2.4416323],
      [-76.6066265, 2.4424264],
      [-76.6066769, 2.4424455],
      [-76.6069787, 2.4416502],
    ],
  },
  // Gradas de la Gobernación: con el bordillo son tres escalones. Hacia el oriente se acaban una por
  // una, como en la foto de 2016; dónde termina cada una es estimado.
  {
    id: 'grada-gobernacion-1',
    superficie: 'piedra',
    nivel: 0.15,
    contorno: [
      [-76.6065286, 2.4424597],
      [-76.6061428, 2.4423378],
      [-76.6061275, 2.4423861],
      [-76.6065132, 2.4425081],
    ],
  },
  {
    id: 'grada-gobernacion-2',
    superficie: 'piedra',
    nivel: 0.3,
    contorno: [
      [-76.6065276, 2.4424627],
      [-76.6062876, 2.4423868],
      [-76.6062732, 2.4424322],
      [-76.6065132, 2.4425081],
    ],
  },
];

const CAMINO_CIRCULAR: readonly Coordenada[] = [
  [-76.606123, 2.4418273],
  [-76.6061129, 2.4418787],
  [-76.6061163, 2.441931],
  [-76.6061331, 2.4419806],
  [-76.6061621, 2.4420242],
  [-76.6062013, 2.4420587],
  [-76.6062481, 2.4420819],
  [-76.6062992, 2.442092],
  [-76.6063512, 2.4420886],
  [-76.6064005, 2.4420717],
  [-76.6064438, 2.4420425],
  [-76.6064781, 2.4420031],
  [-76.6065011, 2.4419561],
  [-76.6065112, 2.4419046],
  [-76.6065078, 2.4418524],
  [-76.606491, 2.4418027],
  [-76.606462, 2.4417592],
  [-76.6064228, 2.4417247],
  [-76.6063761, 2.4417015],
  [-76.6063249, 2.4416913],
  [-76.6062729, 2.4416948],
  [-76.6062236, 2.4417117],
  [-76.6061803, 2.4417409],
  [-76.606146, 2.4417803],
  [-76.606123, 2.4418273],
];

const PASEO_DEL_BORDE: readonly Coordenada[] = [
  [-76.6061182, 2.4415388],
  [-76.6059333, 2.4420405],
  [-76.6059471, 2.4420658],
  [-76.60645, 2.4422332],
  [-76.606514, 2.4422005],
  [-76.6066917, 2.4417489],
  [-76.6066596, 2.4416773],
  [-76.6061739, 2.4415097],
  [-76.6061182, 2.4415388],
];

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);

/**
 * Las ocho sendas. Las que van una frente a otra no quedan en la misma línea: se midieron una por una
 * en el plano de 2022.
 */
const SENDAS = {
  N: { rumbo: 22, corrida: -1.09 },
  NE: { rumbo: 68, corrida: -3.82 },
  E: { rumbo: 111.5, corrida: -4.25 },
  SE: { rumbo: 154.9, corrida: -2.38 },
  S: { rumbo: 199.7, corrida: 0.83 },
  SO: { rumbo: 241.6, corrida: 3.48 },
  O: { rumbo: 289.1, corrida: 4.35 },
  NO: { rumbo: 333.5, corrida: 2.54 },
} as const;
type Senda = keyof typeof SENDAS;

/** Un punto de la senda: metros desde el centro del parque y metros a la derecha del eje. */
function enSenda(senda: Senda, avance: number, aLaDerecha = 0): Coordenada {
  const { rumbo, corrida } = SENDAS[senda];
  const angulo = (rumbo * Math.PI) / 180;
  const [x, z] = [Math.sin(angulo), -Math.cos(angulo)];
  const lado = corrida + aLaDerecha;
  return aCoordenada({ x: x * avance - z * lado, z: z * avance + x * lado });
}

const DIBUJO_DE_SENDA = Object.fromEntries(
  Object.keys(SENDAS).map((senda) => [
    senda,
    { cual: 'senda', eje: [0, 1].map((avance) => enSenda(senda as Senda, avance)) },
  ]),
);
const DIBUJO_DE_CAMINO: Readonly<Record<string, DibujoPuesto>> = {
  ...DIBUJO_DE_SENDA,
  circular: { cual: 'senda', eje: CAMINO_CIRCULAR },
  borde: { cual: 'senda-del-borde', eje: PASEO_DEL_BORDE },
};

export const anillo = losas.map((losa) => ({ ...losa, dibujo: LOSA }));

interface Pieza {
  readonly id: string;
  readonly tipo: keyof typeof PISOS;
  /** El que sigue el dibujo de sus losetas. */
  readonly camino?: string;
  readonly contorno: readonly Coordenada[];
  readonly huecos?: readonly (readonly Coordenada[])[];
}

const BORDILLO = { color: 0x8a7876, dibujo: { cual: 'moldura' } } as const;
const CESPED = {
  superficie: 'pasto',
  nivel: 0.25,
  color: 0x6b7653,
  dibujo: { cual: 'cesped-pelado' },
} as const;

/** Alturas leídas a ojo en fotos de 2012 a 2022; colores, en fotos de diciembre de 2026. */
export const PISOS = {
  'bordillo-isla': { superficie: 'piedra', nivel: 0.26, ...BORDILLO },
  isla: { superficie: 'piedra', nivel: 0.26, color: 0xd9cdbe },
  /** Sirve de asiento. */
  bordillo: { superficie: 'piedra', nivel: 0.35, ...BORDILLO },
  cinta: { superficie: 'piedra', nivel: 0.2, color: 0x8a857c },
  jardinera: CESPED,
  'jardinera-interior': CESPED,
  adoquin: { superficie: 'piedra', color: 0xc8baa9, dibujo: { cual: 'ladrillito' } },
  loseta: { superficie: 'piedra', color: 0x757370 },
} as const satisfies Record<string, Pick<Suelo, 'superficie' | 'nivel' | 'color' | 'dibujo'>>;

/**
 * El tablero de círculos donde una senda cruza el paseo del borde. Se vio en una foto de 2026, en un
 * solo cruce; en los otros tres es estimado.
 */
const tableros = (
  [
    ['N', 33.45],
    ['E', 32.65],
    ['S', 32.95],
    ['O', 34.45],
  ] as const
).map(([senda, centro]): Suelo => {
  const [cerca, lejos] = [centro - LARGO_TABLERO / 2, centro + LARGO_TABLERO / 2];
  const lado = ANCHO_SENDA / 2;
  return {
    id: `parque-tablero-${senda}`,
    ...PISOS.loseta,
    contorno: [
      enSenda(senda, cerca, -lado),
      enSenda(senda, cerca, lado),
      enSenda(senda, lejos, lado),
      enSenda(senda, lejos, -lado),
    ],
    dibujo: { cual: 'tablero', eje: [enSenda(senda, cerca), enSenda(senda, lejos)] },
  };
});

/** La tierra pelada al pie de cada tronco. El borde irregular es estimado. */
const piesDeArboles = arboles.map(({ id, en, radioTronco }): Suelo => {
  const azar = crearAzar(1, 'pie-de-arbol', id);
  const pie = aMetros(en);
  const LADOS = 9;
  return {
    id: `pie-${id}`,
    superficie: 'tierra',
    nivel: CESPED.nivel,
    color: TIERRA,
    contorno: Array.from({ length: LADOS }, (_, i) => {
      const angulo = (i / LADOS) * Math.PI * 2;
      // La base del tronco se abre: por debajo de 1,45 no se vería la tierra.
      const radio = radioTronco * 1.45 + 0.15 + azar() * 0.45;
      return aCoordenada({
        x: pie.x + Math.cos(angulo) * radio,
        z: pie.z + Math.sin(angulo) * radio,
      });
    }),
  };
});

/** Lo que hay dentro del parque: jardineras, bordillos, caminos, tableros y plazoleta. */
export const trazado: readonly Suelo[] = [
  ...(piezas as unknown as readonly Pieza[]).map(({ tipo, camino, ...forma }) => ({
    ...forma,
    ...PISOS[tipo],
    ...(camino ? { dibujo: DIBUJO_DE_CAMINO[camino] } : {}),
  })),
  ...tableros,
  ...piesDeArboles,
];

export const jardineras = trazado.filter(({ dibujo }) => dibujo?.cual === 'cesped-pelado');

/** Caminos que OpenStreetMap no trae como piso. Los tapa el trazado; sirven para que la gente pase. */
export const caminos: readonly Via[] = [
  {
    id: 'parque-camino-circular',
    superficie: 'piedra',
    ancho: 4,
    trazado: CAMINO_CIRCULAR,
  },
  {
    id: 'parque-paseo-del-borde',
    superficie: 'piedra',
    ancho: LARGO_TABLERO,
    trazado: PASEO_DEL_BORDE,
  },
];
