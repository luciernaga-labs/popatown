import type {
  Medida,
  ModeloDeVehiculo,
  Pieza,
  PiezasDeCerca,
  PiezasDeVehiculo,
  Rodaje,
} from '@popatown/core';
import { caja, vara } from '../objetos/formas.ts';
import {
  aLosLados,
  aro,
  casco,
  caucho,
  cilindro,
  FRENO,
  LLANTA,
  LUZ,
  NEGRO,
  PINTADO,
  PLACA_PARTICULAR,
  pegado,
  radios,
  redondel,
} from './formas.ts';
import {
  cajon,
  conductor,
  DE_PARRILLERO,
  DERECHO,
  type Detalle,
  EN_SILLA,
  INCLINADO,
  type Postura,
  type Ropa,
  sentado,
} from './jinetes.ts';

/** Las mismas mangas y manos que se ven en el manubrio desde los ojos. */
const DE_QUIEN_JUEGA: Ropa = {
  arriba: 0x4d6378,
  abajo: 0x2b3442,
  manos: 0xb27e5b,
  casco: 0xa83a2c,
};

const ASIENTO = 0x232325;
const MOTOR = 0x5c6063;
const CROMO = 0xb9bdc0;
const DIRECCIONAL = 0xd9832a;

interface Rueda {
  readonly radio: number;
  /** Medio grueso del caucho. */
  readonly grueso: number;
  /** Con radios de alambre o con brazos de aluminio. */
  readonly brazos: number;
}

/** De cerca se ve al otro lado, así que la llanta es un aro. Va en el origen, para que gire. */
const ruedaDeMoto = ({ radio, grueso, brazos }: Rueda): Pieza[] => {
  const centro: Medida = [0, 0, 0];
  const alambre = brazos > 6;
  const rin = radio - grueso * 2;
  return [
    caucho(centro, radio, grueso, 18, 5),
    aro(centro, [rin - 0.018, rin + 0.02], 18, alambre ? CROMO : 0x3a3d40),
    ...radios(centro, rin, alambre ? 0.005 : 0.024, brazos, alambre ? CROMO : 0x3a3d40),
    cilindro(centro, 0.045, 0.13, 6, MOTOR),
    redondel([0.06, 0, 0], radio * 0.36, 0x7d8184),
  ];
};

/** De lejos basta un disco, que no gira. */
const ruedaDeLejos = (z: number, { radio, grueso, brazos }: Rueda): Pieza[] => [
  cilindro([0, radio, z], radio, grueso * 1.6, 12, LLANTA),
  ...aLosLados(grueso * 0.8 + 0.008, (x) =>
    redondel([x, radio, z], (radio - grueso * 2) * 0.85, brazos > 6 ? 0x8b8f93 : 0x4a4e52),
  ),
];

/** La de adelante no voltea: tendría que voltear también la horquilla. La curva se ve en la inclinación. */
const rodajeDeMoto = (ejes: readonly number[], una: Rueda): Rodaje => {
  const piezas = ruedaDeMoto(una);
  return {
    radio: una.radio,
    brazos: una.brazos,
    ruedas: ejes.map((z) => ({ centro: [0, una.radio, z], piezas })),
  };
};

/** Una lámina curva sobre la llanta. Los ángulos van en vueltas: 0 es adelante y 0,25 arriba. */
const guardabarros = (
  z: number,
  radio: number,
  [desde, hasta]: readonly [number, number],
  medio: number,
  color: number,
): Pieza => {
  const partes = 9;
  const lejos = radio + 0.018;
  return pegado(
    Array.from({ length: partes + 1 }, (_, i): Medida[] => {
      const angulo = (desde + ((hasta - desde) * i) / partes) * Math.PI * 2;
      const [y, w] = [radio + Math.sin(angulo) * lejos, Math.cos(angulo) * lejos];
      return [
        [-medio, y, z + w],
        [medio, y, z + w],
      ];
    }),
    color,
  );
};

type CorteDeMoto = readonly [z: number, medio: number, abajo: number, arriba: number];

