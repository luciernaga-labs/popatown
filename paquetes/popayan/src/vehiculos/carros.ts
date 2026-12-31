import type { Medida, ModeloDeVehiculo, Pieza, PiezasDeVehiculo } from '@popatown/core';
import { caja, vara } from '../objetos/formas.ts';
import { type Cabina, casa, parabrisas, type Tramo, ventana } from './cabina.ts';
import {
  aLosLados,
  CROMADO,
  casco,
  FAROLA,
  FRENO,
  NEGRO,
  PINTADO,
  PLACA_DE_SERVICIO,
  PLACA_PARTICULAR,
  PLASTICO,
  RIN,
  VIDRIO,
} from './formas.ts';
import {
  aletas,
  costadoEn,
  crearPiel,
  cuerpo,
  enElCostado,
  enLaPunta,
  enLasEsquinas,
  type Forma,
  junta,
  leer,
  type Par,
  type Piel,
  panel,
} from './piel.ts';
import { type Rin, ruedas } from './ruedas.ts';

/** Un pedazo de la trompa o de la cola: de dónde a dónde va, y sus alturas en cada punta. */
interface Mancha {
  /** Metros del centro, siguiendo la superficie. */
  readonly s: Par;
  readonly abajo: Par;
  readonly arriba: Par;
}

interface Carro extends Forma {
  readonly cabina: Cabina;
  readonly ventanas: readonly Tramo[];
  /** La lámina entre la última ventana y la esquina de atrás, y entre la primera y el parabrisas. */
  readonly parales: Par;
  /** Las uniones de las puertas, de atrás hacia adelante. */
  readonly puertas: readonly [atras: number, medio: number, adelante: number];
  readonly farola: Mancha;
  readonly stop: Mancha;
  /** Alturas y medios anchos: `[abajo, arriba, medio abajo, medio arriba]`. */
  readonly rejilla: readonly [number, number, number, number];
  readonly toma: readonly [number, number, number, number];
  /** Dónde se une el parachoques con lo demás. */
  readonly parachoques: { readonly adelante: number; readonly atras: number };
  readonly placaAtras: number;
  readonly rin: Rin;
  /** Plástico negro en los bajos y barras en el techo, como las de una camioneta. */
  readonly campera?: boolean;
  readonly placa: number;
  readonly pinturas: readonly number[];
}

/** De adentro hacia afuera, con las alturas de cada punta. */
const mancha = ({ s: [a, b], abajo, arriba }: Mancha) => ({
  abajo: [
    [a, abajo[0]],
    [b, abajo[1]],
  ] as const,
  arriba: [
    [a, arriba[0]],
    [b, arriba[1]],
  ] as const,
});

const centrada = ([abajo, arriba, medioAbajo, medioArriba]: readonly [
  number,
  number,
  number,
  number,
]) => ({
  abajo: [
    [-medioAbajo, abajo],
    [medioAbajo, abajo],
  ] as const,
  arriba: [
    [-medioArriba, arriba],
    [medioArriba, arriba],
  ] as const,
});

/** Más grande por todos los lados: el marco oscuro de una farola. */
const conMarco = ({ s, abajo, arriba }: Mancha, marco: number): Mancha => ({
  s: [s[0] - marco, s[1] + marco],
  abajo: [abajo[0] - marco, abajo[1] - marco],
  arriba: [arriba[0] + marco, arriba[1] + marco],
});

const PLACA = { medio: 0.17, alto: 0.12 };

const placaEn = (piel: Piel, punta: 1 | -1, y: number, color: number): Pieza[] => [
  ...(piel.fino
    ? [
        enLaPunta(piel, {
          punta,
          ...centrada([
            y - 0.015,
            y + PLACA.alto + 0.015,
            PLACA.medio + 0.015,
            PLACA.medio + 0.015,
          ]),
          color: NEGRO,
          capa: 3.6,
        }),
      ]
    : []),
  enLaPunta(piel, {
    punta,
    ...centrada([y, y + PLACA.alto, PLACA.medio, PLACA.medio]),
    color,
    capa: piel.fino ? 4.4 : 2.6,
  }),
];

