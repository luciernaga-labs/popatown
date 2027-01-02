import type {
  Medida,
  ModeloDeVehiculo,
  Pieza,
  PiezasDeCerca,
  PiezasDeVehiculo,
} from '@popatown/core';
import { caja, vara } from '../objetos/formas.ts';
import {
  AMBAR,
  aLosLados,
  alFrente,
  aro,
  calco,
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
  torneado,
  varas,
} from './formas.ts';
import {
  brazosSueltos,
  cajon,
  conductor,
  DE_PARRILLERO,
  DERECHO,
  EN_SILLA,
  INCLINADO,
  type Postura,
  type Ropa,
  sentado,
} from './jinetes.ts';
import { leerCurva, type Par } from './piel.ts';

const ASIENTO = 0x232325;
const MOTOR = 0x6a6f73;
const GRAFITO = 0x33363a;
const CROMO = 0x9a9fa3;
const ESPEJO = 0x8fa0ab;

interface Rueda {
  readonly radio: number;
  /** Medio grueso del caucho. */
  readonly grueso: number;
  /** Con radios de alambre o con brazos de aluminio. */
  readonly brazos: number;
}

/** Va en el origen, para que gire. */
const ruedaDeMoto = ({ radio, grueso, brazos }: Rueda): Pieza[] => {
  const centro: Medida = [0, 0, 0];
  const alambre = brazos > 6;
  const rin = radio - grueso * 1.75;
  const color = alambre ? CROMO : GRAFITO;
  return [
    caucho(radio, grueso, rin, 16),
    aro(grueso * 0.8, rin, 16, color),
    ...radios(centro, rin, alambre ? 0.0045 : 0.022, brazos, color),
    cilindro(centro, 0.045, 0.13, 5, MOTOR),
    // El disco del freno.
    redondel([-0.058, 0, 0], radio * 0.34, 0x676b6e),
  ];
};

/** De lejos basta un disco, que no gira. */
const ruedaDeLejos = (z: number, { radio, grueso, brazos }: Rueda): Pieza[] => [
  cilindro([0, radio, z], radio, grueso * 1.6, 12, LLANTA),
  ...aLosLados(grueso * 0.8 + 0.008, (x) =>
    redondel([x, radio, z], (radio - grueso * 2) * 0.85, brazos > 6 ? 0x8b8f93 : 0x4a4e52),
  ),
];

/** Abombado sobre la llanta. Los ángulos van en vueltas: 0 es adelante y 0,25 arriba. */
const guardabarros = (
  z: number,
  radio: number,
  [desde, hasta]: Par,
  medio: number,
  color: number,
): Pieza => {
  const partes = 6;
  return calco(
    Array.from({ length: partes + 1 }, (_, i): Medida[] => {
      const angulo = (desde + ((hasta - desde) * i) / partes) * Math.PI * 2;
      return [-1, -0.6, 0.6, 1].map((parte) => {
        const lejos = radio + 0.03 - 0.035 * parte ** 4;
        return [medio * parte, radio + Math.sin(angulo) * lejos, z + Math.cos(angulo) * lejos];
      });
    }),
    color,
    [0, radio, z],
  );
};

type CorteDeMoto = readonly [z: number, medio: number, abajo: number, arriba: number];

/** Medio corte de abajo hacia arriba: partes del ancho y del alto. */
const PANZA: readonly Par[] = [
  [0.55, 0],
  [0.88, 0.12],
  [1, 0.4],
  [0.94, 0.68],
  [0.68, 0.9],
  [0.25, 1],
];
/** Más plano arriba: un asiento. */
const COJIN: readonly Par[] = [
  [0.8, 0],
  [1, 0.35],
  [0.95, 0.75],
  [0.7, 1],
];

/** Un volumen redondeado que pasa curvo por esos cortes: un tanque, una cola. De lejos, de cuatro lados. */
const panzudo = (
  cortes: readonly CorteDeMoto[],
  color: number,
  fino: boolean,
  corte = PANZA,
  partes = 7,
): Pieza => {
  const [primero, ultimo] = [cortes[0], cortes.at(-1)];
  if (!primero || !ultimo) return casco([], color);
  const ancho = cortes.toSorted((a, b) => b[1] - a[1])[0] ?? primero;
  const enZ = (campo: 1 | 2 | 3, z: number) =>
    leerCurva(
      cortes.map((uno): Par => [uno[0], uno[campo]]),
      z,
    );
  const zetas = fino
    ? Array.from(
        { length: partes },
        (_, i) => primero[0] + ((ultimo[0] - primero[0]) * i) / (partes - 1),
      )
    : [primero[0], ancho[0], ultimo[0]];
  const mitad = fino
    ? corte
    : ([
        [1, 0],
        [0.7, 1],
      ] as const);
  return casco(
    zetas.map((z) => {
      const [medio, abajo, arriba] = [enZ(1, z), enZ(2, z), enZ(3, z)];
      const derecha = mitad.map(([x, y]): Medida => [medio * x, abajo + (arriba - abajo) * y, z]);
      return [...derecha, ...derecha.map(([x, y]): Medida => [-x, y, z]).reverse()];
    }),
    color,
  );
};