/** Las dos puntas y el corte más ancho. */
const deLejos = (cortes: readonly CorteDeMoto[]): readonly CorteDeMoto[] => {
  const ancho = cortes.slice(1, -1).toSorted((a, b) => b[1] - a[1])[0];
  return cortes.filter((corte, i) => i === 0 || i === cortes.length - 1 || corte === ancho);
};

/** Medio corte de abajo hacia arriba: partes del ancho y del alto. */
const PANZA = [
  [0.65, 0],
  [0.93, 0.18],
  [1, 0.45],
  [0.88, 0.75],
  [0.5, 1],
] as const;

/** Un volumen redondeado, con la panza a media altura: un tanque, una cola. De lejos, de cuatro lados. */
const panzudo = (cortes: readonly CorteDeMoto[], color: number, fino: boolean): Pieza =>
  casco(
    (fino ? cortes : deLejos(cortes)).map(([z, medio, abajo, arriba]): Medida[] => {
      if (!fino) {
        return [
          [-medio, abajo, z],
          [-medio * 0.7, arriba, z],
          [medio * 0.7, arriba, z],
          [medio, abajo, z],
        ];
      }
      const derecha = PANZA.map(
        ([ancho, alto]): Medida => [medio * ancho, abajo + (arriba - abajo) * alto, z],
      );
      return [...derecha, ...derecha.map(([x, y]): Medida => [-x, y, z]).reverse()];
    }),
    color,
  );

const manubrio = (y: number, z: number, medio: number, fino: boolean): Pieza[] => {
  if (!fino) {
    const [punta, centro] = [z - 0.07, z];
    return aLosLados(1, (lado) =>
      vara(
        [
          [0, y + 0.01, centro],
          [lado * medio, y, punta],
        ],
        0.018,
        NEGRO,
        3,
      ),
    );
  }
  return [
    vara(
      [
        [-medio, y, z - 0.07],
        [-medio * 0.55, y + 0.01, z],
        [medio * 0.55, y + 0.01, z],
        [medio, y, z - 0.07],
      ],
      0.014,
      0x3a3d40,
      4,
    ),
    ...aLosLados(1, (lado) =>
      vara(
        [
          [lado * (medio - 0.1), y, z - 0.055],
          [lado * (medio + 0.02), y, z - 0.075],
        ],
        0.021,
        NEGRO,
        5,
      ),
    ),
  ];
};

const espejos = (y: number, z: number): Pieza[] => [
  ...aLosLados(1, (lado) =>
    vara(
      [
        [lado * 0.24, y, z],
        [lado * 0.31, y + 0.16, z - 0.02],
      ],
      0.008,
      NEGRO,
      3,
    ),
  ),
  ...aLosLados(0.33, (x) => caja([x, y + 0.19, z - 0.02], [0.13, 0.075, 0.025], NEGRO)),
];

/** Las direccionales, la placa y su soporte. */
const cola = (y: number, z: number, cuelgaDe: number): Pieza[] => [
  vara(
    [
      [0, cuelgaDe, z + 0.16],
      [0, y - 0.16, z + 0.015],
    ],
    0.028,
    NEGRO,
    4,
  ),
  caja([0, y - 0.03, z + 0.045], [0.24, 0.018, 0.02], NEGRO),
  caja([0, y - 0.16, z], [0.2, 0.13, 0.014], PLACA_PARTICULAR),
  ...aLosLados(0.13, (x) => caja([x, y - 0.03, z + 0.04], [0.07, 0.035, 0.04], DIRECCIONAL)),
];

/** La pata de los dos lados, abierta en el piso. */
const pata = (alto: number): Pieza[] =>
  aLosLados(1, (lado) =>
    vara(
      [
        [lado * 0.07, alto, -0.24],
        [lado * 0.15, 0.015, -0.3],
      ],
      0.014,
      NEGRO,
      3,
    ),
  );

interface Moto {
  /** Si falta, está parqueada: nadie va en ella y se apoya en su pata. */
  readonly ropa?: Ropa;
  /** La de quien va atrás, si van dos. */
  readonly pareja?: Ropa;
  /** El color del cajón de domicilios. */
  readonly caja?: number;
  readonly pinturas: readonly number[];
}

