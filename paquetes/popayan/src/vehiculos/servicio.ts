import type { Medida, ModeloDeVehiculo, Pieza, PiezasDeVehiculo } from '@popatown/core';
import { caja, vara } from '../objetos/formas.ts';
import {
  alFrente,
  type Cabina,
  type Carroceria,
  casa,
  cuerpo,
  deFrente,
  ejeDeLejos,
  enElCostado,
  enLaEsquina,
  faldon,
  junta,
  rueda,
  ruedas,
  vidrios,
} from './carroceria.ts';
import {
  aLosLados,
  FRENO,
  LUZ,
  NEGRO,
  PINTADO,
  PLACA_DE_SERVICIO,
  pegado,
  RIN,
  VIDRIO,
} from './formas.ts';

const BLANCO = 0xefeeea;
const LAMINA = 0xc3c7c9;

/** Un rectángulo de frente. */
const tapa = ([x, y, z]: Medida, [ancho, alto]: readonly [number, number], color: number): Pieza =>
  pegado(
    [y - alto / 2, y + alto / 2].map((sube): Medida[] => [
      [x - ancho / 2, sube, z],
      [x + ancho / 2, sube, z],
    ]),
    color,
  );

/** Los bordes de las ventanas de un costado, de atrás hacia adelante. */
const VENTANAS = [-Infinity, -2.2, -1.2, -0.2, 0.8, 1.9, Infinity]
  .slice(1)
  .map((hasta, i, todas) => [(todas[i - 1] ?? -Infinity) + 0.035, hasta - 0.035] as const);

/** La buseta urbana de unas 20 sillas, con la puerta detrás de la llanta de adelante. */
const buseta: Carroceria = {
  cortes: [
    { z: -3.46, medio: 0.92, abajo: 0.46, arriba: 1.24 },
    { z: -3.3, medio: 1.02, abajo: 0.4, arriba: 1.26 },
    { z: -1, medio: 1.04, abajo: 0.36, arriba: 1.26 },
    { z: 3.1, medio: 1.04, abajo: 0.36, arriba: 1.26 },
    { z: 3.32, medio: 1.0, abajo: 0.36, arriba: 1.24 },
    { z: 3.46, medio: 0.86, abajo: 0.4, arriba: 1.2 },
  ],
  cabina: {
    niveles: [
      { y: 1.2, medio: 1.035, atras: -3.44, adelante: 3.42 },
      { y: 2.24, medio: 0.99, atras: -3.36, adelante: 3.16 },
      { y: 2.6, medio: 0.96, atras: -3.3, adelante: 2.98 },
      { y: 2.76, medio: 0.8, atras: -3.1, adelante: 2.7 },
    ],
    chaflan: { ancho: 0.11, fondo: 0.16 },
    ventanas: VENTANAS,
  },
  ejes: [-1.85, 2.3],
  llanta: 0.4,
};
/** A la derecha de quien maneja: con el frente hacia +z queda en -x. */
const PUERTA = { desde: 1.02, hasta: 1.72, abajo: 0.42, arriba: 2.2 };

/** La trompa y la cola, con lo que mide cada una del centro al borde. */
const PUNTAS = [
  [1, 0.85],
  [-1, 0.91],
] as const;

/** De lejos va sin huecos: la chapa y la franja son dos cajas de esquinas cortadas. */
const DE_LEJOS: { readonly chapa: Cabina; readonly franja: Cabina } = {
  chapa: {
    ...buseta.cabina,
    niveles: [
      { y: 0.42, medio: 1.0, atras: -3.4, adelante: 3.4 },
      buseta.cabina.niveles[0],
      ...buseta.cabina.niveles.slice(1),
    ],
  },
  franja: {
    ...buseta.cabina,
    niveles: [
      { y: 0.38, medio: 1.03, atras: -3.44, adelante: 3.44 },
      { y: 0.66, medio: 1.045, atras: -3.46, adelante: 3.46 },
    ],
  },
};