/** Una tapa con el borde biselado a los dos lados: pares de altura y `z`. */
const tapas = (x: number, puntos: readonly Par[], color: number): Pieza[] => {
  const centro = puntos.reduce(
    ([y, z], uno): Par => [y + uno[0] / puntos.length, z + uno[1] / puntos.length],
    [0, 0] as Par,
  );
  const plano = (en: number, parte: number) =>
    puntos.map(
      ([y, z]): Medida => [
        en,
        centro[0] + (y - centro[0]) * parte,
        centro[1] + (z - centro[1]) * parte,
      ],
    );
  return aLosLados(1, (lado) =>
    casco([plano(lado * (x - 0.02), 1), plano(lado * (x + 0.014), 0.86)], color),
  );
};

/** El tubo, los puños, las manijas y los espejos. */
const timon = (y: number, z: number, medio: number, fino: boolean): Pieza[] => {
  if (!fino) {
    return varas(
      [
        [0, y + 0.01, z],
        [medio, y, z - 0.07],
      ],
      0.018,
      NEGRO,
      3,
    );
  }
  return [
    vara(
      [
        [-medio, y, z - 0.07],
        [-medio * 0.6, y + 0.01, z - 0.02],
        [-medio * 0.25, y - 0.02, z + 0.015],
        [medio * 0.25, y - 0.02, z + 0.015],
        [medio * 0.6, y + 0.01, z - 0.02],
        [medio, y, z - 0.07],
      ],
      0.012,
      CROMO,
      5,
    ),
    ...varas(
      [
        [medio - 0.1, y + 0.002, z - 0.055],
        [medio + 0.025, y, z - 0.077],
      ],
      0.02,
      NEGRO,
      6,
    ),
    // Los mandos, y la manija delante de cada puño.
    ...aLosLados(medio - 0.125, (x) =>
      caja([x, y + 0.006, z - 0.042], [0.045, 0.045, 0.05], NEGRO),
    ),
    ...varas(
      [
        [medio - 0.13, y, z - 0.015],
        [medio - 0.03, y - 0.004, z + 0.0],
        [medio + 0.02, y - 0.006, z - 0.022],
      ],
      0.007,
      CROMO,
      3,
    ),
    ...varas(
      [
        [medio - 0.12, y, z - 0.04],
        [medio - 0.07, y + 0.13, z - 0.05],
      ],
      0.0065,
      NEGRO,
      3,
    ),
    ...aLosLados(medio - 0.045, (x) => alFrente([x, y + 0.16, z - 0.06], ESPALDA, 8, NEGRO)),
    ...aLosLados(medio - 0.045, (x) => luna([x, y + 0.16, z - 0.07])),
  ];
};
/** La concha de un espejo, de la luna hacia adelante. */
const ESPALDA = [
  [-0.008, 0.056],
  [0.012, 0.05],
  [0.024, 0.02],
] as const;
const luna = ([x, y, z]: Medida): Pieza =>
  calco(
    [
      [-0.045, 0.02],
      [-0.02, 0.046],
      [0.02, 0.046],
      [0.045, 0.02],
    ].map(([alto = 0, medio = 0]): Medida[] => [
      [x - medio, y + alto, z],
      [x + medio, y + alto, z],
    ]),
    ESPEJO,
    [x, y, z + 1],
  );

/** Las dos barras, las mesas que las juntan y el eje. Van de la llanta al manubrio. */
const horquilla = (
  [y, z]: Par,
  medio: number,
  [grueso, abajo, arriba]: readonly [number, number, number],
  fino: boolean,
): Pieza[] => {
  const [alto, atras] = [0.97, 0.42];
  const en = (parte: number, x: number): Medida => [
    x,
    y + (alto - y) * parte,
    z + (atras - z) * parte,
  ];
  if (!fino) return varas([en(0, medio), en(1, medio)], grueso, arriba, 3);
  return [
    ...varas([en(-0.03, medio), en(0.45, medio)], grueso * 1.35, abajo, 7),
    ...varas([en(0.42, medio), en(1.04, medio)], grueso * 0.85, arriba, 6),
    ...[0.72, 1].map((parte) =>
      caja(en(parte, 0), [medio * 2 + grueso * 3, 0.028, 0.062], GRAFITO),
    ),
    caja([0, y, z], [medio * 2 + 0.08, 0.028, 0.028], CROMO),
  ];
};

/** El reloj, echado hacia quien maneja. */
const tablero = (y: number, z: number): Pieza[] => {
  const mira = Math.PI * 0.62;
  const concha = [
    [-0.05, 0.035],
    [-0.02, 0.06],
    [0.01, 0.062],
  ] as const;
  const caratula = [
    [0.008, 0.05],
    [0.013, 0.05],
  ] as const;
  return [
    alFrente([0, y, z], concha, 8, NEGRO, mira),
    alFrente([0, y, z], caratula, 8, 0xb9c0c2, mira),
  ];
};

/** La placa y su soporte. Las direccionales van aparte. */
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
  caja([0, y - 0.16, z + 0.006], [0.215, 0.145, 0.012], NEGRO),
  caja([0, y - 0.16, z], [0.195, 0.125, 0.014], PLACA_PARTICULAR),
];
const COLA = { y: 0.76, z: -1.0 };