/** Lo que cambia entre la de trabajo y la deportiva. */
interface DeCalle {
  readonly rueda: Rueda;
  readonly postura: Postura;
  readonly manubrio: readonly [y: number, z: number, medio: number];
  /** A qué altura queda la punta de atrás: de ahí cuelga la placa. */
  readonly cola: number;
  readonly fijas: (fino: boolean) => Pieza[];
  readonly pintadas: (fino: boolean) => Pieza[];
  readonly luces: readonly Pieza[];
  readonly stop: Pieza;
}

const EJES = [-0.64, 0.67] as const;

const motor = (fino: boolean): Pieza[] => [
  ...(fino
    ? [
        cilindro([0, 0.37, -0.02], 0.135, 0.25, 8, MOTOR),
        caja([0, 0.56, 0.1], [0.15, 0.26, 0.16], 0x45494c),
        ...[0.5, 0.55, 0.6, 0.65].map((y) => caja([0, y, 0.1], [0.2, 0.014, 0.21], CROMO)),
        cilindro([0.03, 0.37, -0.05], 0.09, 0.27, 8, CROMO),
        // El marco: baja por delante del motor y sigue por debajo.
        vara(
          [
            [0, 0.86, 0.4],
            [0, 0.42, 0.25],
            [0, 0.23, 0.12],
            [0, 0.23, -0.2],
          ],
          0.02,
          NEGRO,
          5,
        ),
        // Los posapiés.
        ...aLosLados(0.17, (x) => caja([x, 0.29, -0.02], [0.14, 0.025, 0.04], NEGRO)),
      ]
    : [caja([0, 0.46, 0.02], [0.2, 0.44, 0.28], MOTOR)]),
];

const horquilla = (medio: number, grueso: number, fino: boolean): Pieza[] =>
  aLosLados(medio, (x) => ({
    forma: 'tubo',
    puntos: [
      [[x, 0.3, EJES[1]], grueso * 1.35],
      ...(fino
        ? ([
            [[x, 0.56, 0.575], grueso * 1.3],
            [[x, 0.57, 0.57], grueso * 0.85],
          ] as const)
        : []),
      [[x, 0.97, 0.42], grueso * 0.85],
    ],
    lados: fino ? 6 : 3,
    color: CROMO,
  }));

const tijera = (): Pieza[] =>
  aLosLados(0.085, (x) =>
    vara(
      [
        [x, 0.36, -0.1],
        [x, 0.3, EJES[0]],
      ],
      0.024,
      0x3a3d40,
      5,
    ),
  );