const espejo = ([x, y, z]: Medida, [ancho, alto, fondo]: Medida, fino: boolean): Pieza =>
  fino ? caja([x, y, z], [ancho, alto, fondo], NEGRO) : tapa([x, y, z], [ancho, alto], NEGRO);

interface Librea {
  /** La máscara de adelante y la culata, si son de otro color. */
  readonly mascara?: number;
  /** La franja de abajo. */
  readonly faldon: number;
  readonly aviso: number;
}

/** Los colores de cada empresa, sin su nombre ni su logo. */
const versionDeBuseta = (
  { mascara, faldon: franja, aviso }: Librea,
  fino: boolean,
): Pick<PiezasDeVehiculo, 'fijas' | 'luces'> => {
  const { cortes, cabina } = buseta;
  const x = -1.062;
  return {
    fijas: [
      ...(fino
        ? [
            cuerpo(buseta, fino, BLANCO),
            casa(cabina, BLANCO),
            ...ruedas(buseta, fino, 6),
            ...faldon(buseta, 0.26, franja),
          ]
        : [
            casa(DE_LEJOS.chapa, BLANCO),
            casa(DE_LEJOS.franja, franja),
            ...buseta.ejes.flatMap((z) => ejeDeLejos(1.06, z, buseta.llanta)),
          ]),
      ...vidrios(cabina, fino, VIDRIO),
      ...PUNTAS.flatMap(([cual, medio]) => [
        ...(mascara === undefined
          ? []
          : [
              alFrente(cortes, cual, [0.66, 1.2], [medio, medio], mascara, 0.8),
              ...enLaEsquina(cortes, cual, [0.66, 1.25], 0.95, mascara, { fino }),
            ]),
        ...(fino
          ? [
              alFrente(cortes, cual, [0.41, 0.67], [medio, medio], franja, 0.8),
              ...enLaEsquina(cortes, cual, [0.41, 0.67], 0.95, franja),
            ]
          : []),
      ]),
      alFrente(cortes, 1, [0.84, 1.0], [0.4, 0.46], NEGRO),
      alFrente(cortes, 1, [0.47, 0.59], [0.17, 0.17], PLACA_DE_SERVICIO, 2),
      alFrente(cortes, -1, [0.78, 0.9], [0.17, 0.17], PLACA_DE_SERVICIO, 2),
      pegado(
        [PUERTA.abajo, PUERTA.arriba].map((y): Medida[] => [
          [x, y, PUERTA.desde],
          [x, y, PUERTA.hasta],
        ]),
        VIDRIO,
      ),
      // Los espejos grandes, colgados de la esquina de arriba.
      ...aLosLados(1.13, (lado) => espejo([lado, 1.78, 3.3], [0.16, 0.36, 0.07], fino)),
      ...(fino ? detallesDeBuseta : []),
    ],
    luces: [
      ...enLaEsquina(cortes, 1, [0.76, 0.98], 0.62, LUZ, { capa: 1.6, fino }),
      ...enLaEsquina(cortes, -1, [0.72, 1.06], 0.84, FRENO, { capa: 1.6, fino }),
      ...deFrente(cabina, 1, [0.12, 0.86], fino, aviso, { medio: 0.86, piso: 1 }),
    ],
  };
};

