import type { Medida, ModeloDeVehiculo, Pieza, PiezasDeVehiculo } from '@popatown/core';
import { caja, vara } from '../objetos/formas.ts';
import {
  alFrente,
  type Carroceria,
  casa,
  corteEn,
  costadoEn,
  cuerpo,
  enElCostado,
  enLaEsquina,
  estribo,
  faldon,
  junta,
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
  PLACA_PARTICULAR,
  pegado,
  VIDRIO,
} from './formas.ts';

interface Carro extends Carroceria {
  /** Las juntas de las puertas, de atrás hacia adelante. */
  readonly puertas: readonly [atras: number, medio: number, adelante: number];
  /** Dónde va el centro del paral de la mitad, que es negro. */
  readonly paral: number;
  /** De abajo hacia arriba: la toma de aire, la rejilla y las luces de adelante y de atrás. */
  readonly toma: readonly [number, number];
  readonly rejilla: readonly [number, number];
  readonly faros: readonly [number, number];
  readonly stops: readonly [number, number];
  /** Dónde empieza cada stop, como parte del ancho. */
  readonly stopDesde: number;
  readonly placaAtras: number;
  /** Plástico negro en el borde de abajo y barras en el techo, como las de una camioneta. */
  readonly campera?: boolean;
  readonly placa: number;
  readonly pinturas: readonly number[];
}

/** El plástico de los bajos, menos oscuro que la llanta para que no se confundan. */
const PLASTICO = 0x2e3033;
const PLACA = { medio: 0.17, alto: 0.12 };

const luces = ({ cortes, faros, stops, stopDesde }: Carro, fino: boolean): Pieza[] => [
  ...enLaEsquina(cortes, 1, faros, 0.56, LUZ, { fino }),
  ...enLaEsquina(cortes, -1, stops, stopDesde, FRENO, { fino }),
];

/** Lo que lo hace reconocible: también va de lejos. */
const frentes = ({ cortes, toma, rejilla, placa, placaAtras }: Carro): Pieza[] => {
  const [atras, adelante] = [cortes[0]?.medio ?? 0, cortes.at(-1)?.medio ?? 0];
  const altoDePlaca = toma[1] - 0.06;
  return [
    alFrente(cortes, 1, toma, [adelante * 0.62, adelante * 0.8], NEGRO),
    alFrente(cortes, 1, rejilla, [adelante * 0.4, adelante * 0.5], NEGRO),
    alFrente(
      cortes,
      1,
      [altoDePlaca - PLACA.alto, altoDePlaca],
      [PLACA.medio, PLACA.medio],
      placa,
      2,
    ),
    alFrente(
      cortes,
      -1,
      [cortes[0]?.abajo ?? 0, (cortes[0]?.abajo ?? 0) + 0.13],
      [atras * 0.97, atras * 0.98],
      PLASTICO,
    ),
    alFrente(
      cortes,
      -1,
      [placaAtras, placaAtras + PLACA.alto],
      [PLACA.medio, PLACA.medio],
      placa,
      2,
    ),
  ];
};

function detalles(carro: Carro): Pieza[] {
  const { cortes, cabina, puertas, paral, campera } = carro;
  const [base, techo] = cabina.niveles;
  const manija = base.y - 0.13;
  const espejo = base.adelante - 0.42;
  return [
    ...puertas.flatMap((z) => {
      const { abajo, arriba } = corteEn(cortes, z);
      return junta(carro, z, [abajo + 0.08, arriba - 0.03]);
    }),
    ...puertas
      .slice(0, -1)
      .flatMap((z) =>
        aLosLados(costadoEn(corteEn(cortes, z), manija) + 0.012, (x) =>
          caja([x, manija, z + 0.13], [0.025, 0.028, 0.15], NEGRO),
        ),
      ),
    ...enElCostado(cabina, [paral - 0.045, paral + 0.045], [0.05, 0.95], true, NEGRO, 2),
    // El brazo del espejo y su vidrio, que mira hacia atrás.
    ...aLosLados(base.medio + 0.05, (x) =>
      caja([x, base.y + 0.03, espejo], [0.14, 0.04, 0.06], NEGRO),
    ),
    ...aLosLados(base.medio + 0.14, (x) =>
      caja([x, base.y + 0.08, espejo - 0.045], [0.14, 0.09, 0.012], VIDRIO),
    ),
    // Los limpiabrisas, por el borde de abajo del parabrisas.
    ...[-0.3, 0.12].map((x) =>
      vara(
        [
          [x, base.y + 0.035, base.adelante - 0.01],
          [x + 0.42, base.y + 0.075, base.adelante - 0.07],
        ],
        0.009,
        NEGRO,
        3,
      ),
    ),
    ...aLosLados((cortes.at(-1)?.medio ?? 0) * 0.86, (x) =>
      caja(
        [x, (carro.toma[0] + carro.toma[1]) / 2, (cortes.at(-1)?.z ?? 0) + 0.005],
        [0.11, 0.09, 0.02],
        0xd5d8da,
      ),
    ),
    caja(
      [-0.42, (cortes[0]?.abajo ?? 0) - 0.02, (cortes[0]?.z ?? 0) + 0.06],
      [0.07, 0.05, 0.16],
      0x7b7f82,
    ),
    vara(
      [
        [0, techo.y + 0.05, techo.atras + 0.18],
        [0, techo.y + 0.2, techo.atras + 0.02],
      ],
      0.007,
      NEGRO,
      3,
    ),
    ...(campera
      ? aLosLados(techo.medio - 0.07, (x) =>
          vara(
            [
              [x, techo.y + 0.03, techo.atras + 0.12],
              [x, techo.y + 0.085, techo.atras + 0.28],
              [x, techo.y + 0.085, techo.adelante - 0.35],
              [x, techo.y + 0.03, techo.adelante - 0.18],
            ],
            0.017,
            PLASTICO,
            4,
          ),
        )
      : []),
  ];
}