/** Flaca, de asiento largo y plano, farol redondo y escape a todo lo largo. */
const deTrabajo: DeCalle = {
  rueda: { radio: 0.3, grueso: 0.04, brazos: 10 },
  postura: DERECHO,
  manubrio: [1.05, 0.4, 0.36],
  cola: 0.78,
  fijas: (fino) => [
    ...motor(fino),
    ...horquilla(0.075, 0.018, fino),
    ...(fino ? tijera() : []),
    ...(fino
      ? [
          guardabarros(EJES[1], 0.3, [0.04, 0.42], 0.055, CROMO),
          guardabarros(EJES[0], 0.3, [0.24, 0.46], 0.065, NEGRO),
        ]
      : []),
    fino
      ? panzudo(
          [
            [-0.8, 0.09, 0.77, 0.86],
            [-0.5, 0.13, 0.76, 0.85],
            [-0.15, 0.12, 0.74, 0.82],
            [0.02, 0.08, 0.75, 0.83],
          ],
          ASIENTO,
          fino,
        )
      : caja([0, 0.8, -0.46], [0.22, 0.1, 0.98], ASIENTO),
    // El farol redondo, con su concha.
    {
      forma: 'tubo',
      puntos: [
        [[0, 0.93, 0.43], 0.05],
        ...(fino ? ([[[0, 0.93, 0.5], 0.095]] as const) : []),
        [[0, 0.93, 0.565], 0.1],
      ],
      lados: fino ? 10 : 5,
      color: CROMO,
    },
    // El escape.
    {
      forma: 'tubo',
      puntos: [
        [[0.13, 0.27, 0.02], 0.022],
        ...(fino ? ([[[0.15, 0.28, -0.16], 0.03]] as const) : []),
        [[0.16, 0.31, -0.3], 0.045],
        [[0.18, 0.38, -0.86], 0.045],
      ],
      lados: fino ? 8 : 3,
      color: CROMO,
    },
    // La parrilla, donde se amarra la carga.
    ...(fino
      ? [
          ...aLosLados(0.1, (x) =>
            vara(
              [
                [x, 0.86, -0.62],
                [x, 0.89, -1.0],
              ],
              0.01,
              CROMO,
              4,
            ),
          ),
          caja([0, 0.89, -0.88], [0.24, 0.014, 0.2], CROMO),
        ]
      : []),
    ...(fino
      ? [
          vara(
            [
              [0.05, 0.6, 0.19],
              [0.09, 0.42, 0.29],
              [0.12, 0.28, 0.2],
              [0.13, 0.27, 0.02],
            ],
            0.02,
            CROMO,
            6,
          ),
          // Los dos amortiguadores de atrás.
          ...aLosLados(0.115, (x) =>
            vara(
              [
                [x, 0.34, -0.6],
                [x, 0.72, -0.46],
              ],
              0.028,
              CROMO,
              6,
            ),
          ),
          caja([-0.11, 0.34, -0.36], [0.02, 0.09, 0.56], NEGRO),
          caja([0, 1.06, 0.46], [0.2, 0.05, 0.09], NEGRO),
          ...aLosLados(0.17, (x) => caja([x, 0.93, 0.47], [0.08, 0.045, 0.045], DIRECCIONAL)),
        ]
      : []),
  ],
  pintadas: (fino) => [
    panzudo(
      [
        [-0.06, 0.07, 0.75, 0.84],
        [0.04, 0.125, 0.7, 0.92],
        [0.2, 0.145, 0.69, 0.97],
        [0.35, 0.125, 0.73, 0.96],
        [0.43, 0.06, 0.8, 0.89],
      ],
      PINTADO,
      fino,
    ),
    // Las tapas de los lados y la colita.
    ...(fino
      ? aLosLados(0.105, (x) => caja([x, 0.64, -0.24], [0.03, 0.18, 0.3], PINTADO))
      : [caja([0, 0.64, -0.24], [0.22, 0.18, 0.3], PINTADO)]),
    ...(fino
      ? [
          panzudo(
            [
              [-0.95, 0.06, 0.74, 0.82],
              [-0.7, 0.1, 0.69, 0.79],
              [-0.38, 0.1, 0.68, 0.77],
            ],
            PINTADO,
            fino,
          ),
        ]
      : []),
  ],
  luces: [redondel([0, 0.93, 0.575], 0.088, LUZ, true)],
  stop: caja([0, 0.79, -0.97], [0.15, 0.08, 0.05], FRENO),
};

