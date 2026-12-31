import type { ModeloDeVehiculo, Pieza, PiezasDeVehiculo } from '@popatown/core';
import { caja, vara } from '../objetos/formas.ts';
import { cilindro, FRENO, LLANTA, LUZ, NEGRO, PINTADO, redondel } from './formas.ts';

const GRAFITO = 0x34383c;
const METAL = 0xa9adb0;
const EJES = [-0.45, 0.45] as const;
const MANUBRIO = { y: 1.08, z: 0.33, medio: 0.23 };

/** Eléctrico y de pie, como los de alquiler pero sin marca. Parado en su pata. */
const version = (fino: boolean): PiezasDeVehiculo => {
  const { y, z, medio } = MANUBRIO;
  const lados = fino ? 14 : 8;
  return {
    fijas: [
      ...EJES.flatMap((eje): Pieza[] => [
        cilindro([0, 0.1, eje], 0.1, 0.045, lados, LLANTA),
        ...(fino ? [-0.026, 0.026].map((x) => redondel([x, 0.1, eje], 0.055, METAL)) : []),
      ]),
      caja([0, 0.19, -0.06], [0.15, 0.01, 0.6], NEGRO),
      // El tubo de la dirección, el manubrio y sus puños.
      vara(
        [
          [0, 0.13, 0.43],
          [0, y, z],
        ],
        0.024,
        GRAFITO,
        fino ? 8 : 4,
      ),
      vara(
        [
          [-medio, y, z],
          [medio, y, z],
        ],
        0.014,
        METAL,
        fino ? 6 : 3,
      ),
      ...(fino
        ? [
            ...[-1, 1].map((lado) =>
              vara(
                [
                  [lado * (medio - 0.1), y, z],
                  [lado * (medio + 0.01), y, z],
                ],
                0.02,
                NEGRO,
                6,
              ),
            ),
            caja([0, y + 0.02, z - 0.01], [0.075, 0.03, 0.06], NEGRO),
            // Los guardabarros y la pata.
            caja([0, 0.215, -0.47], [0.07, 0.012, 0.16], NEGRO),
            caja([0, 0.215, 0.47], [0.07, 0.012, 0.12], NEGRO),
            vara(
              [
                [-0.06, 0.14, -0.1],
                [-0.15, 0.01, -0.14],
              ],
              0.01,
              METAL,
              4,
            ),
          ]
        : []),
    ],
    pintadas: [
      caja([0, 0.155, -0.05], [0.17, 0.06, 0.66], PINTADO),
      vara(
        [
          [0, 0.16, 0.26],
          [0, 0.3, 0.41],
        ],
        0.032,
        PINTADO,
        fino ? 6 : 3,
      ),
    ],
    luces: [
      caja([0, y - 0.09, z + 0.035], [0.05, 0.05, 0.03], LUZ),
      caja([0, 0.2, -0.555], [0.07, 0.03, 0.015], FRENO),
    ],
  };
};

export const modeloDeMonopatin: ModeloDeVehiculo = {
  cerca: version(true),
  lejos: version(false),
  pinturas: [0xa9502f, 0x2f6f7a, 0xd9a441, 0x4d6b3c, 0x34383c],
};
