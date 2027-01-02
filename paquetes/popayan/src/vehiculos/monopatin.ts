import type { Medida, ModeloDeVehiculo, Pieza, PiezasDeVehiculo } from '@popatown/core';
import { caja, vara } from '../objetos/formas.ts';
import {
  aLosLados,
  alFrente,
  casco,
  cilindro,
  FRENO,
  LLANTA,
  LUZ,
  NEGRO,
  PINTADO,
  pegado,
  radios,
  torneado,
  varas,
} from './formas.ts';

const GRAFITO = 0x34383c;
const METAL = 0x8f9498;
const RADIO = 0.1;
const EJES = [-0.45, 0.45] as const;
const MANUBRIO = { y: 1.08, z: 0.33, medio: 0.23 };
/** De la llanta de adelante al manubrio. */
const INCLINACION = Math.atan2(EJES[1] - MANUBRIO.z, MANUBRIO.y - RADIO);

const rueda: readonly Pieza[] = [
  torneado(
    [0, 0, 0],
    [
      [-0.027, 0.062],
      [-0.024, 0.085],
      [-0.012, RADIO],
      [0.012, RADIO],
      [0.024, 0.085],
      [0.027, 0.062],
    ],
    14,
    LLANTA,
  ),
  cilindro([0, 0, 0], 0.064, 0.055, 12, GRAFITO),
  ...[-0.031, 0.031].flatMap((x) => radios([x, 0, 0], 0.062, 0.007, 5, METAL)),
  cilindro([0, 0, 0], 0.018, 0.07, 6, METAL),
];

/** Una lámina curva encima de una llanta. */
const guardabarros = (z: number, desde: number, hasta: number): Pieza =>
  pegado(
    Array.from({ length: 6 }, (_, i): Medida[] => {
      const angulo = (desde + ((hasta - desde) * i) / 5) * Math.PI * 2;
      const [y, w] = [Math.sin(angulo) * 0.118, Math.cos(angulo) * 0.118];
      return [-0.034, 0, 0.034].map((x) => [x, RADIO + y - (x ? 0.008 : 0), z + w]);
    }),
    NEGRO,
  );

/** Lo que voltea: el tubo, el manubrio, la luz y la llanta de adelante. */
const direccion = (fino: boolean) => {
  const { y, z, medio } = MANUBRIO;
  return {
    fijas: [
      vara(
        [
          [0, 0.17, 0.44],
          [0, y, z],
        ],
        0.022,
        GRAFITO,
        fino ? 9 : 4,
      ),
      vara(
        [
          [-medio, y, z],
          [medio, y, z],
        ],
        0.013,
        fino ? GRAFITO : METAL,
        fino ? 6 : 3,
      ),
      ...(fino
        ? [
            // La horquilla, el collar donde se dobla y los puños.
            ...varas(
              [
                [0.037, RADIO, EJES[1]],
                [0.037, 0.2, 0.438],
              ],
              0.011,
              METAL,
              5,
            ),
            caja([0, 0.215, 0.437], [0.1, 0.035, 0.05], GRAFITO),
            vara(
              [
                [0, 0.28, 0.428],
                [0, 0.34, 0.421],
              ],
              0.03,
              NEGRO,
              8,
            ),
            ...varas(
              [
                [medio - 0.11, y, z],
                [medio + 0.01, y, z],
              ],
              0.019,
              NEGRO,
              8,
            ),
            // El freno a la izquierda, el acelerador y la pantalla.
            vara(
              [
                [medio - 0.13, y + 0.002, z + 0.018],
                [medio - 0.08, y - 0.004, z + 0.045],
                [medio, y - 0.008, z + 0.04],
              ],
              0.006,
              METAL,
              4,
            ),
            cilindro([-(medio - 0.125), y, z], 0.026, 0.022, 8, NEGRO),
            casco(
              [-0.05, 0.035].map((fondo): Medida[] =>
                [
                  [-0.04, -0.016],
                  [0.04, -0.016],
                  [0.03, 0.022],
                  [-0.03, 0.022],
                ].map(([x = 0, alto = 0]) => [x, y + alto - fondo * 0.3, z + fondo]),
              ),
              NEGRO,
            ),
            // El cable, por delante del tubo.
            vara(
              [
                [medio - 0.13, y - 0.01, z + 0.02],
                [0.05, y - 0.09, z + 0.06],
                [0.02, y - 0.3, z + 0.062],
                [0.018, 0.3, 0.452],
              ],
              0.005,
              NEGRO,
              3,
            ),
            guardabarros(EJES[1], 0.08, 0.45),
          ]
        : []),
    ],
    luces: [
      fino
        ? alFrente(
            [0, y - 0.085, z + 0.035],
            [
              [-0.02, 0.022],
              [0, 0.027],
              [0.008, 0.02],
            ],
            8,
            LUZ,
          )
        : caja([0, y - 0.09, z + 0.035], [0.05, 0.05, 0.03], LUZ),
    ],
  };
};