const detallesDeBuseta: readonly Pieza[] = [
  ...[PUERTA.desde, (PUERTA.desde + PUERTA.hasta) / 2, PUERTA.hasta].map((z) =>
    caja([-1.066, 1.31, z], [0.02, PUERTA.arriba - PUERTA.abajo, 0.035], LAMINA),
  ),
  // Donde se corre el vidrio de cada ventana.
  ...[-2.7, -1.7, -0.7, 0.3, 1.35, 2.4].flatMap((z) =>
    enElCostado(buseta.cabina, [z - 0.015, z + 0.015], [0.08, 0.92], true, NEGRO, 2),
  ),
  ...aLosLados(1.08, (x) =>
    vara(
      [
        [x * 0.93, 2.2, 3.05],
        [x * 1.05, 2.1, 3.28],
        [x * 1.05, 1.94, 3.3],
      ],
      0.018,
      NEGRO,
      3,
    ),
  ),
  ...[-0.5, 0.1].map((x) =>
    vara(
      [
        [x, 1.26, 3.44],
        [x + 0.42, 1.72, 3.33],
      ],
      0.012,
      NEGRO,
      3,
    ),
  ),
  // La escotilla del techo.
  caja([0, 2.79, -0.6], [0.7, 0.07, 0.7], LAMINA),
];

const armarBuseta = (librea: Librea, pinturas: readonly number[]): ModeloDeVehiculo => {
  const version = (fino: boolean): PiezasDeVehiculo => ({
    ...versionDeBuseta(librea, fino),
    // La raya que separa las ventanas de lo demás.
    pintadas: aLosLados(1.052, (x) =>
      pegado(
        [1.06, 1.17].map((y): Medida[] => [
          [x, y, -3.2],
          [x, y, 3.1],
        ]),
        PINTADO,
      ),
    ),
  });
  return { cerca: version(true), lejos: version(false), pinturas };
};

/** La cabina de un camión pequeño: sin trompa, con el motor debajo de las sillas. */
const cabeza: Carroceria = {
  cortes: [
    { z: 0.98, medio: 0.9, abajo: 0.5, arriba: 1.3 },
    { z: 2.3, medio: 0.92, abajo: 0.46, arriba: 1.3 },
    { z: 2.46, medio: 0.9, abajo: 0.44, arriba: 1.27 },
    { z: 2.56, medio: 0.78, abajo: 0.44, arriba: 1.22 },
  ],
  cabina: {
    niveles: [
      { y: 1.24, medio: 0.91, atras: 0.99, adelante: 2.52 },
      { y: 1.92, medio: 0.83, atras: 1.02, adelante: 2.22 },
      { y: 2.05, medio: 0.68, atras: 1.12, adelante: 2.0 },
    ],
    chaflan: { ancho: 0.1, fondo: 0.12 },
    ventanas: [[1.36, Infinity]],
  },
  ejes: [1.78],
  llanta: 0.37,
};
const FURGON = { medio: 0.98, abajo: 0.86, arriba: 2.62, atras: -2.58, adelante: 0.86 };