const espejos = ({ cabina: { niveles } }: Carro, fino: boolean): Pieza[] => {
  const [y, z] = [niveles[0].y + 0.08, niveles[0].adelante - 0.41];
  return aLosLados(niveles[0].medio + 0.14, (x) =>
    fino
      ? caja([x, y, z], [0.17, 0.12, 0.08], PINTADO)
      : pegado(
          [y - 0.06, y + 0.06].map((alto): Medida[] => [
            [x - 0.085, alto, z],
            [x + 0.085, alto, z],
          ]),
          PINTADO,
        ),
  );
};

const bajos = (carro: Carro, fino: boolean): Pieza[] =>
  fino ? faldon(carro, 0.12, PLASTICO) : estribo(carro, 0.14, [-0.88, 0.88], PLASTICO);

const armarCarro = (carro: Carro): ModeloDeVehiculo => {
  const version = (fino: boolean): PiezasDeVehiculo => ({
    fijas: [
      ...vidrios(carro.cabina, fino, VIDRIO),
      ...ruedas(carro, fino),
      ...frentes(carro),
      ...(carro.campera ? bajos(carro, fino) : []),
      ...(fino
        ? detalles(carro)
        : carro.campera
          ? []
          : junta(carro, carro.puertas[1], [0.34, 0.9], false)),
    ],
    pintadas: [cuerpo(carro, fino, PINTADO), casa(carro.cabina, PINTADO), ...espejos(carro, fino)],
    luces: luces(carro, fino),
  });
  return { cerca: version(true), lejos: version(false), pinturas: carro.pinturas };
};

/** Lo que más se ve en las fotos de Alejandro: blancos y plata, algunos oscuros y pocos de color. */
const PINTURAS = [
  0xe9e8e4, 0xe9e8e4, 0xe9e8e4, 0xb4b7ba, 0xb4b7ba, 0xb4b7ba, 0x5d6266, 0x3a3d41, 0x2b2d31,
  0xb3262b, 0x274468,
];
const AMARILLO_DE_TAXI = 0xf2b90f;

/** Corto, alto y casi sin trompa: el de cinco puertas que más se ve, y el del taxi. */
const compacto: Carro = {
  cortes: [
    { z: -1.84, medio: 0.66, abajo: 0.3, arriba: 0.94 },
    { z: -1.72, medio: 0.77, abajo: 0.24, arriba: 0.98 },
    { z: -1.0, medio: 0.8, abajo: 0.21, arriba: 0.98 },
    { z: 0.7, medio: 0.8, abajo: 0.21, arriba: 0.96 },
    { z: 1.28, medio: 0.79, abajo: 0.21, arriba: 0.93 },
    { z: 1.62, medio: 0.76, abajo: 0.21, arriba: 0.89 },
    { z: 1.76, medio: 0.72, abajo: 0.22, arriba: 0.83 },
    { z: 1.84, medio: 0.58, abajo: 0.26, arriba: 0.75 },
  ],
  cabina: {
    niveles: [
      { y: 0.94, medio: 0.74, atras: -1.74, adelante: 1.16 },
      { y: 1.42, medio: 0.61, atras: -1.52, adelante: 0.4 },
      { y: 1.495, medio: 0.5, atras: -1.38, adelante: 0.2 },
    ],
    chaflan: { ancho: 0.09, fondo: 0.13 },
    ventanas: [
      [-1.36, -0.1],
      [-0.04, Infinity],
    ],
  },
  ejes: [-1.2, 1.18],
  llanta: 0.29,
  puertas: [-0.8, -0.08, 0.78],
  paral: -0.07,
  toma: [0.3, 0.47],
  rejilla: [0.58, 0.65],
  faros: [0.6, 0.8],
  stops: [0.68, 0.92],
  stopDesde: 0.72,
  placaAtras: 0.52,
  placa: PLACA_PARTICULAR,
  pinturas: PINTURAS,
};

