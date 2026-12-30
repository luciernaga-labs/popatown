import type { Modelo, Pieza } from '@popatown/core';
import { caja, sombrilla, torno, vara } from './formas.ts';

/**
 * El puesto de chuzos. Un texto de 2024 cuenta que hay; la forma, las medidas y los colores son
 * estimados. El frente, hacia +z, es donde se paran los clientes.
 */
const LAMINA = 0x5c6063;
const TIZNE = 0x2b2a29;
const PALO = 0xc9a673;
const CARNE = 0x7a3f24;
const DORADA = 0x9c5a2c;
const CHORIZO = 0x8e2f22;
const CEBOLLA = 0xe3d3b0;
const PIMENTON = 0x5f8a3a;
const CREMA = 0xefe9da;
const OCRE = 0xb58d58;

/** Metros del piso a la brasa y a los chuzos. */
export const ALTO_BRASA = 0.82;
const PARRILLA = 0.9;
const CUANTOS = 10;

const bocados = [
  [CARNE, CEBOLLA, DORADA],
  [CHORIZO, PIMENTON, CARNE],
] as const;
/** Acostado de adelante hacia atrás, con el palo hacia quien vende. */
const chuzo = (i: number): Pieza[] => {
  const x = -0.36 + (i * 0.72) / (CUANTOS - 1);
  return [
    caja([x, PARRILLA, -0.05], [0.008, 0.008, 0.46], PALO),
    ...(bocados[i % 2] ?? []).map((color, j) =>
      caja([x, PARRILLA + 0.004, -0.09 + j * 0.095], [0.042, 0.036, 0.08], color),
    ),
  ];
};

const asador: Modelo = {
  piezas: [
    // La bandeja: fondo y cuatro lados, abierta por encima.
    caja([0, 0.7, 0], [0.9, 0.02, 0.45], LAMINA),
    ...[-0.215, 0.215].map((z) => caja([0, 0.79, z], [0.9, 0.17, 0.02], LAMINA)),
    ...[-0.44, 0.44].map((x) => caja([x, 0.79, 0], [0.02, 0.17, 0.41], LAMINA)),
    ...[-0.4, 0.4].flatMap((x) =>
      [-0.18, 0.18].map((z) => caja([x, 0.345, z], [0.035, 0.69, 0.035], TIZNE)),
    ),
    // La repisa del carbón.
    caja([0, 0.24, 0], [0.84, 0.02, 0.4], TIZNE),
    caja([-0.16, 0.34, 0], [0.34, 0.18, 0.28], 0xb9ad93),
    ...[-0.12, 0.1].map((z) => caja([0, 0.88, z], [0.88, 0.01, 0.012], TIZNE)),
    ...Array.from({ length: CUANTOS }, (_, i) => chuzo(i)).flat(),
    // La pinza, apoyada en el borde.
    ...[0.415, 0.435].map((x) => caja([x, 0.892, -0.12], [0.008, 0.012, 0.26], 0xb7bcbe)),
  ],
  lejos: [
    {
      desde: 15,
      piezas: [
        caja([0, 0.785, 0], [0.9, 0.19, 0.45], LAMINA),
        ...[-0.4, 0.4].map((x) => caja([x, 0.345, 0], [0.035, 0.69, 0.36], TIZNE)),
        caja([0, 0.24, 0], [0.84, 0.2, 0.4], TIZNE),
        caja([0, 0.9, 0], [0.76, 0.04, 0.27], CARNE),
      ],
    },
    { desde: 60, piezas: [caja([0, 0.55, 0], [0.9, 0.72, 0.45], LAMINA)] },
  ],
  solidos: [-0.22, 0.22].map((x) => ({ en: [x, 0], radio: 0.34 })),
};

/** Va aparte del asador porque de noche brilla ella sola. */
const brasa: Modelo = {
  piezas: [
    caja([0, ALTO_BRASA - 0.035, 0], [0.84, 0.05, 0.39], 0xb8380f),
    ...Array.from({ length: 14 }, (_, i) =>
      caja(
        [-0.36 + (i % 7) * 0.12, ALTO_BRASA - 0.005, i < 7 ? -0.1 : 0.08],
        [0.07, 0.03, 0.09],
        i % 3 === 0 ? 0x3a2a24 : 0xe8641c,
      ),
    ),
  ],
  lejos: [{ desde: 15, piezas: [caja([0, ALTO_BRASA + 0.065, 0], [0.84, 0.01, 0.39], 0xd9531a)] }],
  brillo: 0.45,
};

const tela = [OCRE, CREMA];
const mesa: Modelo = {
  piezas: [
    caja([0, 0.72, 0], [0.6, 0.03, 0.6], CREMA),
    // Patas en tijera, como las de una mesa plegable.
    ...[-0.26, 0.26].flatMap((x) =>
      [-1, 1].map((lado) =>
        vara(
          [
            [x, 0, 0.26 * lado],
            [x, 0.7, -0.24 * lado],
          ],
          0.014,
          LAMINA,
          4,
        ),
      ),
    ),
    // Arepas, salsas y servilletas.
    ...[0, 1, 2].map((i) =>
      torno(
        [-0.15, 0.735 + i * 0.025, 0.1],
        [
          [0.075, 0],
          [0.075, 0.02],
          [0, 0.022],
        ],
        8,
        i % 2 === 0 ? 0xead9a8 : 0xd8c088,
      ),
    ),
    ...[0xb3271e, 0xe2b32c, 0x6b8f3c].map((color, i) =>
      torno(
        [0.02 + i * 0.09, 0.735, -0.18],
        [
          [0.028, 0],
          [0.028, 0.13],
          [0.008, 0.18],
        ],
        6,
        color,
      ),
    ),
    caja([0.18, 0.765, 0.12], [0.13, 0.06, 0.13], 0xf6f4ee),
    vara(
      [
        [0, 0, 0],
        [0, 2.38, 0],
      ],
      0.018,
      0xa9afb2,
      4,
    ),
    ...sombrilla({
      en: [0, 2.4, 0],
      radio: 1.05,
      caida: 0.36,
      faldon: 0.07,
      gajos: 8,
      colores: tela,
    }),
  ],
  lejos: [
    {
      desde: 15,
      piezas: [
        caja([0, 0.72, 0], [0.6, 0.04, 0.6], CREMA),
        caja([0, 0.36, 0], [0.5, 0.68, 0.04], LAMINA),
        caja([0, 0.79, 0], [0.4, 0.1, 0.36], 0xd8c088),
        ...sombrilla({ en: [0, 2.4, 0], radio: 1.05, caida: 0.4, gajos: 8, colores: tela }),
      ],
    },
    {
      desde: 60,
      piezas: [
        caja([0, 0.45, 0], [0.55, 0.7, 0.5], CREMA),
        ...sombrilla({ en: [0, 2.4, 0], radio: 1.05, caida: 0.4, gajos: 4, colores: tela }),
      ],
    },
  ],
  solidos: [{ en: [0, 0], radio: 0.4 }],
};

export const modelosDeChuzos = {
  'asador-chuzos': asador,
  'brasa-chuzos': brasa,
  'mesa-chuzos': mesa,
} satisfies Record<string, Modelo>;
