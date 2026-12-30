import type { Modelo } from '@popatown/core';
import { caja, vara } from './formas.ts';

// Lo que un grupo deja en el piso cuando ensaya: el parlante y los morrales. Sin marca; medidas estimadas.
const PLASTICO = 0x1f2226;
const CONO = 0x3d4248;

/** El frente mira hacia +z. */
const parlante: Modelo = {
  piezas: [
    caja([0, 0.29, 0], [0.32, 0.54, 0.28], PLASTICO),
    caja([0, 0.18, 0.142], [0.23, 0.23, 0.012], CONO),
    caja([0, 0.18, 0.15], [0.1, 0.1, 0.012], PLASTICO),
    caja([0, 0.41, 0.142], [0.15, 0.13, 0.012], CONO),
    caja([0, 0.51, 0.142], [0.12, 0.018, 0.012], 0x5fb4d9),
    vara(
      [
        [-0.1, 0.55, 0],
        [-0.09, 0.61, 0],
        [0.09, 0.61, 0],
        [0.1, 0.55, 0],
      ],
      0.013,
      CONO,
      4,
    ),
  ],
  lejos: [{ desde: 15, piezas: [caja([0, 0.29, 0], [0.32, 0.56, 0.28], PLASTICO)] }],
  solidos: [{ en: [0, 0], radio: 0.24 }],
};

const morral = (x: number, z: number, alto: number, color: number, bolsillo: number) => [
  caja([x, alto / 2, z], [0.3, alto, 0.2], color),
  caja([x, alto * 0.32, z + 0.12], [0.22, alto * 0.5, 0.06], bolsillo),
];
const morrales: Modelo = {
  piezas: [
    ...morral(-0.36, 0.02, 0.4, 0x35557f, 0x2b4568),
    ...morral(0, -0.06, 0.44, 0x25272b, 0x3a3d42),
    ...morral(0.35, 0.05, 0.36, 0x8a3a42, 0x6f2e35),
  ],
  lejos: [
    {
      desde: 15,
      piezas: [
        caja([-0.36, 0.2, 0.02], [0.3, 0.4, 0.22], 0x35557f),
        caja([0, 0.22, -0.06], [0.3, 0.44, 0.22], 0x25272b),
        caja([0.35, 0.18, 0.05], [0.3, 0.36, 0.22], 0x8a3a42),
      ],
    },
  ],
  solidos: [
    { en: [-0.25, 0], radio: 0.28 },
    { en: [0.25, 0], radio: 0.28 },
  ],
};

export const modelosDeBailes = { parlante, 'morrales-en-el-piso': morrales } satisfies Record<
  string,
  Modelo
>;