const direccional = (x: number, y: number, z: number): Pieza =>
  alFrente(
    [x, y, z],
    [
      [-0.025, 0.028],
      [0.02, 0.022],
    ],
    6,
    AMBAR,
  );
const direccionalesDeAtras = ([1, -1] as const).map((lado) => [
  direccional(lado * 0.14, COLA.y - 0.03, COLA.z + 0.045),
]);

/** La pata, a la izquierda y abierta en el piso. */
const pata = (alto: number): Pieza[] => [
  vara(
    [
      [0.07, alto, -0.2],
      [0.17, 0.015, -0.3],
      [0.2, 0.015, -0.3],
    ],
    0.013,
    NEGRO,
    4,
  ),
];

/** El amortiguador. `rico` trae el resorte. */
const amortiguador = (
  abajo: Medida,
  arriba: Medida,
  grueso: number,
  color: number,
  rico: boolean,
): Pieza => {
  const gruesos = rico ? [0.5, 0.5, 1, 0.7, 1, 0.7, 1, 0.7, 1] : [0.5, 1, 1];
  return {
    forma: 'tubo',
    puntos: gruesos.map((parte, i) => {
      const va = i / (gruesos.length - 1);
      const en = (eje: 0 | 1 | 2) => abajo[eje] + (arriba[eje] - abajo[eje]) * va;
      return [[en(0), en(1), en(2)], grueso * parte] as const;
    }),
    lados: 5,
    color,
  };
};

interface Moto {
  /** Si falta, está parqueada: nadie va en ella y se apoya en su pata. */
  readonly ropa?: Ropa;
  /** La de quien va atrás, si van dos. */
  readonly pareja?: Ropa;
  /** El color del cajón de domicilios. */
  readonly caja?: number;
  readonly pinturas: readonly number[];
}

type Partes = Partial<PiezasDeVehiculo>;

/** Cuánto detalle lleva: 2 es con todo, 1 con alguien encima y 0 con dos, que ya tapan buena parte. */
type Lujo = 0 | 1 | 2;

/** Lo que cambia de una clase a otra. */
interface Clase {
  readonly rueda: Rueda;
  /** Dónde van las llantas, la de atrás primero. */
  readonly ejes: readonly [atras: number, adelante: number];
  readonly inclinacion: number;
  readonly postura: Postura;
  /** Lo que voltea con la llanta de adelante. */
  readonly manubrio: (fino: boolean) => Partes;
  readonly cuerpo: (fino: boolean, lujo: Lujo) => Partes;
  readonly stop: Pieza;
}

const EJES = [-0.64, 0.67] as const;

/** La caja de cambios y los tubos del marco: con dos encima no se ven. */
const bajoElAsiento: readonly Pieza[] = [
  cilindro([0.01, 0.35, -0.16], 0.09, 0.2, 7, 0x54595d),
  ...varas(
    [
      [0.085, 0.74, -0.14],
      [0.085, 0.42, -0.25],
      [0.051, 0.22, -0.2],
    ],
    0.018,
    NEGRO,
    4,
  ),
];

/** El motor, el marco, la tijera y la cadena: lo que va debajo del tanque. */
const mecanica = (fino: boolean, lujo: Lujo): Pieza[] =>
  fino
    ? [
        // El cárter, con una tapa redonda a cada lado.
        torneado(
          [0, 0.36, 0],
          [
            [-0.13, 0.098],
            [-0.07, 0.135],
            [0.07, 0.135],
            [0.13, 0.098],
          ],
          10,
          MOTOR,
        ),
        // El cilindro con sus aletas y la culata.
        caja([0, 0.57, 0.09], [0.13, 0.2, 0.14], GRAFITO),
        ...(lujo === 2 ? [0.495, 0.535, 0.575, 0.615] : [0.5, 0.56, 0.62]).map((y) =>
          caja([0, y, 0.09], [0.19, 0.016, 0.2], 0x85898d),
        ),
        caja([0, 0.665, 0.09], [0.16, 0.05, 0.17], MOTOR),
        // El carburador y el filtro.
        caja([0, 0.6, -0.08], [0.09, 0.1, 0.2], NEGRO),
        // El marco: baja por delante del motor y sigue por debajo.
        vara(
          [
            [0, 0.86, 0.4],
            [0, 0.42, 0.24],
            [0, 0.21, 0.12],
            [0, 0.21, -0.2],
          ],
          0.02,
          NEGRO,
          5,
        ),
        ...(lujo === 0 ? [] : bajoElAsiento),
        // La tijera.
        ...varas(
          [
            [0.085, 0.35, -0.2],
            [0.085, 0.3, EJES[0] - 0.04],
          ],
          0.022,
          GRAFITO,
          5,
        ),
        // Los posapiés.
        vara(
          [
            [-0.24, 0.29, -0.03],
            [0.24, 0.29, -0.03],
          ],
          0.014,
          NEGRO,
          4,
        ),
        // La cadena con su tapa, a la izquierda.
        caja([0.1, 0.395, -0.4], [0.02, 0.035, 0.46], NEGRO),
        ...(fino && lujo === 2
          ? [
              vara(
                [
                  [0.1, 0.25, -0.63],
                  [0.1, 0.3, -0.17],
                ],
                0.009,
                CROMO,
                3,
              ),
              // El piñón, los pedales y el cable de la bujía.
              redondel([0.1, 0.3, EJES[0]], 0.075, CROMO),
              ...varas(
                [
                  [0.13, 0.33, -0.02],
                  [0.16, 0.27, 0.1],
                  [0.2, 0.28, 0.12],
                ],
                0.009,
                CROMO,
                3,
              ),
              vara(
                [
                  [0.06, 0.68, 0.12],
                  [0.09, 0.74, 0.04],
                  [0.04, 0.72, -0.08],
                ],
                0.008,
                NEGRO,
                3,
              ),
            ]
          : []),
      ]
    : [caja([0, 0.46, 0.02], [0.2, 0.44, 0.28], MOTOR)];

