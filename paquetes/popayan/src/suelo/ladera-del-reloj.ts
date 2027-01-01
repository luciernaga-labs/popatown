import { engrosar, type Suelo, type Via } from '@popatown/core';
import {
  AGUA,
  CESPED,
  camino,
  coordenada,
  type Escalera,
  escalera,
  type Metros,
  orillas,
  zona,
} from './humilladero.ts';

// La ladera entre las carreras 8 y 7, donde está el Reloj de Sol, y el río Molino de un puente al otro. Los
// senderos, los parqueaderos, los prados y el curso del río salen de OpenStreetMap; las alturas del agua, los
// anchos y cuántas gradas hay son estimados. Todo va en metros desde el parque: x al oriente, z al sur.

/** A ras de la calzada de sus entradas. */
const parqueadero = (id: string, contorno: readonly Metros[]) =>
  zona(`parqueadero-${id}`, 'calzada', contorno, { nivel: -0.15 });

/** El agua baja entre los puentes con dos caídas, que quedan escondidas en el bosque. */
export const TRAMOS: readonly { readonly eje: readonly Metros[]; readonly cota: number }[] = [
  {
    eje: [
      [44.9, -307.3],
      [42.4, -308.1],
      [28, -307.6],
      [9.9, -309.4],
    ],
    cota: -9.2,
  },
  {
    eje: [
      [9.9, -309.4],
      [-14, -316.4],
      [-38.1, -325.4],
      [-40.5, -326.2],
    ],
    cota: -10.3,
  },
  {
    eje: [
      [-50.8, -329.8],
      [-53.2, -330.6],
      [-61.8, -334.1],
      [-96, -341.6],
      [-120, -346.8],
      [-133.2, -349.6],
      [-137.2, -351],
    ],
    cota: -11.2,
  },
];
export const ANCHO_AL_OCCIDENTE = 5.4;

/** Al occidente de la carrera 8, la calle 2 empieza con unas gradas. */
export const GRADAS_DE_LA_CALLE_2: Escalera = {
  desde: [-75.6, -261.7],
  hasta: [-81.2, -263.8],
  // De muro a muro.
  ancho: 10.4,
  alturas: [-8.4, -8.8],
  gradas: 3,
};

/** Donde está el Reloj de Sol, según OpenStreetMap. */
export const SITIO_DEL_RELOJ: Metros = [50, -255];
export const JARDIN_DEL_RELOJ: readonly Metros[] = [
  [44, -250.6],
  [59.5, -245.2],
  [50.6, -271],
];
const LADRILLO = 0x9c5a44;
const CONCRETO = 0xb3aea3;

const circulo = ([x, z]: Metros, radio: number): Metros[] =>
  Array.from({ length: 20 }, (_, i) => {
    const angulo = (i / 20) * Math.PI * 2;
    return [x + Math.cos(angulo) * radio, z + Math.sin(angulo) * radio];
  });

/** Un muro o un borde delgado que sigue una línea. */
const borde = (id: string, eje: readonly Metros[], ancho: number, resto: Partial<Suelo>) =>
  engrosar([eje.map(([x, z]) => ({ x, z }))], ancho, 'rectas').map((anillo, i) =>
    zona(
      `${id}-${i + 1}`,
      'piedra',
      anillo.map(({ x, z }): Metros => [x, z]),
      resto,
    ),
  );