/** Lo negro de la trompa y de la cola. También va de lejos: por ahí se reconoce cada uno. */
const frentes = (carro: Carro, piel: Piel): Pieza[] => {
  const { rejilla, toma, placa, placaAtras, farola, stop, campera, parachoques } = carro;
  const { fino } = piel;
  const [bajoAtras, bajoAdelante] = [
    leer(carro.abajo, -Infinity) + 0.01,
    leer(carro.abajo, Infinity) + 0.01,
  ];
  return [
    enLaPunta(piel, { punta: 1, ...centrada(rejilla), color: NEGRO }),
    enLaPunta(piel, { punta: 1, ...centrada(toma), color: NEGRO }),
    enLaPunta(piel, {
      punta: -1,
      ...centrada(
        campera
          ? [bajoAtras, bajoAtras + 0.2, 0.86, 0.86]
          : [bajoAtras + 0.06, bajoAtras + 0.15, 0.6, 0.54],
      ),
      color: PLASTICO,
      capa: campera && fino ? 3 : 1.7,
    }),
    ...(campera
      ? [
          enLaPunta(piel, {
            punta: 1,
            ...centrada([bajoAdelante, bajoAdelante + 0.12, 0.85, 0.85]),
            color: PLASTICO,
            capa: fino ? 3 : 1.7,
          }),
        ]
      : []),
    ...placaEn(piel, 1, toma[1] - PLACA.alto * 0.7, placa),
    ...placaEn(piel, -1, placaAtras, placa),
    ...(fino
      ? [
          ...enLasEsquinas(piel, {
            punta: 1,
            ...mancha(conMarco(farola, 0.014)),
            color: NEGRO,
          }),
          ...enLasEsquinas(piel, {
            punta: -1,
            ...mancha(conMarco(stop, 0.01)),
            color: 0x4a1013,
          }),
          // Las rayas de la rejilla.
          ...[0.33, 0.66].map((parte) => {
            const y = rejilla[0] + (rejilla[1] - rejilla[0]) * parte;
            const medio = (rejilla[2] + (rejilla[3] - rejilla[2]) * parte) * 0.96;
            return enLaPunta(piel, {
              punta: 1,
              ...centrada([y - 0.006, y + 0.006, medio, medio]),
              color: 0x54585c,
              capa: 1.8,
            });
          }),
          // Las exploradoras, con su hueco negro.
          ...enLasEsquinas(piel, {
            punta: 1,
            abajo: [
              [0.5, toma[0] + 0.02],
              [0.68, toma[0] + 0.03],
            ],
            arriba: [
              [0.52, toma[1] - 0.02],
              [0.7, toma[1] + 0.02],
            ],
            color: NEGRO,
          }),
          // La raya donde el parachoques se une con lo demás.
          ...(
            [
              [1, parachoques.adelante, farola.s[0]],
              [-1, parachoques.atras, 0.0],
            ] as const
          ).flatMap(([punta, y, desde]) =>
            enLasEsquinas(piel, {
              punta,
              abajo: [
                [desde, y - 0.005],
                [1.0, y - 0.005],
              ],
              arriba: [
                [desde, y + 0.005],
                [1.0, y + 0.005],
              ],
              color: SOMBRA_DE_UNION,
              capa: 0.8,
            }),
          ),
        ]
      : []),
  ];
};
const SOMBRA_DE_UNION = 0x3b3d40;