/** La tabla vista de lado, de atrás hacia adelante: `z`, medio ancho, abajo y arriba. */
const TABLA = [
  [-0.4, 0.045, 0.14, 0.18],
  [-0.34, 0.08, 0.125, 0.185],
  [0.24, 0.085, 0.125, 0.185],
  [0.32, 0.05, 0.14, 0.2],
  [0.405, 0.03, 0.235, 0.3],
] as const;

/** Eléctrico y de pie, como los de alquiler pero sin marca. Parado en su pata. */
const version = (fino: boolean): PiezasDeVehiculo => {
  const suelta = fino ? { fijas: [], luces: [] } : direccion(false);
  return {
    fijas: [
      ...(fino ? [] : EJES.map((eje) => cilindro([0, RADIO, eje], RADIO, 0.045, 8, LLANTA))),
      // La lija, y la franja de un lado que la bordea.
      caja([0, 0.188, -0.05], [0.14, 0.008, 0.56], NEGRO),
      ...suelta.fijas,
      ...(fino
        ? [
            ...aLosLados(0.085, (x) => caja([x, 0.15, -0.05], [0.006, 0.02, 0.5], GRAFITO)),
            guardabarros(EJES[0], 0.16, 0.5),
            // El soporte de la llanta de atrás, y la pata.
            ...aLosLados(0.038, (x) => caja([x, 0.125, -0.41], [0.012, 0.05, 0.13], GRAFITO)),
            vara(
              [
                [0.06, 0.13, -0.1],
                [0.13, 0.012, -0.13],
                [0.16, 0.01, -0.13],
              ],
              0.009,
              METAL,
              5,
            ),
          ]
        : []),
    ],
    pintadas: [
      casco(
        (fino ? TABLA : [TABLA[1], TABLA[2], TABLA[4]]).map(
          ([z, medio, abajo, arriba]): Medida[] => [
            [-medio * 0.8, abajo, z],
            [-medio, (abajo + arriba) / 2, z],
            [-medio * 0.9, arriba, z],
            [medio * 0.9, arriba, z],
            [medio, (abajo + arriba) / 2, z],
            [medio * 0.8, abajo, z],
          ],
        ),
        PINTADO,
      ),
    ],
    luces: suelta.luces,
  };
};

const stop = caja([0, 0.175, -0.56], [0.045, 0.03, 0.012], FRENO);
const cerca = version(true);

export const modeloDeMonopatin: ModeloDeVehiculo = {
  cerca: {
    ...cerca,
    stops: [stop],
    manubrio: {
      pasa: [0, RADIO, EJES[1]],
      inclinacion: INCLINACION,
      ...direccion(true),
    },
    rodaje: {
      radio: RADIO,
      brazos: 5,
      ruedas: EJES.map((z, i) => ({ centro: [0, RADIO, z], dobla: i === 1, piezas: rueda })),
    },
  },
  lejos: { ...version(false), luces: [...version(false).luces, stop] },
  pinturas: [0xa9502f, 0x2f6f7a, 0xd9a441, 0x4d6b3c, 0x34383c],
};