/** Tanque ancho con aletas, cola levantada, llantas gordas y farol de pico. */
const deportiva: DeCalle = {
  rueda: { radio: 0.3, grueso: 0.056, brazos: 5 },
  postura: INCLINADO,
  manubrio: [1.0, 0.44, 0.35],
  cola: 0.92,
  fijas: (fino) => [
    ...motor(fino),
    ...horquilla(0.095, 0.024, fino),
    ...(fino ? tijera() : []),
    ...(fino ? [guardabarros(EJES[1], 0.3, [0.1, 0.36], 0.07, NEGRO)] : []),
    panzudo(
      [
        [-0.42, 0.1, 0.78, 0.88],
        [-0.2, 0.14, 0.75, 0.83],
        [0.0, 0.09, 0.75, 0.84],
      ],
      ASIENTO,
      fino,
    ),
    panzudo(
      [
        [-0.86, 0.07, 0.95, 1.0],
        [-0.62, 0.11, 0.88, 0.96],
        [-0.42, 0.12, 0.84, 0.92],
      ],
      ASIENTO,
      fino,
    ),
    // El escape corto y grueso, y el pechito debajo del motor.
    {
      forma: 'tubo',
      puntos: [
        [[0.12, 0.3, -0.02], 0.03],
        ...(fino ? ([[[0.15, 0.32, -0.16], 0.062]] as const) : []),
        [[0.18, 0.45, -0.52], 0.06],
      ],
      lados: fino ? 8 : 3,
      color: 0x3a3d40,
    },
    caja([0, 0.26, 0.08], [0.22, 0.12, 0.4], NEGRO),
    ...(fino
      ? [
          vara(
            [
              [0.05, 0.6, 0.19],
              [0.09, 0.4, 0.3],
              [0.11, 0.26, 0.2],
              [0.12, 0.3, -0.02],
            ],
            0.022,
            CROMO,
            6,
          ),
          vara(
            [
              [0, 0.42, -0.32],
              [0, 0.74, -0.22],
            ],
            0.035,
            0xb3262b,
            6,
          ),
          caja([0, 1.03, 0.5], [0.17, 0.07, 0.05], NEGRO),
          ...aLosLados(0.18, (x) => caja([x, 0.86, 0.47], [0.1, 0.03, 0.045], DIRECCIONAL)),
        ]
      : []),
  ],
  pintadas: (fino) => [
    panzudo(
      [
        [-0.08, 0.08, 0.75, 0.86],
        [0.04, 0.15, 0.7, 0.97],
        [0.22, 0.175, 0.7, 1.02],
        [0.36, 0.14, 0.76, 0.98],
        [0.44, 0.07, 0.82, 0.92],
      ],
      PINTADO,
      fino,
    ),
    // Las aletas que bajan del tanque hacia el radiador.
    ...aLosLados(1, (lado) => {
      const cara = (x: number): readonly [Medida, Medida, Medida, Medida] => [
        [x * lado, 0.86, 0.08],
        [x * lado, 0.92, 0.42],
        [x * lado * 1.05, 0.74, 0.47],
        [x * lado * 0.9, 0.52, 0.26],
      ];
      const [arribaAtras, arriba, frente, abajo] = cara(0.165);
      return fino
        ? casco([cara(0.125), cara(0.165)], PINTADO)
        : pegado(
            [
              [arribaAtras, arriba],
              [abajo, frente],
            ],
            PINTADO,
          );
    }),
    panzudo(
      [
        [-0.95, 0.035, 0.92, 0.97],
        [-0.66, 0.1, 0.78, 0.9],
        [-0.28, 0.115, 0.67, 0.8],
      ],
      PINTADO,
      fino,
    ),
    // La careta del farol.
    casco(
      [
        [0.74, 0.05, 0.57],
        [0.88, 0.12, 0.54],
        [1.04, 0.085, 0.46],
      ].map(([y = 0, medio = 0, z = 0]): Medida[] => [
        [-medio, y, z - 0.1],
        [medio, y, z - 0.1],
        [medio * 0.75, y, z],
        [-medio * 0.75, y, z],
      ]),
      PINTADO,
    ),
  ],
  luces: [
    pegado(
      [
        [
          [-0.045, 0.78, 0.578],
          [0.045, 0.78, 0.578],
        ],
        [
          [-0.1, 0.9, 0.545],
          [0.1, 0.9, 0.545],
        ],
      ],
      LUZ,
    ),
  ],
  stop: caja([0, 0.92, -0.95], [0.12, 0.05, 0.04], FRENO),
};

function deCalle(clase: DeCalle, { ropa, pareja, caja: baul, pinturas }: Moto): ModeloDeVehiculo {
  const [y, z, medio] = clase.manubrio;
  // Dos personas no caben con todo el detalle.
  const deCerca = pareja ? 'medio' : 'cerca';
  const version = (
    fino: boolean,
    detalle: Detalle = fino ? deCerca : 'lejos',
  ): PiezasDeVehiculo => ({
    fijas: [
      ...(fino ? [] : EJES.flatMap((eje) => ruedaDeLejos(eje, clase.rueda))),
      ...clase.fijas(fino),
      ...manubrio(y, z, medio, fino),
      ...(ropa ? sentado(ropa, clase.postura, detalle) : []),
      ...(ropa || fino ? [] : pata(clase.rueda.radio)),
      ...(pareja ? sentado(pareja, DE_PARRILLERO, detalle, true) : []),
      ...(baul === undefined ? [] : cajon([0, 0.9, -0.8], baul, fino)),
      ...(fino ? [...espejos(y, z), ...cola(0.76, -1.0, clase.cola)] : []),
    ],
    pintadas: clase.pintadas(fino),
    luces: fino ? clase.luces : [...clase.luces, clase.stop],
  });
  const cerca: PiezasDeCerca = {
    ...version(true),
    stops: [clase.stop],
    rodaje: rodajeDeMoto(EJES, clase.rueda),
    ...(!ropa && { pata: pata(clase.rueda.radio) }),
  };
  return {
    ...{ cerca, lejos: version(false), pinturas },
    ...(!ropa && { conductor: conductor(DE_QUIEN_JUEGA, clase.postura) }),
  };
}