const jardinDelReloj: readonly Suelo[] = [
  // Aquí el andén de la carrera 7 es ancho y de concreto claro.
  zona(
    'anden-del-reloj',
    'anden',
    [
      [36, -248.3],
      [40.6, -249.8],
      [47.2, -272.6],
      [43, -274],
    ],
    { color: 0xa9a499 },
  ),
  // La franja donde se parquean las motos, entre el andén y el jardín.
  zona(
    'franja-del-reloj',
    'piedra',
    [
      [40.6, -249.8],
      [44, -250.6],
      [50.6, -271],
      [47.2, -272.6],
    ],
    {
      color: 0x8d877a,
      dibujo: { cual: 'empedrado', eje: [coordenada([41, -250]), coordenada([48, -272])] },
    },
  ),
  zona('jardin-del-reloj', 'pasto', JARDIN_DEL_RELOJ, { nivel: 0.1, ...CESPED }),
  // Lado por lado: el contorno cerrado taparía el césped.
  ...JARDIN_DEL_RELOJ.flatMap((esquina, i) =>
    borde(
      `borde-del-jardin-${i + 1}`,
      [esquina, JARDIN_DEL_RELOJ[(i + 1) % JARDIN_DEL_RELOJ.length] ?? esquina],
      0.3,
      { nivel: 0.24, color: 0x9a968c },
    ),
  ),
  zona('disco-del-reloj', 'piedra', circulo(SITIO_DEL_RELOJ, 1.95), {
    nivel: 0.2,
    color: CONCRETO,
  }),
  zona('ladrillos-del-reloj', 'piedra', circulo(SITIO_DEL_RELOJ, 1.75), {
    nivel: 0.22,
    color: LADRILLO,
    dibujo: { cual: 'ladrillito', eje: [coordenada([48, -255]), coordenada([52, -255])] },
  }),
];

const CARRERA_8 = 'via-39649708';

/**
 * Donde la calle 2 deja de ser de carros: el piso va de muro a muro y se parte debajo de las gradas. Lo de arriba es el
 * andén de la carrera 8, que pasa derecho y llega al muro blanco: lleva su misma losa.
 */
export function rellanoDeLaCalle2(vias: readonly Via[]): Suelo[] {
  const carrera8 = vias.find(({ id }) => id === CARRERA_8);
  if (!carrera8) throw new Error(`Falta ${CARRERA_8}`);
  const alNorte: Metros = [-78.7, -259.5];
  const alSur: Metros = [-76.5, -268];
  return [
    zona('rellano-de-la-calle-2', 'anden', [alNorte, [-84.4, -261.6], [-83.6, -270], alSur]),
    zona(
      'anden-del-muro-de-la-calle-2',
      'anden',
      [
        [-73.2, -257.5],
        alNorte,
        alSur,
        [-74.4, -267.4],
        [-64.6, -289.8],
        [-62.9, -289.6],
        [-71, -264],
      ],
      { dibujo: { cual: 'losa', eje: carrera8.trazado } },
    ),
  ];
}

export const suelosDeLaLadera: readonly Suelo[] = [
  ...jardinDelReloj,
  // El lote que queda detrás del muro blanco, antes del edificio Portal El Molino.
  zona(
    'lote-de-la-calle-2',
    'pasto',
    [
      [-74.4, -267.4],
      [-64.4, -289.6],
      [-76.6, -294.6],
      [-87.6, -299.4],
      [-85.6, -272],
    ],
    CESPED,
  ),
  ...borde(
    'muro-de-la-calle-2',
    [
      [-86, -272],
      [-74.2, -267.3],
      [-64.3, -289.8],
    ],
    0.36,
    { cota: -6.1, color: 0xf1efe9 },
  ),
  // Junto a la carrera 8, en un hueco entre las casas.
  parqueadero('de-la-carrera-8', [
    [-55, -230],
    [-59, -217],
    [-61, -209],
    [-65.3, -191.8],
    [-55.6, -188.8],
    [-54.2, -194],
    [-49.2, -213],
    [-44.5, -228],
  ]),
  ...camino(
    'reloj',
    [
      [51, -279.5],
      [67, -241],
    ],
    2,
  ),
  // Su bordillo de cemento.
  ...[-1, 1].flatMap((lado) =>
    borde(
      `borde-del-sendero-${lado < 0 ? 'occidente' : 'oriente'}`,
      [
        [52.4 + lado * 1.05, -276 + lado * 0.44],
        [65.9 + lado * 1.05, -243.6 + lado * 0.44],
      ],
      0.2,
      { nivel: 0.05, color: 0x9a968c },
    ),
  ),
  ...camino(
    'ladera',
    [
      [39.6, -280],
      [-12, -276.6],
      [-42, -259],
    ],
    1.6,
  ),
  ...escalera('gradas-de-la-calle-2', GRADAS_DE_LA_CALLE_2),
  ...TRAMOS.map(({ eje, cota }, i) =>
    zona(`rio-molino-${i + 2}`, 'agua', orillas(eje, ANCHO_AL_OCCIDENTE), { cota, color: AGUA }),
  ),
];