/** Bajo y largo, con baúl. */
const sedan: Carro = {
  cortes: [
    { z: -2.14, medio: 0.68, abajo: 0.32, arriba: 0.93 },
    { z: -2.02, medio: 0.8, abajo: 0.24, arriba: 1.0 },
    { z: -1.35, medio: 0.84, abajo: 0.2, arriba: 0.99 },
    { z: 0.8, medio: 0.84, abajo: 0.2, arriba: 0.93 },
    { z: 1.5, medio: 0.82, abajo: 0.2, arriba: 0.87 },
    { z: 1.9, medio: 0.79, abajo: 0.2, arriba: 0.82 },
    { z: 2.05, medio: 0.75, abajo: 0.21, arriba: 0.76 },
    { z: 2.14, medio: 0.6, abajo: 0.25, arriba: 0.69 },
  ],
  cabina: {
    niveles: [
      { y: 0.92, medio: 0.77, atras: -1.72, adelante: 1.2 },
      { y: 1.37, medio: 0.62, atras: -0.98, adelante: 0.34 },
      { y: 1.44, medio: 0.5, atras: -0.82, adelante: 0.12 },
    ],
    chaflan: { ancho: 0.09, fondo: 0.13 },
    ventanas: [
      [-Infinity, -0.07],
      [-0.01, Infinity],
    ],
  },
  ejes: [-1.32, 1.34],
  llanta: 0.3,
  puertas: [-0.85, -0.05, 0.86],
  paral: -0.04,
  toma: [0.29, 0.44],
  rejilla: [0.53, 0.63],
  faros: [0.56, 0.73],
  stops: [0.7, 0.88],
  stopDesde: 0.5,
  placaAtras: 0.7,
  placa: PLACA_PARTICULAR,
  pinturas: PINTURAS,
};

/** Alta, con plástico negro abajo y barras en el techo. */
const camioneta: Carro = {
  cortes: [
    { z: -2.1, medio: 0.74, abajo: 0.42, arriba: 1.08 },
    { z: -1.98, medio: 0.86, abajo: 0.34, arriba: 1.12 },
    { z: -1.3, medio: 0.9, abajo: 0.29, arriba: 1.12 },
    { z: 0.85, medio: 0.9, abajo: 0.29, arriba: 1.1 },
    { z: 1.5, medio: 0.88, abajo: 0.29, arriba: 1.05 },
    { z: 1.9, medio: 0.85, abajo: 0.3, arriba: 1.02 },
    { z: 2.03, medio: 0.8, abajo: 0.32, arriba: 0.97 },
    { z: 2.1, medio: 0.68, abajo: 0.36, arriba: 0.89 },
  ],
  cabina: {
    niveles: [
      { y: 1.07, medio: 0.82, atras: -2.0, adelante: 1.2 },
      { y: 1.56, medio: 0.69, atras: -1.74, adelante: 0.5 },
      { y: 1.63, medio: 0.58, atras: -1.6, adelante: 0.3 },
    ],
    chaflan: { ancho: 0.1, fondo: 0.15 },
    ventanas: [
      [-Infinity, -1.02],
      [-0.94, -0.04],
      [0.02, Infinity],
    ],
  },
  ejes: [-1.3, 1.3],
  llanta: 0.35,
  puertas: [-0.82, -0.02, 0.88],
  paral: -0.01,
  toma: [0.4, 0.55],
  rejilla: [0.65, 0.81],
  faros: [0.72, 0.92],
  stops: [0.78, 1.04],
  stopDesde: 0.7,
  placaAtras: 0.64,
  campera: true,
  placa: PLACA_PARTICULAR,
  pinturas: PINTURAS,
};

export const modelosDeCarro = {
  compacto: armarCarro(compacto),
  sedan: armarCarro(sedan),
  camioneta: armarCarro(camioneta),
  // Sin aviso en el techo: en las fotos de Popayán no se ve ninguno que lo lleve.
  taxi: armarCarro({ ...compacto, placa: PLACA_DE_SERVICIO, pinturas: [AMARILLO_DE_TAXI] }),
};