/** El tubo que baja del motor y el silenciador, a la derecha. Los puntos del silenciador van con su radio. */
const exosto = (
  baja: readonly Medida[],
  silenciador: readonly (readonly [Medida, number])[],
  color: number,
  fino: boolean,
): Pieza[] => {
  const [primero, ultimo] = [silenciador[0], silenciador.at(-1)];
  if (!primero || !ultimo) return [];
  const [punta, radio] = ultimo;
  return [
    ...(fino ? [vara(baja, 0.02, CROMO, 6)] : []),
    {
      forma: 'tubo',
      puntos: fino ? [...silenciador, [punta, radio * 0.5]] : [primero, ultimo],
      lados: fino ? 7 : 3,
      color,
    },
  ];
};

/** Flaca, de asiento largo y plano, farol redondo y escape a todo lo largo. */
const deTrabajo: Clase = {
  rueda: { radio: 0.3, grueso: 0.04, brazos: 9 },
  ejes: EJES,
  inclinacion: 0.357,
  postura: DERECHO,
  manubrio: (fino) => ({
    fijas: [
      ...horquilla([0.3, EJES[1]], 0.08, [0.019, 0x7b8084, CROMO], fino),
      ...timon(1.05, 0.4, 0.36, fino),
      // La concha del farol.
      alFrente(
        [0, 0.91, 0.5],
        fino
          ? [
              [-0.07, 0.04],
              [-0.02, 0.088],
              [0.07, 0.1],
              [0.074, 0.088],
            ]
          : [
              [-0.06, 0.05],
              [0.06, 0.1],
            ],
        fino ? 10 : 5,
        fino ? GRAFITO : CROMO,
      ),
      ...(fino
        ? [
            ...tablero(1.05, 0.44),
            ...aLosLados(0.15, (x) => direccional(x, 0.9, 0.47)),
            caja([0, 0.9, 0.46], [0.26, 0.014, 0.014], NEGRO),
          ]
        : []),
    ],
    pintadas: fino ? [guardabarros(EJES[1], 0.3, [0.05, 0.43], 0.062, PINTADO)] : [],
    luces: [
      fino
        ? alFrente(
            [0, 0.91, 0.57],
            [
              [0, 0.086],
              [0.014, 0.055],
            ],
            10,
            LUZ,
          )
        : redondel([0, 0.91, 0.575], 0.088, LUZ, true),
    ],
  }),
  cuerpo: (fino, lujo) => ({
    fijas: [
      ...mecanica(fino, lujo),
      fino && lujo > 0
        ? panzudo(
            [
              [-0.82, 0.08, 0.79, 0.86],
              [-0.55, 0.125, 0.77, 0.87],
              [-0.2, 0.12, 0.75, 0.835],
              [0.02, 0.07, 0.76, 0.83],
            ],
            ASIENTO,
            fino,
            COJIN,
            6,
          )
        : caja([0, 0.8, -0.46], [0.22, 0.1, 0.98], ASIENTO),
      ...exosto(
        [
          [-0.05, 0.6, 0.18],
          [-0.09, 0.42, 0.27],
          [-0.12, 0.28, 0.18],
          [-0.13, 0.27, 0],
        ],
        [
          [[-0.13, 0.27, 0], 0.022],
          [[-0.15, 0.28, -0.2], 0.026],
          [[-0.16, 0.31, -0.32], 0.045],
          [[-0.17, 0.37, -0.78], 0.045],
          [[-0.175, 0.385, -0.86], 0.03],
        ],
        CROMO,
        fino,
      ),
      ...(fino
        ? [
            ...(lujo > 0 ? [guardabarros(EJES[0], 0.3, [0.25, 0.46], 0.065, NEGRO)] : []),
            // Los dos amortiguadores de atrás.
            ...aLosLados(0.12, (x) =>
              amortiguador([x, 0.33, -0.61], [x, 0.72, -0.48], 0.027, GRAFITO, lujo === 2),
            ),
          ]
        : []),
      ...(fino && lujo === 2
        ? [
            ...parrilla,
            // La tapa de la gasolina y los cauchos donde van las rodillas.
            tapon([0, 0.955, 0.2], 0.035, 0.02, CROMO),
            ...aLosLados(0.151, (x) => caja([x, 0.82, 0.2], [0.006, 0.05, 0.16], GRAFITO)),
          ]
        : []),
    ],
    pintadas: [
      panzudo(
        [
          [-0.08, 0.06, 0.76, 0.84],
          [0.04, 0.125, 0.71, 0.915],
          [0.2, 0.15, 0.69, 0.965],
          [0.34, 0.13, 0.72, 0.955],
          [0.43, 0.06, 0.79, 0.89],
        ],
        PINTADO,
        fino,
        PANZA,
        6 + lujo,
      ),
      ...(fino
        ? [
            ...tapas(
              0.115,
              [
                [0.74, -0.08],
                [0.74, -0.42],
                [0.62, -0.46],
                [0.52, -0.26],
                [0.56, -0.12],
              ],
              PINTADO,
            ),
            panzudo(
              [
                [-0.96, 0.05, 0.75, 0.82],
                [-0.7, 0.1, 0.7, 0.79],
                [-0.38, 0.1, 0.69, 0.77],
              ],
              PINTADO,
              fino,
              COJIN,
              4,
            ),
          ]
        : [caja([0, 0.64, -0.24], [0.22, 0.18, 0.3], PINTADO)]),
    ],
  }),
  stop: caja([0, 0.79, -0.97], [0.15, 0.07, 0.05], FRENO),
};

