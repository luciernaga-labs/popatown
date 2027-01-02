import type { Medida, Pieza } from '../ciudad/contrato.ts';
import type { PiezasDeMontura } from './montura.ts';

const GRAFITO = 0x34383c;
const NEGRO = 0x1d1f21;
const METAL = 0xa9adb0;
const PANTALLA = 0x8fb7ad;

const TUBO_DE_DIRECCION = 0.62;
const MANUBRIO = { y: 1.24, z: -0.74, ancho: 0.24 };

const tabla = (pintura: number): readonly Pieza[] => [
  { forma: 'caja', centro: [0, -0.02, 0.05], medidas: [0.17, 0.05, 1], color: pintura },
  { forma: 'caja', centro: [0, 0.008, 0.05], medidas: [0.14, 0.008, 0.86], color: NEGRO },
  // Las franjas que bordean la lija.
  ...[-0.079, 0.079].map(
    (x): Pieza => ({
      forma: 'caja',
      centro: [x, 0.006, 0.05],
      medidas: [0.008, 0.008, 0.86],
      color: METAL,
    }),
  ),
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

const direccion = (): readonly Pieza[] => [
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
  // La manija del freno, el cable que baja de ella y el timbre.
  tubo(
    [
      enLaDireccion([-0.115, MANUBRIO.y, MANUBRIO.z - 0.02]),
      enLaDireccion([-0.15, MANUBRIO.y - 0.004, MANUBRIO.z - 0.05]),
      enLaDireccion([-MANUBRIO.ancho, MANUBRIO.y - 0.008, MANUBRIO.z - 0.04]),
    ],
    0.007,
    METAL,
  ),
  tubo(
    [
      enLaDireccion([-0.11, MANUBRIO.y, MANUBRIO.z - 0.025]),
      enLaDireccion([-0.05, MANUBRIO.y - 0.05, MANUBRIO.z - 0.07]),
      enLaDireccion([-0.012, MANUBRIO.y - 0.3, MANUBRIO.z - 0.02]),
    ],
    0.004,
    NEGRO,
  ),
  {
    forma: 'caja',
    centro: enLaDireccion([0.085, MANUBRIO.y + 0.022, MANUBRIO.z]),
    medidas: [0.034, 0.022, 0.034],
    tapa: [0.022, 0.022],
    color: METAL,
  },
  // El guardabarros y el collar donde se dobla el tubo.
  { forma: 'caja', centro: [0, 0.062, -0.03], medidas: [0.065, 0.012, 0.17], color: GRAFITO },
  { forma: 'caja', centro: [0, 0.2, -0.018], medidas: [0.075, 0.05, 0.075], color: NEGRO },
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
    medidas: [0.042, 0.004, 0.026],
    color: PANTALLA,
  },
];

const tubo = (puntos: readonly Medida[], radio: number, color: number): Pieza => ({
  forma: 'tubo',
  puntos: puntos.map((punto) => [punto, radio] as const),
  lados: 5,
  color,
});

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