/** Llantas chiquitas, escudo adelante, plataforma para los pies y todo el motor tapado. */
function automatica({ ropa, pinturas }: Moto): ModeloDeVehiculo {
  const llanta: Rueda = { radio: 0.24, grueso: 0.058, brazos: 5 };
  const [atras, adelante] = [-0.62, 0.66];
  const stop = caja([0, 0.79, -0.98], [0.16, 0.07, 0.04], FRENO);
  const version = (fino: boolean): PiezasDeVehiculo => ({
    fijas: [
      ...(fino ? [] : [atras, adelante].flatMap((z) => ruedaDeLejos(z, llanta))),
      // El asiento, con un escalón para quien va atrás.
      panzudo(
        [
          [-0.88, 0.09, 0.84, 0.92],
          [-0.52, 0.15, 0.82, 0.91],
          [-0.44, 0.16, 0.78, 0.83],
          [-0.2, 0.15, 0.76, 0.81],
          [-0.02, 0.09, 0.75, 0.79],
        ],
        ASIENTO,
        fino,
      ),
      // La plataforma, y el motor junto a la llanta de atrás.
      caja([0, 0.29, 0.13], [0.32, 0.06, 0.44], NEGRO),
      caja([-0.13, 0.27, -0.4], [0.09, 0.17, 0.5], MOTOR),
      {
        forma: 'tubo',
        puntos: [
          [[0.16, 0.29, -0.28], 0.035],
          [[0.17, 0.31, -0.36], 0.062],
          [[0.19, 0.38, -0.8], 0.058],
        ],
        lados: fino ? 8 : 3,
        color: 0x3a3d40,
      },
      ...(fino ? [guardabarros(adelante, 0.24, [0.05, 0.42], 0.075, NEGRO)] : []),
      ...aLosLados(0.085, (x) =>
        vara(
          [
            [x, 0.24, adelante],
            [x, 0.5, 0.52],
          ],
          0.022,
          0x3a3d40,
          fino ? 5 : 3,
        ),
      ),
      ...manubrio(1.03, 0.32, 0.33, fino),
      // El parabrisas chiquito, ahumado.
      pegado(
        [
          [1.0, 0.13, 0.42],
          [1.1, 0.11, 0.36],
          [1.19, 0.06, 0.32],
        ].map(([y = 0, medio = 0, z = 0]): Medida[] => [
          [-medio, y, z - 0.04],
          [0, y, z],
          [medio, y, z - 0.04],
        ]),
        0x39444c,
      ),
      ...(ropa ? sentado(ropa, EN_SILLA, fino ? 'cerca' : 'lejos') : []),
      ...(ropa || fino ? [] : pata(llanta.radio)),
      ...(fino
        ? [
            ...espejos(1.03, 0.32),
            ...cola(0.72, -1.0, 0.8),
            ...aLosLados(0.1, (x) =>
              vara(
                [
                  [x, 0.27, -0.6],
                  [x, 0.62, -0.68],
                ],
                0.028,
                CROMO,
                6,
              ),
            ),
            // La manija de quien va atrás.
            vara(
              [
                [-0.12, 0.88, -0.72],
                [-0.1, 0.92, -0.98],
                [0.1, 0.92, -0.98],
                [0.12, 0.88, -0.72],
              ],
              0.014,
              CROMO,
              4,
            ),
            caja([0, 1.02, 0.34], [0.2, 0.05, 0.1], NEGRO),
          ]
        : []),
    ],
    pintadas: [
      // El cuerpo de atrás, que baja hasta la plataforma.
      panzudo(
        [
          [-0.98, 0.05, 0.76, 0.85],
          [-0.72, 0.15, 0.6, 0.84],
          [-0.42, 0.18, 0.42, 0.8],
          [-0.1, 0.16, 0.33, 0.77],
          [-0.04, 0.12, 0.33, 0.72],
        ],
        PINTADO,
        fino,
      ),
      // El escudo, con el pico hacia adelante.
      casco(
        [
          [0.3, 0.13, 0.32, 0.4],
          ...(fino ? [[0.52, 0.19, 0.3, 0.52]] : []),
          [0.78, 0.2, 0.27, 0.62],
          ...(fino ? [[0.93, 0.15, 0.25, 0.5]] : []),
          [1.02, 0.09, 0.27, 0.42],
        ].map(([y = 0, medio = 0, atrasDe = 0, punta = 0]): Medida[] => [
          [-medio, y, atrasDe],
          [medio, y, atrasDe],
          [medio, y, atrasDe + 0.08],
          [medio * 0.35, y, punta],
          [-medio * 0.35, y, punta],
          [-medio, y, atrasDe + 0.08],
        ]),
        PINTADO,
      ),
    ],
    luces: [
      ...aLosLados(1, (lado) =>
        pegado(
          [
            [
              [lado * 0.02, 0.8, 0.622],
              [lado * 0.075, 0.8, 0.612],
              [lado * 0.165, 0.84, 0.43],
            ],
            [
              [lado * 0.02, 0.87, 0.568],
              [lado * 0.07, 0.87, 0.56],
              [lado * 0.15, 0.9, 0.42],
            ],
          ],
          LUZ,
        ),
      ),
      ...(fino ? [] : [stop]),
    ],
  });
  const cerca: PiezasDeCerca = {
    ...version(true),
    stops: [stop],
    rodaje: rodajeDeMoto([atras, adelante], llanta),
    ...(!ropa && { pata: pata(llanta.radio) }),
  };
  return {
    ...{ cerca, lejos: version(false), pinturas },
    ...(!ropa && { conductor: conductor(DE_QUIEN_JUEGA, EN_SILLA) }),
  };
}