/** Un tapón sobre una superficie que mira al cielo. */
function tapon(centro: Medida, radio: number, alto: number, color: number): Pieza {
  const perfil = [
    [0, radio],
    [alto, radio * 0.85],
  ] as const;
  return alFrente(centro, perfil, 8, color, Math.PI / 2);
}

/** Donde se amarra la carga. */
const parrilla: readonly Pieza[] = [
  vara(
    [
      [0.1, 0.84, -0.6],
      [0.11, 0.9, -0.74],
      [0.1, 0.9, -1.0],
      [-0.1, 0.9, -1.0],
      [-0.11, 0.9, -0.74],
      [-0.1, 0.84, -0.6],
    ],
    0.01,
    GRAFITO,
    4,
  ),
  ...[-0.82, -0.91].map((z) =>
    vara(
      [
        [-0.1, 0.9, z],
        [0.1, 0.9, z],
      ],
      0.007,
      GRAFITO,
      3,
    ),
  ),
];

/** La careta del farol de la deportiva, de abajo hacia arriba. */
const CARETA = [
  [0.74, 0.04, 0.575],
  [0.8, 0.085, 0.575],
  [0.9, 0.115, 0.55],
  [1.0, 0.095, 0.49],
  [1.07, 0.055, 0.43],
] as const;