const luces = ({ farola, stop }: Carro, piel: Piel): Pieza[] => {
  const { fino } = piel;
  const [a, b] = farola.s;
  const medio = (farola.abajo[0] + farola.arriba[0]) / 2;
  return [
    ...enLasEsquinas(piel, {
      punta: 1,
      ...mancha(farola),
      color: FAROLA,
      capa: 1.8,
    }),
    ...enLasEsquinas(piel, {
      punta: -1,
      ...mancha(stop),
      color: FRENO,
      capa: 1.8,
    }),
    ...(fino
      ? [
          // El bombillo, y la luz blanca de reversa.
          ...enLasEsquinas(piel, {
            punta: 1,
            abajo: [
              [a + (b - a) * 0.22, medio - 0.03],
              [a + (b - a) * 0.45, medio - 0.025],
            ],
            arriba: [
              [a + (b - a) * 0.22, medio + 0.035],
              [a + (b - a) * 0.45, medio + 0.04],
            ],
            color: 0xffffff,
            capa: 2.6,
          }),
          ...enLasEsquinas(piel, {
            punta: -1,
            abajo: [
              [stop.s[0] + 0.03, stop.abajo[0] + 0.025],
              [stop.s[0] + 0.14, stop.abajo[0] + 0.03],
            ],
            arriba: [
              [stop.s[0] + 0.03, stop.abajo[0] + 0.065],
              [stop.s[0] + 0.14, stop.abajo[0] + 0.07],
            ],
            color: 0xd9d4cf,
            capa: 2.6,
          }),
        ]
      : []),
  ];
};

const vidrios = ({ cabina, ventanas, parales }: Carro, fino: boolean): Pieza[] => [
  parabrisas(cabina, 1, 0.86, [0.05, 0.96], fino, VIDRIO, 2),
  parabrisas(cabina, -1, 0.82, [0.14, 0.9], fino, VIDRIO, 2),
  ...ventanas.flatMap((tramo) => ventana(cabina, tramo, [0.08, 0.94], parales, fino, VIDRIO, 2)),
];

/** Los marcos negros de los vidrios: el caucho y los parales de la mitad. */
const marcos = ({ cabina, parales }: Carro): Pieza[] => [
  parabrisas(cabina, 1, 0.885, [0.02, 0.99], true, NEGRO),
  parabrisas(cabina, -1, 0.85, [0.1, 0.94], true, NEGRO),
  ...ventana(
    cabina,
    [-Infinity, Infinity],
    [0.03, 0.98],
    [parales[0] - 0.025, parales[1] - 0.025],
    true,
    NEGRO,
  ),
];

/** El espejo y su brazo, junto al paral de adelante. */
const espejos = ({ cabina: { niveles, curva } }: Carro, fino: boolean, color: number): Pieza[] => {
  const [base] = niveles;
  const [y, z] = [base.y + 0.1, base.adelante - curva.adelante - 0.16];
  return aLosLados(1, (lado) => {
    const corte = (parte: number, tamano: number): Medida[] =>
      (
        [
          [-0.07, -0.045],
          [0.07, -0.05],
          [0.085, 0.01],
          [0.05, 0.055],
          [-0.06, 0.05],
          [-0.085, 0],
        ] as const
      ).map(([x, alto]) => [lado * (base.medio + 0.12 + x * tamano), y + alto * tamano, z + parte]);
    return casco(
      fino
        ? [corte(-0.045, 0.95), corte(0.01, 1), corte(0.06, 0.6)]
        : [corte(-0.045, 1), corte(0.05, 0.7)],
      color,
    );
  });
};