const PIEL = 0xa9764f;
const PIEL_OSCURA = 0x8b5a3a;
const PINTURAS = [0x1d1f22, 0x1d1f22, 0xb3262b, 0x1f4a8a, 0x6d7276];
const DE_DEPORTIVA = [0xb3262b, 0x1d1f22, 0x2456a6, 0xd9d8d3];
const DE_AUTOMATICA = [0x1d1f22, 0xd9d8d3, 0x6d7276, 0xb3262b, 0x2f6f7a];

export const modelosDeMoto = {
  moto: deCalle(deTrabajo, {
    ropa: { arriba: 0x2e3a4a, abajo: 0x34404f, manos: PIEL },
    pinturas: PINTURAS,
  }),
  motoDeDos: deCalle(deTrabajo, {
    ropa: { arriba: 0x6b7178, abajo: 0x4d463c, manos: PIEL },
    pareja: { arriba: 0x2f6b6e, abajo: 0x26282d, manos: PIEL_OSCURA },
    pinturas: PINTURAS,
  }),
  deportiva: deCalle(deportiva, {
    ropa: { arriba: 0x2b2d31, abajo: 0x3b4a61, manos: PIEL, casco: 0x8e2a26 },
    pinturas: DE_DEPORTIVA,
  }),
  domicilio: deCalle(deTrabajo, {
    ropa: { arriba: 0x4d5a46, abajo: 0x2b2d31, manos: PIEL_OSCURA },
    caja: 0x2f5f9e,
    pinturas: PINTURAS,
  }),
  automatica: automatica({
    ropa: { arriba: 0xb9b2a4, abajo: 0x3b4a61, manos: PIEL, casco: 0xd9d8d3 },
    pinturas: DE_AUTOMATICA,
  }),
  motoSola: deCalle(deTrabajo, { pinturas: PINTURAS }),
  deportivaSola: deCalle(deportiva, { pinturas: DE_DEPORTIVA }),
  automaticaSola: automatica({ pinturas: DE_AUTOMATICA }),
};