const versionDeFurgon = (fino: boolean): PiezasDeVehiculo => {
  const { medio, abajo, arriba, atras, adelante } = FURGON;
  const [alto, largo] = [arriba - abajo, adelante - atras];
  const [y, z] = [(arriba + abajo) / 2, (adelante + atras) / 2];
  const { cortes, cabina } = cabeza;
  return {
    fijas: [
      caja([0, y, z], [medio * 2, alto, largo], BLANCO),
      // Los perfiles de aluminio de las esquinas y del piso.
      ...aLosLados(medio, (x) => caja([x, abajo + 0.04, z], [0.05, 0.12, largo + 0.02], LAMINA)),
      ...(fino
        ? [
            ...aLosLados(medio, (x) =>
              caja([x, arriba - 0.03, z], [0.05, 0.08, largo + 0.02], LAMINA),
            ),
            ...aLosLados(medio - 0.02, (x) => caja([x, y, atras], [0.07, alto, 0.05], LAMINA)),
          ]
        : [tapa([0, y, atras - 0.016], [medio * 2 - 0.08, alto - 0.1], LAMINA)]),
      // El chasís.
      caja([0, 0.66, -0.75], [0.8, 0.22, 3.7], NEGRO),
      ...vidrios(cabina, fino, VIDRIO),
      ...ruedas(cabeza, fino, 6),
      ...(fino
        ? [-1, 1].flatMap((lado) => rueda(lado * 0.93, -1.6, 0.37, 0.4, 6))
        : ejeDeLejos(0.93, -1.6, 0.37)),
      alFrente(cortes, 1, [0.45, 0.66], [0.76, 0.77], 0x2e3033),
      alFrente(cortes, 1, [0.92, 1.04], [0.42, 0.5], NEGRO),
      alFrente(cortes, 1, [0.5, 0.62], [0.17, 0.17], PLACA_DE_SERVICIO, 2),
      caja([0, 0.56, atras + 0.04], [1.7, 0.12, 0.06], NEGRO),
      tapa([0, 0.7, atras - 0.016], [0.34, 0.12], PLACA_DE_SERVICIO),
      tapa([0, y, atras - 0.032], [0.03, alto - 0.1], NEGRO),
      ...aLosLados(1.05, (x) => espejo([x, 1.58, 2.3], [0.13, 0.32, 0.06], fino)),
      ...(fino
        ? [
            ...junta(cabeza, 1.12, [0.95, 1.27]),
            ...junta(cabeza, 2.3, [0.6, 1.27]),
            ...aLosLados(0.925, (x) => caja([x, 1.1, 1.3], [0.025, 0.03, 0.15], NEGRO)),
            // Las varillas y las bisagras de las puertas de atrás.
            ...aLosLados(0.22, (x) => caja([x, y, atras - 0.02], [0.03, alto - 0.16, 0.03], RIN)),
            ...[0.3, 0.7].flatMap((parte) =>
              aLosLados(0.86, (x) =>
                caja([x, abajo + alto * parte, atras - 0.01], [0.18, 0.05, 0.03], RIN),
              ),
            ),
            // El tanque y los guardabarros de caucho.
            caja([0.72, 0.62, -0.25], [0.34, 0.32, 0.7], 0x55585b),
            ...aLosLados(0.75, (x) => caja([x, 0.45, -2.08], [0.42, 0.42, 0.02], NEGRO)),
            ...aLosLados(1.0, (x) =>
              vara(
                [
                  [x * 0.9, 1.72, 2.2],
                  [x * 1.05, 1.74, 2.3],
                ],
                0.014,
                NEGRO,
                3,
              ),
            ),
            ...[-0.4, 0.05].map((x) =>
              vara(
                [
                  [x, 1.27, 2.53],
                  [x + 0.36, 1.33, 2.5],
                ],
                0.01,
                NEGRO,
                3,
              ),
            ),
          ]
        : []),
    ],
    pintadas: [cuerpo(cabeza, fino, PINTADO), casa(cabina, PINTADO)],
    luces: [
      ...enLaEsquina(cortes, 1, [0.72, 0.9], 0.58, LUZ, { fino }),
      ...aLosLados(0.78, (x) =>
        fino
          ? caja([x, 0.7, atras], [0.22, 0.12, 0.05], FRENO)
          : tapa([x, 0.7, atras - 0.016], [0.22, 0.12], FRENO),
      ),
    ],
  };
};

export const modelosDeServicio = {
  /** Blanca con máscara azul y franja amarilla: la que más se ve en las fotos de prensa. */
  busetaAzul: armarBuseta({ mascara: 0x1f4b9c, faldon: 0xe9ae22, aviso: 0xf3d873 }, [0x1f4b9c]),
  /** Blanca con la franja roja. */
  busetaRoja: armarBuseta({ faldon: 0xb3262b, aviso: 0xf0ede2 }, [BLANCO, 0xb3262b]),
  /** Blanca con verde. */
  busetaVerde: armarBuseta({ faldon: 0x2f8f5b, aviso: 0xf0ede2 }, [BLANCO, 0x2f8f5b]),
  furgon: {
    cerca: versionDeFurgon(true),
    lejos: versionDeFurgon(false),
    pinturas: [BLANCO, BLANCO, BLANCO, 0xb4b7ba, 0x2d5d94],
  },
} satisfies Record<string, ModeloDeVehiculo>;