function detalles(carro: Carro, piel: Piel): Pieza[] {
  const { cabina, puertas, campera } = carro;
  const [base, , techo] = cabina.niveles;
  const cima = cabina.niveles.at(-1) ?? techo;
  const manija = base.y - 0.12;
  const bajo = (z: number) => leer(carro.abajo, z);
  const espejo = base.adelante - cabina.curva.adelante - 0.16;
  return [
    ...puertas.flatMap((z) => junta(piel, z, [bajo(z) + 0.07, base.y - 0.02], SOMBRA_DE_UNION)),
    // El borde de abajo de las puertas.
    ...enElCostado(
      piel,
      [0.065, 0.075].map((alto) =>
        [puertas[0], 0, puertas[2]].map((z): Par => [z, bajo(z) + alto]),
      ),
      SOMBRA_DE_UNION,
    ),
    ...puertas.slice(0, -1).flatMap((z) =>
      aLosLados(1, (lado) => {
        const x = lado * (costadoEn(piel, z + 0.14, manija) + 0.012);
        return vara(
          [
            [x * 0.985, manija, z + 0.07],
            [x, manija + 0.004, z + 0.1],
            [x, manija + 0.004, z + 0.18],
            [x * 0.985, manija, z + 0.21],
          ],
          0.012,
          campera ? NEGRO : CROMADO,
          4,
        );
      }),
    ),
    ...aLosLados(base.medio + 0.03, (x) =>
      caja([x, base.y + 0.06, espejo + 0.01], [0.1, 0.03, 0.05], NEGRO),
    ),
    // Los limpiabrisas.
    ...[-0.34, 0.1].map((x) =>
      vara(
        [
          [x, base.y + 0.04, base.adelante - 0.02],
          [x + 0.46, base.y + 0.075, base.adelante - 0.1],
        ],
        0.008,
        NEGRO,
        3,
      ),
    ),
    // El tubo de escape.
    vara(
      [
        [-0.45, bajo(-Infinity) - 0.03, (carro.arriba[0]?.[0] ?? 0) + 0.25],
        [-0.45, bajo(-Infinity) - 0.03, (carro.arriba[0]?.[0] ?? 0) + 0.03],
      ],
      0.026,
      0x6f7376,
      6,
    ),
    // La antena.
    vara(
      [
        [0, cima.y - 0.01, techo.atras + 0.3],
        [0, cima.y + 0.13, techo.atras + 0.12],
      ],
      0.007,
      NEGRO,
      3,
    ),
    ...(campera
      ? aLosLados(techo.medio - 0.06, (x) =>
          vara(
            [
              [x, techo.y + 0.01, techo.atras + 0.2],
              [x, techo.y + 0.085, techo.atras + 0.34],
              [x, techo.y + 0.09, techo.adelante - 0.5],
              [x, techo.y + 0.02, techo.adelante - 0.3],
            ],
            0.018,
            PLASTICO,
            5,
          ),
        )
      : []),
  ];
}

/** El plástico de los bajos de una camioneta. */
const bajos = (carro: Carro, piel: Piel): Pieza[] => {
  const [atras = 0, adelante = 0] = carro.ejes;
  const lejos = carro.llanta + 0.12;
  const zetas = [atras + lejos, 0, adelante - lejos];
  return [
    // De lejos quedarían quebradas, como un techo de casa.
    ...(piel.fino ? aletas(piel, 0.055, PLASTICO, 4) : []),
    ...panel(
      piel,
      zetas,
      [leer(carro.abajo, 0) + 0.035, leer(carro.abajo, 0) + 0.17],
      PLASTICO,
      1.8,
    ),
  ];
};

const armarCarro = (carro: Carro): ModeloDeVehiculo => {
  const version = (fino: boolean): PiezasDeVehiculo => {
    const piel = crearPiel(carro, fino);
    const espejo = espejos(carro, fino, carro.campera ? NEGRO : PINTADO);
    return {
      vidrios: vidrios(carro, fino),
      fijas: [
        ...ruedas(piel, carro.rin),
        ...frentes(carro, piel),
        ...(carro.campera ? [...bajos(carro, piel), ...espejo] : []),
        ...(fino ? [...marcos(carro), ...detalles(carro, piel)] : []),
      ],
      pintadas: [
        ...cuerpo(piel, PINTADO),
        casa(carro.cabina, fino, PINTADO),
        ...(carro.campera ? [] : [...(fino ? aletas(piel, 0.03, PINTADO) : []), ...espejo]),
      ],
      luces: luces(carro, piel),
    };
  };
  return { cerca: version(true), lejos: version(false), pinturas: carro.pinturas };
};

/** Lo que más se ve en las fotos de Alejandro: blancos y plata, algunos oscuros y pocos de color. */
const PINTURAS = [
  0xe9e8e4, 0xe9e8e4, 0xe9e8e4, 0xb4b7ba, 0xb4b7ba, 0xb4b7ba, 0x5d6266, 0x3a3d41, 0x2b2d31,
  0xb3262b, 0x274468,
];
const AMARILLO_DE_TAXI = 0xf2b90f;

