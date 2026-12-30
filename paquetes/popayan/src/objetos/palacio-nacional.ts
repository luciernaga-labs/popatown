import type { Medida, Modelo, Objeto, Pieza } from '@popatown/core';
import { HIERRO } from '../fachadas/colores.ts';
import {
  ENTRE_PILARES,
  pilares,
  SITIO_DE_LA_ESTATUA,
  SITIO_DEL_ASTA,
} from '../suelo/palacio-nacional.ts';

// Lo que está en la plazoleta alta del Palacio Nacional. Se vio en fotos de Mapillary (ejegg, 08-02-2020). Las
// medidas son estimadas. El pedestal y la postura de la estatua salen de dos fotos que no se publican.

const SILLAR = 0x837b6f;
const PEDESTAL = 0x93614b;
const BRONCE = 0x4a4f45;
const TONOS = { arriba: 0x6c756a, abajo: 0x2c302a };

/** Remata el pilar en punta, como una capucha. */
const capucha: Pieza = {
  forma: 'torno',
  pie: [0, 0, 0],
  perfil: [
    [0.56, 0],
    [0.56, 0.1],
    [0.36, 0.3],
    [0, 0.42],
  ],
  lados: 4,
  color: SILLAR,
};

/** Metros del tope del pilar al del muro. */
const BAJA = 0.5;
const LIBRE = ENTRE_PILARES - 0.6;
const barrote = (lado: number): Pieza => ({
  forma: 'tubo',
  puntos: [
    [[lado, -BAJA, 0], 0.014],
    [[lado, 0.05, 0], 0.014],
  ],
  lados: 3,
  color: HIERRO,
});
/** La reja que va hasta el pilar de la derecha. */
const reja: readonly Pieza[] = [
  ...[-0.38, -0.02].map(
    (alto): Pieza => ({
      forma: 'caja',
      centro: [ENTRE_PILARES / 2, alto, 0],
      medidas: [LIBRE + 0.1, 0.035, 0.035],
      color: HIERRO,
    }),
  ),
  ...Array.from({ length: 13 }, (_, i) =>
    barrote(ENTRE_PILARES / 2 + (i / 12 - 0.5) * (LIBRE - 0.1)),
  ),
];

const ALTO_DEL_PEDESTAL = 2.1;
const miembro = (color: number, ...puntos: readonly (readonly [Medida, number])[]): Pieza => ({
  forma: 'tubo',
  puntos: puntos.map(([[x, y, z], radio]) => [[x, y + ALTO_DEL_PEDESTAL, z], radio] as const),
  lados: 7,
  redondo: true,
  color,
  tonos: TONOS,
});

const estatua: Modelo = {
  piezas: [
    {
      forma: 'caja',
      centro: [0, 0.15, 0],
      medidas: [1.9, 0.3, 1.9],
      color: SILLAR,
    },
    {
      forma: 'caja',
      centro: [0, 1.12, 0],
      medidas: [1.35, 1.64, 1.35],
      tapa: [0.95, 0.95],
      color: PEDESTAL,
    },
    {
      forma: 'caja',
      centro: [0, 2.02, 0],
      medidas: [1.05, 0.16, 1.05],
      color: PEDESTAL,
    },
    // Las piernas, la casaca, la cabeza y los brazos.
    miembro(BRONCE, [[-0.14, 0.06, 0.08], 0.11], [[-0.12, 0.5, 0.03], 0.1], [[-0.1, 1, 0], 0.14]),
    miembro(BRONCE, [[0.15, 0.06, -0.05], 0.11], [[0.13, 0.5, 0], 0.1], [[0.1, 1, 0], 0.14]),
    miembro(
      BRONCE,
      [[0, 0.78, 0], 0.28],
      [[0, 1.12, 0], 0.22],
      [[0, 1.5, 0.02], 0.27],
      [[0, 1.68, 0], 0.13],
    ),
    miembro(BRONCE, [[0, 1.84, 0.02], 0.13], [[0, 1.96, 0.02], 0.12]),
    miembro(
      BRONCE,
      [[-0.28, 1.55, 0], 0.09],
      [[-0.4, 1.2, 0.05], 0.08],
      [[-0.3, 0.95, 0.24], 0.06],
    ),
    miembro(BRONCE, [[0.28, 1.55, 0], 0.09], [[0.42, 1.22, 0], 0.08], [[0.4, 0.88, 0.1], 0.06]),
  ],
  solidos: [{ en: [0, 0], radio: 0.95 }],
};

const asta: Modelo = {
  piezas: [
    { forma: 'caja', centro: [0, 0.2, 0], medidas: [0.9, 0.4, 0.9], color: SILLAR },
    {
      forma: 'torno',
      pie: [0, 0.4, 0],
      perfil: [
        [0.09, 0],
        [0.07, 5],
        [0.04, 11],
        [0.09, 11.05],
        [0, 11.2],
      ],
      lados: 6,
      color: HIERRO,
    },
  ],
  solidos: [{ en: [0, 0], radio: 0.45 }],
};

export const modelosDelPalacio: Readonly<Record<string, Modelo>> = {
  'pilar-del-palacio': { piezas: [capucha] },
  'reja-del-palacio': { piezas: [capucha, ...reja] },
  'estatua-de-obando': estatua,
  'asta-del-palacio': asta,
};

/** La reja sale hacia la derecha de quien mira el frente: aquí se la ve desde adentro. La calle 3 va a 107°. */
const GIROS = { oriente: 197, sur: 287, occidente: 17 } as const;

export const objetosDelPalacio: readonly Objeto[] = [
  ...pilares.map(
    ({ en, reja }, i): Objeto => ({
      id: `palacio-capucha-${i + 1}`,
      modelo: reja ? 'reja-del-palacio' : 'pilar-del-palacio',
      en,
      giro: reja ? GIROS[reja] : GIROS.oriente,
    }),
  ),
  // De frente a las gradas de la esquina.
  { id: 'estatua-de-obando', modelo: 'estatua-de-obando', en: SITIO_DE_LA_ESTATUA, giro: 287 },
  { id: 'asta-del-palacio', modelo: 'asta-del-palacio', en: SITIO_DEL_ASTA },
];
