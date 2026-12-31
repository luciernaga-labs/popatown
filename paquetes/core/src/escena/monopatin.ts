import type { Medida, Pieza } from '../ciudad/contrato.ts';
import type { PiezasDeMontura } from './montura.ts';

const GRAFITO = 0x34383c;
const NEGRO = 0x1d1f21;
const METAL = 0xa9adb0;

const TUBO_DE_DIRECCION = 0.62;
const MANUBRIO = { y: 1.24, z: -0.74, ancho: 0.24 };

const tabla = (pintura: number): readonly Pieza[] => [
  { forma: 'caja', centro: [0, -0.02, 0.05], medidas: [0.17, 0.05, 1], color: pintura },
  { forma: 'caja', centro: [0, 0.008, 0.05], medidas: [0.14, 0.008, 0.86], color: NEGRO },
  // El cuello, de la tabla al tubo de la dirección.
  {
    forma: 'tubo',
    puntos: [
      [[0, -0.02, -0.42], 0.035],
      [[0, 0.1, -TUBO_DE_DIRECCION + 0.02], 0.032],
    ],
    lados: 8,
    color: pintura,
  },
  rueda(0.62),
];

const direccion = (pintura: number): readonly Pieza[] => [
  {
    forma: 'tubo',
    puntos: [
      [[0, -0.02, 0], 0.03],
      [[0, MANUBRIO.y, MANUBRIO.z + TUBO_DE_DIRECCION], 0.021],
    ],
    lados: 8,
    color: GRAFITO,
  },
  rueda(-0.03),
  {
    forma: 'tubo',
    puntos: [
      [enLaDireccion([-MANUBRIO.ancho, MANUBRIO.y, MANUBRIO.z + 0.02]), 0.013],
      [enLaDireccion([-0.1, MANUBRIO.y, MANUBRIO.z]), 0.013],
      [enLaDireccion([0.1, MANUBRIO.y, MANUBRIO.z]), 0.013],
      [enLaDireccion([MANUBRIO.ancho, MANUBRIO.y, MANUBRIO.z + 0.02]), 0.013],
    ],
    lados: 8,
    color: METAL,
  },
  {
    forma: 'caja',
    centro: enLaDireccion([0, MANUBRIO.y + 0.012, MANUBRIO.z + 0.005]),
    medidas: [0.075, 0.03, 0.055],
    tapa: [0.06, 0.045],
    color: NEGRO,
  },
  {
    forma: 'caja',
    centro: enLaDireccion([0, MANUBRIO.y + 0.029, MANUBRIO.z + 0.005]),
    medidas: [0.035, 0.004, 0.022],
    color: pintura,
  },
];

function enLaDireccion([x, y, z]: Medida): Medida {
  return [x, y, z + TUBO_DE_DIRECCION];
}

function rueda(z: number): Pieza {
  return {
    forma: 'tubo',
    puntos: [
      [[-0.024, -0.05, z], 0.01],
      [[-0.022, -0.05, z], 0.095],
      [[0.022, -0.05, z], 0.095],
      [[0.024, -0.05, z], 0.01],
    ],
    lados: 16,
    color: NEGRO,
  };
}

export const MONOPATIN: PiezasDeMontura = {
  fijas: tabla,
  doblan: direccion,
  alTubo: TUBO_DE_DIRECCION,
  manubrio: MANUBRIO,
  puno: 0.185,
};