/** El costado abomba en la mitad y se recoge hacia los vidrios. */
const CORTE = {
  fino: [
    [0.9, 0],
    [0.97, 0.1],
    [1, 0.38],
    [0.995, 0.62],
    [0.975, 0.8],
    [0.94, 0.93],
    [0.86, 1],
    [0.45, 1.0001],
    [0, 1.0002],
  ],
  simple: [
    [0.95, 0],
    [1, 0.42],
    [0.975, 0.8],
    [0.87, 1],
    [0, 1.0001],
  ],
} as const;

/** Corto, alto y casi sin trompa: el de cinco puertas que más se ve, y el del taxi. */
const compacto: Carro = {
  medio: 0.8,
  arriba: [
    [-1.83, 0.96],
    [-1.6, 0.99],
    [-0.8, 0.97],
    [0.5, 0.95],
    [0.95, 0.95],
    [1.45, 0.89],
    [1.83, 0.77],
  ],
  abajo: [
    [-1.83, 0.3],
    [-1.4, 0.22],
    [0, 0.19],
    [1.4, 0.2],
    [1.83, 0.24],
  ],
  corte: CORTE,
  lomo: 0.05,
  trompa: {
    cierra: 0.3,
    fondo: 0.62,
    perfil: [
      [0.24, 0.07],
      [0.42, 0],
      [0.55, 0.02],
      [0.78, 0.14],
    ],
  },
  cola: {
    cierra: 0.2,
    fondo: 0.42,
    perfil: [
      [0.28, 0.06],
      [0.42, 0],
      [0.58, 0.01],
      [0.98, 0.1],
    ],
  },
  cabina: {
    niveles: [
      { y: 0.92, medio: 0.735, atras: -1.72, adelante: 1.02 },
      { y: 1.2, medio: 0.695, atras: -1.58, adelante: 0.66 },
      { y: 1.415, medio: 0.62, atras: -1.4, adelante: 0.36 },
      { y: 1.47, medio: 0.54, atras: -1.28, adelante: 0.2 },
      { y: 1.5, medio: 0.38, atras: -1.05, adelante: 0.0 },
    ],
    curva: { adelante: 0.26, atras: 0.16 },
  },
  ventanas: [
    [-Infinity, -0.92],
    [-0.88, -0.09],
    [-0.02, Infinity],
  ],
  parales: [0.3, 0.33],
  ejes: [-1.19, 1.17],
  llanta: 0.29,
  puertas: [-0.84, -0.06, 0.74],
  farola: { s: [0.4, 0.98], abajo: [0.58, 0.69], arriba: [0.69, 0.82] },
  stop: { s: [0.5, 0.84], abajo: [0.68, 0.72], arriba: [0.88, 0.94] },
  rejilla: [0.56, 0.66, 0.35, 0.38],
  toma: [0.3, 0.46, 0.4, 0.46],
  parachoques: { adelante: 0.52, atras: 0.6 },
  placaAtras: 0.42,
  rin: { brazos: 7, color: RIN },
  placa: PLACA_PARTICULAR,
  pinturas: PINTURAS,
};