/** Tanque ancho con aletas, cola levantada, llantas gordas y farol de pico. */
const deportiva: Clase = {
  rueda: { radio: 0.3, grueso: 0.056, brazos: 5 },
  ejes: EJES,
  inclinacion: 0.357,
  postura: INCLINADO,
  manubrio: (fino) => ({
    fijas: [
      ...horquilla([0.3, EJES[1]], 0.098, [0.024, GRAFITO, fino ? 0xa58a4a : GRAFITO], fino),
      ...timon(1.0, 0.44, 0.35, fino),
      ...(fino
        ? [
            guardabarros(EJES[1], 0.3, [0.1, 0.38], 0.075, NEGRO),
            ...tablero(1.03, 0.45),
            ...aLosLados(0.165, (x) => direccional(x, 0.84, 0.47)),
            caja([0, 0.84, 0.46], [0.28, 0.014, 0.014], NEGRO),
          ]
        : []),
    ],
    pintadas: [
      casco(
        (fino ? CARETA : [CARETA[0], CARETA[3]]).map(([y, medio, z]): Medida[] => [
          [-medio, y, z - 0.11],
          [medio, y, z - 0.11],
          [medio * 0.92, y, z - 0.03],
          [medio * 0.45, y, z],
          [-medio * 0.45, y, z],
          [-medio * 0.92, y, z - 0.03],
        ]),
        PINTADO,
      ),
    ],
    luces: aLosLados(1, (lado) =>
      // Dos ojos rasgados.
      calco(
        [
          [
            [lado * 0.012, 0.79, 0.584],
            [lado * 0.04, 0.8, 0.583],
          ],
          [
            [lado * 0.012, 0.85, 0.573],
            [lado * 0.098, 0.9, 0.542],
          ],
        ],
        LUZ,
      ),
    ),
  }),
  cuerpo: (fino, lujo) => ({
    fijas: [
      ...mecanica(fino, lujo),
      panzudo(
        [
          [-0.44, 0.1, 0.79, 0.88],
          [-0.2, 0.14, 0.75, 0.835],
          [0.0, 0.08, 0.76, 0.84],
        ],
        ASIENTO,
        fino,
        COJIN,
        5,
      ),
      panzudo(
        [
          [-0.86, 0.06, 0.95, 1.0],
          [-0.62, 0.11, 0.88, 0.965],
          [-0.42, 0.11, 0.84, 0.92],
        ],
        ASIENTO,
        fino,
        COJIN,
        4,
      ),
      // El escape corto y grueso, y el pechito debajo del motor.
      ...exosto(
        [
          [-0.05, 0.6, 0.18],
          [-0.09, 0.4, 0.28],
          [-0.11, 0.25, 0.18],
          [-0.12, 0.28, -0.04],
        ],
        [
          [[-0.12, 0.28, -0.04], 0.028],
          [[-0.15, 0.31, -0.18], 0.058],
          [[-0.175, 0.42, -0.48], 0.062],
          [[-0.18, 0.45, -0.55], 0.045],
        ],
        GRAFITO,
        fino,
      ),
      ...(fino
        ? [
            // El radiador y el amortiguador, en el centro.
            caja([0, 0.6, 0.29], [0.2, 0.24, 0.035], NEGRO),
            amortiguador([0, 0.42, -0.34], [0, 0.74, -0.24], 0.038, 0x9c2a2c, lujo === 2),
            guardabarros(EJES[0], 0.3, [0.24, 0.4], 0.07, NEGRO),
          ]
        : []),
    ],
    pintadas: [
      panzudo(
        [
          [-0.08, 0.075, 0.76, 0.86],
          [0.04, 0.15, 0.71, 0.965],
          [0.2, 0.18, 0.7, 1.02],
          [0.34, 0.15, 0.75, 0.99],
          [0.42, 0.07, 0.82, 0.92],
        ],
        PINTADO,
        fino,
        PANZA,
        6 + lujo,
      ),
      // Las aletas que bajan del tanque hacia el radiador.
      ...aLosLados(1, (lado) => {
        const cara = (x: number, parte = 1): Medida[] =>
          (
            [
              [0.87, 0.06],
              [0.93, 0.36],
              [0.8, 0.47],
              [0.66, 0.42],
              [0.5, 0.25],
              [0.66, 0.14],
            ] as const
          ).map(([y, z]) => [x * lado, 0.74 + (y - 0.74) * parte, 0.28 + (z - 0.28) * parte]);
        return casco(
          fino
            ? [cara(0.12), cara(0.175), cara(0.19, 0.82)]
            : [cara(0.17, 0.95), cara(0.18)].map((uno) => uno.slice(0, 5)),
          PINTADO,
        );
      }),
      panzudo(
        [
          [-0.96, 0.03, 0.92, 0.97],
          [-0.66, 0.1, 0.79, 0.9],
          [-0.28, 0.115, 0.68, 0.8],
        ],
        PINTADO,
        fino,
        PANZA,
        5,
      ),
      // El pechito.
      ...(fino
        ? [
            casco(
              [
                [-0.18, 0.07, 0.2],
                [0.1, 0.11, 0.17],
                [0.27, 0.05, 0.26],
              ].map(([z = 0, medio = 0, y = 0]): Medida[] => [
                [-medio, 0.34, z],
                [-medio * 0.7, y, z],
                [medio * 0.7, y, z],
                [medio, 0.34, z],
              ]),
              PINTADO,
            ),
          ]
        : []),
    ],
  }),
  stop: caja([0, 0.92, -0.95], [0.12, 0.045, 0.04], FRENO),
};

/** El escudo de la automática, de abajo hacia arriba: altura, medio ancho, `z` de atrás y de la punta. */
const ESCUDO = [
  [0.3, 0.12, 0.33, 0.4],
  [0.42, 0.17, 0.31, 0.48],
  [0.6, 0.2, 0.29, 0.56],
  [0.78, 0.2, 0.27, 0.6],
  [0.92, 0.15, 0.27, 0.53],
  [0.98, 0.1, 0.28, 0.45],
] as const;