/** Bajo y largo, con baúl. */
const sedan: Carro = {
  medio: 0.85,
  arriba: [
    [-2.13, 0.97],
    [-1.9, 1.02],
    [-1.4, 1.0],
    [-0.4, 0.95],
    [0.7, 0.93],
    [1.1, 0.93],
    [1.7, 0.86],
    [2.13, 0.73],
  ],
  abajo: [
    [-2.13, 0.3],
    [-1.6, 0.21],
    [0, 0.18],
    [1.6, 0.19],
    [2.13, 0.23],
  ],
  corte: CORTE,
  lomo: 0.045,
  trompa: {
    cierra: 0.32,
    fondo: 0.72,
    perfil: [
      [0.23, 0.08],
      [0.4, 0],
      [0.52, 0.02],
      [0.74, 0.16],
    ],
  },
  cola: {
    cierra: 0.24,
    fondo: 0.5,
    perfil: [
      [0.3, 0.07],
      [0.45, 0],
      [0.62, 0.02],
      [0.98, 0.07],
    ],
  },
  cabina: {
    niveles: [
      { y: 0.93, medio: 0.765, atras: -1.78, adelante: 1.08 },
      { y: 1.18, medio: 0.71, atras: -1.36, adelante: 0.68 },
      { y: 1.36, medio: 0.63, atras: -0.98, adelante: 0.32 },
      { y: 1.41, medio: 0.55, atras: -0.82, adelante: 0.14 },
      { y: 1.44, medio: 0.38, atras: -0.6, adelante: -0.02 },
    ],
    curva: { adelante: 0.28, atras: 0.2 },
  },
  ventanas: [
    [-Infinity, -0.08],
    [-0.01, Infinity],
  ],
  parales: [0.34, 0.34],
  ejes: [-1.31, 1.33],
  llanta: 0.305,
  puertas: [-0.88, -0.05, 0.84],
  farola: { s: [0.42, 1.1], abajo: [0.55, 0.65], arriba: [0.65, 0.78] },
  stop: { s: [0.34, 0.95], abajo: [0.72, 0.76], arriba: [0.84, 0.92] },
  rejilla: [0.52, 0.64, 0.36, 0.4],
  toma: [0.29, 0.44, 0.42, 0.5],
  parachoques: { adelante: 0.48, atras: 0.62 },
  placaAtras: 0.44,
  rin: { brazos: 5, color: 0xb6babd },
  placa: PLACA_PARTICULAR,
  pinturas: PINTURAS,
};

/** Alta, con plástico negro abajo y barras en el techo. */
const camioneta: Carro = {
  medio: 0.9,
  arriba: [
    [-2.09, 1.08],
    [-1.8, 1.12],
    [-0.8, 1.1],
    [0.6, 1.07],
    [1.0, 1.08],
    [1.7, 1.04],
    [2.09, 0.94],
  ],
  abajo: [
    [-2.09, 0.4],
    [-1.6, 0.3],
    [0, 0.27],
    [1.6, 0.28],
    [2.09, 0.33],
  ],
  corte: CORTE,
  lomo: 0.05,
  trompa: {
    cierra: 0.24,
    fondo: 0.6,
    perfil: [
      [0.33, 0.08],
      [0.52, 0],
      [0.7, 0.01],
      [0.95, 0.1],
    ],
  },
  cola: {
    cierra: 0.18,
    fondo: 0.42,
    perfil: [
      [0.38, 0.07],
      [0.55, 0],
      [0.72, 0.01],
      [1.1, 0.08],
    ],
  },
  cabina: {
    niveles: [
      { y: 1.05, medio: 0.83, atras: -1.98, adelante: 1.06 },
      { y: 1.33, medio: 0.785, atras: -1.88, adelante: 0.74 },
      { y: 1.56, medio: 0.71, atras: -1.74, adelante: 0.46 },
      { y: 1.62, medio: 0.62, atras: -1.62, adelante: 0.3 },
      { y: 1.65, medio: 0.44, atras: -1.35, adelante: 0.05 },
    ],
    curva: { adelante: 0.26, atras: 0.16 },
  },
  ventanas: [
    [-Infinity, -1.04],
    [-0.98, -0.05],
    [0.02, Infinity],
  ],
  parales: [0.26, 0.34],
  ejes: [-1.29, 1.3],
  llanta: 0.35,
  puertas: [-0.84, -0.02, 0.82],
  farola: { s: [0.46, 1.0], abajo: [0.72, 0.8], arriba: [0.82, 0.93] },
  stop: { s: [0.58, 0.96], abajo: [0.76, 0.8], arriba: [0.98, 1.03] },
  rejilla: [0.64, 0.82, 0.38, 0.44],
  toma: [0.4, 0.55, 0.44, 0.52],
  parachoques: { adelante: 0.6, atras: 0.7 },
  placaAtras: 0.5,
  rin: { brazos: 5, color: 0x9da1a4 },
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