/** Llantas chiquitas, escudo adelante, plataforma para los pies y todo el motor tapado. */
const automatica: Clase = {
  rueda: { radio: 0.24, grueso: 0.058, brazos: 5 },
  ejes: [-0.62, 0.66],
  inclinacion: 0.363,
  postura: EN_SILLA,
  manubrio: (fino) => ({
    fijas: [
      ...varas(
        [
          [0.09, 0.24, 0.66],
          [0.09, 0.5, 0.55],
        ],
        0.024,
        GRAFITO,
        fino ? 6 : 3,
      ),
      ...timon(1.03, 0.32, 0.33, fino),
      // El parabrisas chiquito, ahumado.
      pegado(
        [
          [1.02, 0.12, 0.4],
          [1.12, 0.11, 0.36],
          [1.2, 0.06, 0.32],
        ].map(([y = 0, medio = 0, z = 0]): Medida[] =>
          (fino ? [-1, -0.6, 0, 0.6, 1] : [-1, 0, 1]).map((parte) => [
            medio * parte,
            y,
            z - 0.05 * parte * parte,
          ]),
        ),
        0x39444c,
      ),
      ...(fino ? tablero(1.06, 0.31) : []),
    ],
    // La tapa del manubrio y el guardabarros.
    pintadas: fino
      ? [
          guardabarros(0.66, 0.24, [0.06, 0.44], 0.082, PINTADO),
          casco(
            (
              [
                [0.97, 0.1, 0.27, 0.42],
                [1.02, 0.15, 0.25, 0.42],
                [1.06, 0.1, 0.27, 0.38],
              ] as const
            ).map(([y, medio, atras, punta]): Medida[] => [
              [-medio, y, atras],
              [medio, y, atras],
              [medio, y, atras + 0.06],
              [medio * 0.5, y, punta],
              [-medio * 0.5, y, punta],
              [-medio, y, atras + 0.06],
            ]),
            PINTADO,
          ),
        ]
      : [],
  }),
  cuerpo: (fino, lujo) => ({
    fijas: [
      // El asiento, con un escalón para quien va atrás.
      panzudo(
        [
          [-0.88, 0.09, 0.84, 0.92],
          [-0.56, 0.15, 0.82, 0.915],
          [-0.42, 0.16, 0.78, 0.84],
          [-0.2, 0.15, 0.76, 0.81],
          [-0.02, 0.08, 0.75, 0.79],
        ],
        ASIENTO,
        fino,
        COJIN,
        9,
      ),
      // La plataforma, y el motor junto a la llanta de atrás.
      caja([0, 0.29, 0.12], [0.34, 0.05, 0.46], NEGRO),
      ...(fino
        ? [
            ...[-0.1, 0, 0.1].map((x) => caja([x, 0.318, 0.12], [0.05, 0.008, 0.38], GRAFITO)),
            // Lo de adentro del escudo, hacia las rodillas.
            casco(
              [
                [0.32, 0.12, 0.3],
                [0.7, 0.16, 0.25],
                [0.95, 0.09, 0.26],
              ].map(([y = 0, medio = 0, z = 0]): Medida[] => [
                [-medio, y, z],
                [medio, y, z],
                [medio, y, 0.34],
                [-medio, y, 0.34],
              ]),
              GRAFITO,
            ),
            torneado(
              [0.1, 0.27, -0.24],
              [
                [-0.02, 0.09],
                [0.05, 0.085],
                [0.065, 0.05],
              ],
              10,
              MOTOR,
            ),
            torneado(
              [0.1, 0.25, -0.6],
              [
                [-0.02, 0.075],
                [0.05, 0.07],
                [0.06, 0.04],
              ],
              10,
              MOTOR,
            ),
            caja([0.12, 0.26, -0.42], [0.07, 0.13, 0.36], MOTOR),
            ...aLosLados(0.11, (x) =>
              amortiguador([x, 0.28, -0.63], [x, 0.62, -0.68], 0.027, CROMO, lujo === 2),
            ),
            guardabarros(-0.62, 0.24, [0.3, 0.47], 0.075, NEGRO),
            // La manija de quien va atrás.
            vara(
              [
                [-0.13, 0.86, -0.66],
                [-0.11, 0.92, -0.98],
                [0.11, 0.92, -0.98],
                [0.13, 0.86, -0.66],
              ],
              0.014,
              GRAFITO,
              5,
            ),
          ]
        : [caja([0.13, 0.27, -0.4], [0.09, 0.17, 0.5], MOTOR)]),
      ...exosto(
        [
          [-0.06, 0.3, -0.1],
          [-0.15, 0.28, -0.3],
        ],
        [
          [[-0.15, 0.28, -0.3], 0.035],
          [[-0.165, 0.31, -0.38], 0.06],
          [[-0.18, 0.37, -0.74], 0.06],
          [[-0.185, 0.385, -0.82], 0.04],
        ],
        GRAFITO,
        fino,
      ),
    ],
    pintadas: [
      // El cuerpo de atrás, que baja hasta la plataforma.
      panzudo(
        [
          [-0.98, 0.05, 0.77, 0.85],
          [-0.72, 0.15, 0.62, 0.84],
          [-0.42, 0.18, 0.44, 0.8],
          [-0.12, 0.16, 0.33, 0.77],
          [-0.03, 0.12, 0.32, 0.73],
        ],
        PINTADO,
        fino,
        PANZA,
        lujo === 2 ? 9 : 7,
      ),
      // El escudo, con el pico hacia adelante.
      casco(
        (fino ? ESCUDO : [ESCUDO[0], ESCUDO[3], ESCUDO[5]]).map(
          ([y, medio, atras, punta]): Medida[] => {
            const derecha = (
              [
                [1, 0],
                [1, 0.3],
                [0.72, 0.7],
                [0.28, 0.97],
              ] as const
            ).map(([x, z]): Medida => [medio * x, y, atras + (punta - atras) * z]);
            return [...derecha, ...derecha.map(([x, , z]): Medida => [-x, y, z]).reverse()];
          },
        ),
        PINTADO,
      ),
    ],
    luces: aLosLados(1, (lado) =>
      calco(
        [
          [
            [lado * 0.02, 0.72, 0.6],
            [lado * 0.07, 0.72, 0.588],
            [lado * 0.155, 0.76, 0.52],
          ],
          [
            [lado * 0.02, 0.79, 0.606],
            [lado * 0.066, 0.79, 0.594],
            [lado * 0.165, 0.85, 0.486],
          ],
        ],
        LUZ,
      ),
    ),
  }),
  stop: caja([0, 0.79, -0.98], [0.16, 0.06, 0.04], FRENO),
};

/** Las llantas y el manubrio de una clase son los mismos en todas las suyas: se guardan una vez. */
const conRodaje = (clase: Clase) => {
  const { rueda, ejes, inclinacion, manubrio } = clase;
  const piezas = ruedaDeMoto(rueda);
  const enZ = (z: number): Medida => [0, rueda.radio, z];
  return {
    ...clase,
    rodaje: {
      radio: rueda.radio,
      brazos: rueda.brazos,
      ruedas: ejes.map((z, i) => ({ centro: enZ(z), dobla: i === 1, piezas })),
    },
    voltea: { pasa: enZ(ejes[1]), inclinacion, fijas: [], ...manubrio(true) },
  };
};

function armarMoto(
  clase: ReturnType<typeof conRodaje>,
  { ropa, pareja, caja: baul, pinturas }: Moto,
): ModeloDeVehiculo {
  const { rueda, ejes, postura, manubrio, cuerpo, rodaje, voltea, stop } = clase;
  const deCerca = pareja ? 'deDos' : 'medio';
  const version = (fino: boolean): PiezasDeVehiculo => {
    const suyo = cuerpo(fino, ropa ? (pareja ? 0 : 1) : 2);
    // De lejos todo va junto y quieto.
    const suelto: Partes = fino ? {} : manubrio(false);
    const detalle = fino ? deCerca : 'lejos';
    return {
      fijas: [
        ...(fino ? [] : ejes.flatMap((eje) => ruedaDeLejos(eje, rueda))),
        ...[...(suyo.fijas ?? []), ...(suelto.fijas ?? [])],
        ...(ropa ? sentado(ropa, postura, detalle) : []),
        ...(ropa || fino ? [] : pata(rueda.radio)),
        ...(pareja ? sentado(pareja, DE_PARRILLERO, detalle, true) : []),
        ...(baul === undefined ? [] : cajon([0, 0.9, -0.8], baul, fino)),
        ...(fino ? cola(COLA.y, COLA.z, stop.forma === 'caja' ? stop.centro[1] : 0) : []),
      ],
      pintadas: [...(suyo.pintadas ?? []), ...(suelto.pintadas ?? [])],
      luces: [...(suyo.luces ?? []), ...(suelto.luces ?? []), ...(fino ? [] : [stop])],
    };
  };
  const [izquierda = [], derecha = []] = direccionalesDeAtras;
  const cerca: PiezasDeCerca = {
    ...version(true),
    stops: [stop],
    direccionales: [izquierda, derecha],
    rodaje,
    manubrio: voltea,
    ...(ropa ? { jinete: brazosSueltos(ropa, postura, deCerca) } : { pata: pata(rueda.radio) }),
  };
  return {
    ...{ cerca, lejos: version(false), pinturas },
    ...(!ropa && { conductor: conductor(postura) }),
  };
}

const PIEL = 0xa9764f;
const PIEL_OSCURA = 0x8b5a3a;
const PINTURAS = [0x1d1f22, 0x1d1f22, 0xb3262b, 0x1f4a8a, 0x6d7276];
const DE_DEPORTIVA = [0xb3262b, 0x1d1f22, 0x2456a6, 0xd9d8d3];
const DE_AUTOMATICA = [0x1d1f22, 0xd9d8d3, 0x6d7276, 0xb3262b, 0x2f6f7a];
const [TRABAJO, DEPORTIVA, AUTOMATICA] = [
  conRodaje(deTrabajo),
  conRodaje(deportiva),
  conRodaje(automatica),
];

export const modelosDeMoto = {
  moto: armarMoto(TRABAJO, {
    ropa: { arriba: 0x2e3a4a, abajo: 0x34404f, manos: PIEL },
    pinturas: PINTURAS,
  }),
  motoDeDos: armarMoto(TRABAJO, {
    ropa: { arriba: 0x6b7178, abajo: 0x4d463c, manos: PIEL },
    pareja: { arriba: 0x2f6b6e, abajo: 0x26282d, manos: PIEL_OSCURA },
    pinturas: PINTURAS,
  }),
  deportiva: armarMoto(DEPORTIVA, {
    ropa: { arriba: 0x2b2d31, abajo: 0x3b4a61, manos: PIEL, casco: 0x8e2a26 },
    pinturas: DE_DEPORTIVA,
  }),
  domicilio: armarMoto(TRABAJO, {
    ropa: { arriba: 0x4d5a46, abajo: 0x2b2d31, manos: PIEL_OSCURA },
    caja: 0x2f5f9e,
    pinturas: PINTURAS,
  }),
  automatica: armarMoto(AUTOMATICA, {
    ropa: { arriba: 0xb9b2a4, abajo: 0x3b4a61, manos: PIEL, casco: 0xd9d8d3 },
    pinturas: DE_AUTOMATICA,
  }),
  motoSola: armarMoto(TRABAJO, { pinturas: PINTURAS }),
  deportivaSola: armarMoto(DEPORTIVA, { pinturas: DE_DEPORTIVA }),
  automaticaSola: armarMoto(AUTOMATICA, { pinturas: DE_AUTOMATICA }),
};
