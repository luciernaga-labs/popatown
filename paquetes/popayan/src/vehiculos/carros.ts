import type { Medida, ModeloDeVehiculo, Pieza, PiezasDeVehiculo } from '@popatown/core';
import { caja, vara } from '../objetos/formas.ts';
import {
  type Cabina,
  casa,
  type Nivel,
  parabrisas,
  parabrisasEn,
  quiebreDe,
  siluetasAlFrente,
  siluetasAlLado,
  type Tramo,
  ventana,
} from './cabina.ts';
import {
  AMBAR,
  aLosLados,
  alFrente,
  CROMADO,
  casco,
  FAROLA,
  FRENO,
  LLANTA,
  LUZ,
  NEGRO,
  PINTADO,
  PLACA_DE_SERVICIO,
  PLACA_PARTICULAR,
  PLASTICO,
  pegado,
  RIN,
  redondel,
  VIDRIO,
  VIDRIO_ARRIBA,
  varas,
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
  orillaDe,
  type Par,
  type Piel,
  PLIEGUE,
  panel,
  parachoquesDe,
  rayasDelCapo,
  redondelesEnLaPunta,
  tapaDelCapo,
  tiesa,
} from './piel.ts';
import { huecos, type Rin, rodajeDe } from './ruedas.ts';

/** Un pedazo de la trompa o de la cola: de dónde a dónde va, y sus alturas en cada punta. */
interface Mancha {
  /** Metros del centro, siguiendo la superficie. */
  readonly s: Par;
  readonly abajo: Par;
  readonly arriba: Par;
}

/** Un pedazo de una mancha, en partes: de adentro hacia afuera y de abajo hacia arriba. */
const pedazo = ({ s, abajo, arriba }: Mancha, [a, b]: Par, [bajo, alto]: Par): Mancha => {
  const mezcla = ([de, a]: Par, parte: number) => de + (a - de) * parte;
  const en = (parte: number, sube: number) =>
    mezcla([mezcla(abajo, parte), mezcla(arriba, parte)], sube);
  return {
    s: [mezcla(s, a), mezcla(s, b)],
    abajo: [en(a, bajo), en(b, bajo)],
    arriba: [en(a, alto), en(b, alto)],
  };
};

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
  /** Espejos, manijas y marco de la rejilla en plástico negro, sin pintar ni cromar. */
  readonly basico?: boolean;
  /** Farolas redondas, una a cada lado. La mancha de la farola solo dice dónde van. */
  readonly redondas?: boolean;
  /** La llanta de repuesto colgada atrás: a qué altura va su centro. */
  readonly repuesto?: number;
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
    ? [tiesa(piel, punta, [y - 0.012, PLACA.alto + 0.024, PLACA.medio + 0.012], NEGRO, 2.6)]
    : []),
  tiesa(piel, punta, [y, PLACA.alto, PLACA.medio], color, piel.fino ? 3.4 : 2.6),
];

/** Un hueco negro que se afila hacia el centro, y el foco adentro. */
const exploradoras = (piel: Piel, toma: Carro['toma']): Pieza[] => [
  ...enLasEsquinas(piel, {
    punta: 1,
    abajo: [
      [0.52, toma[0] + 0.05],
      [0.6, toma[0] + 0.005],
      [0.8, toma[0] + 0.03],
    ],
    arriba: [
      [0.52, toma[0] + 0.08],
      [0.66, toma[1] - 0.01],
      [0.8, toma[1] + 0.02],
    ],
    color: NEGRO,
    capa: 2,
  }),
  ...redondelesEnLaPunta(piel, 1, [0.7, (toma[0] + toma[1]) / 2 + 0.01], 0.042, 0xc9ced1, 3),
];

const centroDe = (una: Mancha, parte = 0.5): Par => {
  const { s, abajo, arriba } = pedazo(una, [parte, parte], [0.5, 0.5]);
  return [s[0], (abajo[0] + arriba[0]) / 2];
};
const altoDe = ({ abajo, arriba }: Mancha) => (arriba[0] + arriba[1] - abajo[0] - abajo[1]) / 2;

/** Lo negro de la trompa y de la cola. También va de lejos: por ahí se reconoce cada uno. */
const frentes = (carro: Carro, piel: Piel): Pieza[] => {
  const { rejilla, toma, placa, placaAtras, farola, stop, campera, basico, parachoques } = carro;
  const { fino } = piel;
  const [bajoAtras, bajoAdelante] = [
    leer(carro.abajo, -Infinity) + 0.01,
    leer(carro.abajo, Infinity) + 0.01,
  ];
  return [
    enLaPunta(piel, { punta: 1, ...centrada(rejilla), color: NEGRO, capa: fino ? 2 : 1 }),
    enLaPunta(piel, { punta: 1, ...centrada(toma), color: NEGRO, capa: fino ? 2 : 1 }),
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
            ...centrada([
              bajoAdelante - 0.012,
              bajoAdelante + 0.12,
              orillaDe(piel, 1) - 0.01,
              orillaDe(piel, 1) - 0.01,
            ]),
            color: PLASTICO,
            capa: fino ? 3 : 1.7,
          }),
        ]
      : []),
    ...placaEn(piel, 1, toma[1] - PLACA.alto * 0.7, placa),
    ...placaEn(piel, -1, placaAtras, placa),
    ...(fino
      ? [
          ...(carro.redondas
            ? redondelesEnLaPunta(piel, 1, centroDe(farola), altoDe(farola) / 2 + 0.02, NEGRO, 1)
            : enLasEsquinas(piel, {
                punta: 1,
                ...mancha(conMarco(farola, 0.014)),
                color: NEGRO,
                capa: 1.5,
              })),
          ...enLasEsquinas(piel, {
            punta: -1,
            ...mancha(conMarco(stop, 0.01)),
            color: 0x2b0c0e,
            capa: 1.5,
          }),
          // El marco de la rejilla.
          enLaPunta(piel, {
            punta: 1,
            ...centrada([
              rejilla[0] - 0.014,
              rejilla[1] + 0.014,
              rejilla[2] + 0.02,
              rejilla[3] + 0.02,
            ]),
            color: campera || basico ? PLASTICO : CROMADO,
          }),
          // Las rayas de la rejilla.
          ...[0.33, 0.66].map((parte) => {
            const y = rejilla[0] + (rejilla[1] - rejilla[0]) * parte;
            const medio = (rejilla[2] + (rejilla[3] - rejilla[2]) * parte) * 0.96;
            return enLaPunta(piel, {
              punta: 1,
              ...centrada([y - 0.006, y + 0.006, medio, medio]),
              color: 0x54585c,
              capa: 2.9,
            });
          }),
          ...(carro.redondas ? [] : exploradoras(piel, toma)),
          // El labio de plástico que casi toca el piso.
          enLaPunta(piel, {
            punta: 1,
            ...centrada([bajoAdelante, bajoAdelante + 0.045, 0.8, 0.8]),
            color: PLASTICO,
            capa: 3,
          }),
          // Los reflectivos del parachoques de atrás.
          ...enLasEsquinas(piel, {
            punta: -1,
            abajo: [
              [0.62, bajoAtras + 0.14],
              [0.8, bajoAtras + 0.15],
            ],
            arriba: [
              [0.62, bajoAtras + 0.17],
              [0.8, bajoAtras + 0.18],
            ],
            color: FRENO,
            capa: 2,
          }),
          // La sombra bajo el escalón del parachoques.
          ...([1, -1] as const).flatMap((punta) => {
            const y = punta > 0 ? parachoques.adelante : parachoques.atras;
            const orilla = orillaDe(piel, punta) - 0.02;
            return enLaPunta(piel, {
              punta,
              ...centrada([y + 0.013, y + 0.022, orilla, orilla]),
              color: SOMBRA_DE_UNION,
              capa: 0.8,
            });
          }),
          // El capó: la unión con los guardabarros y con la rejilla.
          ...rayasDelCapo(
            piel,
            [
              [carro.cabina.niveles[0].adelante - 0.2, 0.81],
              [(carro.arriba.at(-1)?.[0] ?? 0) - 0.12, 0.77],
            ],
            0.006,
            SOMBRA_DE_UNION,
          ),
          ...porton(carro, piel),
        ]
      : []),
  ];
};

/** La puerta de atrás o el baúl: sus dos uniones, que pasan por debajo del stop, y la manija hundida. */
const porton = ({ stop, parachoques, arriba, repuesto }: Carro, piel: Piel): Pieza[] => {
  const medio = stop.s[0] < 0.45 ? 0.62 : stop.s[0] - 0.035;
  const [bajo, alto] = [parachoques.atras + 0.03, (arriba[0]?.[1] ?? 0) - 0.05];
  return [
    ...enLasEsquinas(piel, {
      punta: -1,
      abajo: [
        [medio, bajo],
        [medio + 0.011, bajo],
      ],
      arriba: [
        [medio - 0.03, alto],
        [medio - 0.019, alto],
      ],
      color: SOMBRA_DE_UNION,
    }),
    ...(repuesto === undefined
      ? [
          enLaPunta(piel, {
            punta: -1,
            ...centrada([bajo + 0.05, bajo + 0.085, 0.19, 0.17]),
            color: NEGRO,
            capa: 1.4,
          }),
        ]
      : []),
  ];
};
const SOMBRA_DE_UNION = 0x3b3d40;

const enEsquinas = (piel: Piel, punta: 1 | -1, una: Mancha, color: number, capa: number) =>
  enLasEsquinas(piel, { punta, ...mancha(una), color, capa });

/** Lo que se ve por dentro de una farola: el fondo oscuro, un proyector con su aro y una tira delgada. */
const luces = ({ farola, stop, redondas }: Carro, piel: Piel): Pieza[] => {
  if (!piel.fino) {
    return [...enEsquinas(piel, 1, farola, FAROLA, 1.8), ...enEsquinas(piel, -1, stop, FRENO, 1.8)];
  }
  const alto = altoDe(farola);
  const redonda = (radio: number, color: number, capa: number, parte = 0.5) =>
    redondelesEnLaPunta(piel, 1, centroDe(farola, parte), alto * radio, color, capa);
  const adelante = redondas
    ? [
        ...redonda(0.5, FONDO_DE_FAROLA, 1.8),
        ...redonda(0.4, ESPEJO_DE_FAROLA, 2.7),
        ...redonda(0.24, LUZ, 3.6),
      ]
    : [
        ...enEsquinas(piel, 1, farola, FONDO_DE_FAROLA, 2.3),
        ...enEsquinas(piel, 1, pedazo(farola, [0.05, 0.84], [0.84, 0.94]), 0xffffff, 3.1),
        ...enEsquinas(piel, 1, pedazo(farola, [0.56, 0.8], [0.16, 0.66]), 0x596167, 3.8),
        ...redonda(0.4, ESPEJO_DE_FAROLA, 3.1, 0.32),
        ...redonda(0.29, LUZ, 3.9, 0.32),
      ];
  return [
    ...adelante,
    ...enEsquinas(piel, -1, stop, 0x6a0c11, 2.3),
    // La de reversa, chiquita y hacia adentro.
    ...enEsquinas(piel, -1, pedazo(stop, [0.07, 0.34], [0.09, 0.3]), 0xd9d8d3, 3.1),
  ];
};
const FONDO_DE_FAROLA = 0x2b3035;
const ESPEJO_DE_FAROLA = 0xaab2b7;

/** Las cuatro que titilan, por lados: la izquierda es +x. */
const direccionales = ({ farola, stop, redondas }: Carro, piel: Piel) => {
  const adelante = redondas
    ? redondelesEnLaPunta(piel, 1, [farola.s[0] + 0.1, farola.abajo[0] - 0.07], 0.035, AMBAR, 3)
    : enEsquinas(piel, 1, pedazo(farola, [0.87, 0.97], [0.14, 0.86]), AMBAR, 3.1).toReversed();
  const [izquierdaAtras, derechaAtras] = enEsquinas(
    piel,
    -1,
    pedazo(stop, [0.38, 0.93], [0.09, 0.3]),
    AMBAR,
    3.1,
  );
  const por = (...una: (Pieza | undefined)[]) => una.filter((pieza) => pieza !== undefined);
  return [por(adelante[1], izquierdaAtras), por(adelante[0], derechaAtras)] as const;
};

/** La parte del stop que se aviva al frenar, y la tercera luz dentro del vidrio de atrás. */
const stops = ({ stop, cabina }: Carro, piel: Piel): Pieza[] => {
  return [
    ...enEsquinas(piel, -1, pedazo(stop, [0.06, 0.94], [0.38, 0.92]), FRENO, 3.1),
    parabrisas(cabina, -1, 0.3, [0.83, 0.88], true, FRENO, 3.2),
  ];
};

const vidrios = (carro: Carro, fino: boolean): Pieza[] => {
  const { cabina, ventanas, parales } = carro;
  // Donde se quiebra la cabina ya hay un corte: cambiar ahí de tono no cuesta ni un triángulo.
  const quiebre = quiebreDe(cabina);
  const partir = ([abajo, arriba]: Par, poner: (alto: Par, color: number) => Pieza[]) =>
    fino
      ? [...poner([abajo, quiebre], VIDRIO), ...poner([quiebre, arriba], VIDRIO_ARRIBA)]
      : poner([abajo, arriba], VIDRIO);
  return [
    ...partir([0.05, 0.96], (alto, color) => [parabrisas(cabina, 1, 0.86, alto, fino, color, 2)]),
    ...partir([0.14, 0.9], (alto, color) => [parabrisas(cabina, -1, 0.82, alto, fino, color, 2)]),
    ...ventanas.flatMap((tramo) =>
      partir([0.08, 0.94], (alto, color) =>
        ventana(cabina, tramo, alto, parales, fino, color, 2, 0.94),
      ),
    ),
    ...(fino ? asientos(carro) : []),
  ];
};

/** Los espaldares con su cabecera, a contraluz. Sin nadie: el mismo carro sirve para los parqueados. */
const asientos = ({ cabina, puertas, parales }: Carro): Pieza[] => {
  const silueta = { color: ADENTRO, capa: 3.4 };
  const centro = cabina.niveles[1].medio * 0.55;
  const alFrente = (hacia: 1 | -1, medio: number, alto: Par) =>
    siluetasAlFrente(cabina, hacia, { ...silueta, centro, medio, alto });
  return [
    ...([1, -1] as const).flatMap((hacia) => [
      ...alFrente(hacia, 0.17, [0.2, 0.56]),
      ...alFrente(hacia, 0.085, [0.6, 0.76]),
    ]),
    ...[puertas[1] + 0.22, puertas[0] + 0.2].flatMap((en) => [
      ...siluetasAlLado(cabina, parales, {
        ...{ ...silueta, centro: en, medio: 0.13, alto: [0.1, 0.55] as const },
      }),
      ...siluetasAlLado(cabina, parales, {
        ...{ ...silueta, centro: en - 0.045, medio: 0.07, alto: [0.59, 0.78] as const },
      }),
    ]),
  ];
};
const ADENTRO = 0x0c0f12;

/** Los marcos negros de los vidrios: el caucho y los parales de la mitad. */
const marcos = ({ cabina, parales }: Carro, piel: Piel): Pieza[] => [
  tapaDelCapo(piel, cabina.niveles[0].medio * 0.9, (x, y) => parabrisasEn(cabina, x, y), NEGRO),
  parabrisas(cabina, 1, 0.885, [0.02, 0.99], true, NEGRO),
  parabrisas(cabina, -1, 0.85, [0.1, 0.94], true, NEGRO),
  ...(
    [
      [0.03, quiebreDe(cabina)],
      [quiebreDe(cabina), 0.98],
    ] as const
  ).flatMap((alto) =>
    ventana(
      cabina,
      [-Infinity, Infinity],
      alto,
      [parales[0] - 0.025, parales[1] - 0.025],
      true,
      NEGRO,
      1,
      0.98,
    ),
  ),
];

/** El espejo, junto al paral de adelante: una concha ovalada que se cierra hacia el frente. */
const espejos = ({ cabina: { niveles, curva } }: Carro, fino: boolean, color: number): Pieza[] => {
  const [base] = niveles;
  const [y, z] = [base.y + 0.115, base.adelante - curva.adelante - 0.16];
  const lados = fino ? 8 : 6;
  return aLosLados(1, (lado) => {
    const corte = (parte: number, tamano: number): Medida[] =>
      Array.from({ length: lados }, (_, i): Medida => {
        const angulo = ((i + 0.5) / lados) * Math.PI * 2;
        // Entre óvalo y rectángulo, y más alto por fuera que por dentro.
        const [c, s] = [Math.cos(angulo), Math.sin(angulo)].map(
          (parte) => Math.sign(parte) * Math.abs(parte) ** 0.7,
        );
        const x = (c ?? 0) * 0.098;
        const alto = (s ?? 0) * (0.055 + x * 0.12);
        // La parte de afuera se echa hacia atrás, como si la peinara el viento.
        return [
          lado * (base.medio + 0.13 + x * tamano),
          y + alto * tamano,
          z + parte - Math.max(0, x) * 0.35,
        ];
      });
    return casco(
      fino
        ? [corte(-0.05, 0.95), corte(-0.03, 1), corte(0.045, 0.88), corte(0.08, 0.45)]
        : [corte(-0.045, 1), corte(0.05, 0.7)],
      color,
    );
  });
};

function detalles(carro: Carro, piel: Piel): Pieza[] {
  const { cabina, puertas, campera, basico } = carro;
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
          campera || basico ? NEGRO : CROMADO,
          4,
        );
      }),
    ),
    ...aLosLados(base.medio + 0.03, (x) =>
      caja([x, base.y + 0.06, espejo + 0.01], [0.12, 0.035, 0.05], NEGRO),
    ),
    // La luna de cada espejo.
    ...aLosLados(1, (lado) =>
      pegado(
        [-0.036, 0.036].map((alto) =>
          [0.05, 0.2].map(
            (x): Medida => [
              lado * (base.medio + x),
              base.y + 0.115 + alto,
              espejo - 0.054 - Math.max(0, x - 0.13) * 0.35,
            ],
          ),
        ),
        0x5d6b75,
      ),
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
    // El de atrás, acostado. Un baúl no lo lleva.
    ...(base.atras - (carro.arriba[0]?.[0] ?? 0) < 0.3
      ? [parabrisas(cabina, -1, 0.36, [0.19, 0.215], true, NEGRO, 3.6)]
      : []),
    // El tubo de escape, metido a medias en el parachoques.
    vara(
      [
        [-0.45, bajo(-Infinity) + 0.005, (carro.arriba[0]?.[0] ?? 0) + 0.3],
        [-0.45, bajo(-Infinity) + 0.005, (carro.arriba[0]?.[0] ?? 0) + 0.13],
      ],
      0.026,
      PLASTICO,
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
      ? varas(
          [
            [techo.medio - 0.06, techo.y + 0.01, techo.atras + 0.2],
            [techo.medio - 0.06, techo.y + 0.085, techo.atras + 0.34],
            [techo.medio - 0.06, techo.y + 0.09, techo.adelante - 0.5],
            [techo.medio - 0.06, techo.y + 0.02, techo.adelante - 0.3],
          ],
          0.018,
          PLASTICO,
          5,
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

/** La llanta de repuesto, con su forro. */
const repuesto = ({ repuesto: y, llanta, arriba }: Carro, fino: boolean): Pieza[] => {
  if (y === undefined) return [];
  const atras = arriba[0]?.[0] ?? 0;
  const perfil = fino
    ? ([
        [-0.172, llanta * 0.68],
        [-0.17, llanta * 0.92],
        [-0.14, llanta],
        [0.05, llanta],
      ] as const)
    : ([
        [-0.16, llanta * 0.95],
        [0.05, llanta],
      ] as const);
  return [
    alFrente([0, y, atras], perfil, fino ? 16 : 8, LLANTA),
    ...(fino
      ? [
          redondel([0, y, atras - 0.18], llanta * 0.62, 0x46494c, true),
          redondel([0, y, atras - 0.186], llanta * 0.2, NEGRO, true),
        ]
      : []),
  ];
};

const SALE = 0.022;

const armarCarro = (propio: Carro): ModeloDeVehiculo => {
  const { trompa, cola, parachoques } = propio;
  const lisa = crearPiel(propio, true);
  const con = (hasta: number, punta: 1 | -1) => ({
    parachoques: { hasta, sale: SALE, orilla: orillaDe(lisa, punta) },
  });
  const carro: Carro = {
    ...propio,
    trompa: { ...trompa, ...con(parachoques.adelante, 1) },
    ...(cola ? { cola: { ...cola, ...con(parachoques.atras, -1) } } : {}),
  };
  const version = (fino: boolean): PiezasDeVehiculo => {
    const piel = crearPiel(carro, fino);
    const defensas = (color: number) =>
      ([1, -1] as const).flatMap((punta) => parachoquesDe(piel, punta, color));
    const deNegro = carro.campera || carro.basico;
    const espejo = espejos(carro, fino, deNegro ? NEGRO : PINTADO);
    return {
      vidrios: vidrios(carro, fino),
      fijas: [
        ...huecos(piel),
        ...frentes(carro, piel),
        ...(carro.campera ? bajos(carro, piel) : []),
        ...(deNegro ? espejo : []),
        ...repuesto(carro, fino),
        ...(carro.redondas ? defensas(PLASTICO) : []),
        ...(fino ? [...marcos(carro, piel), ...detalles(carro, piel)] : []),
      ],
      pintadas: [
        ...cuerpo(piel, PINTADO),
        ...(carro.redondas ? [] : defensas(PINTADO)),
        casa(carro.cabina, fino, PINTADO),
        ...(fino && !carro.campera ? aletas(piel, 0.03, PINTADO) : []),
        ...(deNegro ? [] : espejo),
      ],
      luces: luces(carro, piel),
    };
  };
  const piel = crearPiel(carro, true);
  const cerca = {
    ...version(true),
    stops: stops(carro, piel),
    direccionales: direccionales(carro, piel),
    rodaje: rodajeDe(piel, carro.rin),
  };
  return { cerca, lejos: version(false), pinturas: carro.pinturas };
};

/** Lo que más se ve en las fotos de Alejandro: blancos y plata, algunos oscuros y pocos de color. */
const PINTURAS = [
  0xe9e8e4, 0xe9e8e4, 0xe9e8e4, 0xb4b7ba, 0xb4b7ba, 0xb4b7ba, 0x5d6266, 0x3a3d41, 0x2b2d31,
  0xb3262b, 0x274468,
];
const AMARILLO_DE_TAXI = 0xf2b90f;

/** El estribo sale, la puerta se hunde y una arista corre bajo los vidrios: ahí se quiebra el reflejo. */
const CORTE = {
  fino: [
    [0.9, 0],
    [0.975, 0.07],
    [0.965, 0.16],
    [0.985, 0.42],
    [0.978, 0.7],
    [1, 0.755],
    [0.968, 0.81],
    [0.93, 0.95],
    [0.86, 1],
    [0.53, 1.0001],
    [PLIEGUE, 1.0001],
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

type Altura = readonly [y: number, medio: number, atras: number, adelante: number];
const aNivel = ([y, medio, atras, adelante]: Altura): Nivel => ({ y, medio, atras, adelante });
/** Las plantas de una cabina, de la base de los vidrios al techo. */
const alturas = (base: Altura, medio: Altura, techo: Altura, ...mas: Altura[]) =>
  [aNivel(base), aNivel(medio), aNivel(techo), ...mas.map(aNivel)] as const;

/** Corto y alto: el de cinco puertas que más se ve. */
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
  pliegue: 0.02,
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
    niveles: alturas(
      [0.92, 0.735, -1.72, 1.02],
      [1.2, 0.695, -1.58, 0.66],
      [1.415, 0.62, -1.4, 0.36],
      [1.47, 0.54, -1.28, 0.2],
      [1.5, 0.38, -1.05, 0.0],
    ),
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
  rin: { brazos: 5, color: RIN, doble: true },
  placa: PLACA_PARTICULAR,
  pinturas: PINTURAS,
};

/** El de los taxis: más corto y más alto, casi sin capó, con farolas grandes y sin adornos. */
const deCiudad: Carro = {
  ...compacto,
  medio: 0.77,
  arriba: [
    [-1.72, 0.98],
    [-1.5, 1.0],
    [-0.8, 0.98],
    [0.5, 0.97],
    [1.0, 0.97],
    [1.4, 0.91],
    [1.72, 0.76],
  ],
  abajo: [
    [-1.72, 0.3],
    [-1.3, 0.22],
    [0, 0.2],
    [1.3, 0.2],
    [1.72, 0.25],
  ],
  lomo: 0.06,
  pliegue: 0.012,
  trompa: {
    cierra: 0.36,
    fondo: 0.66,
    perfil: [
      [0.25, 0.06],
      [0.42, 0],
      [0.55, 0.03],
      [0.78, 0.17],
    ],
  },
  cola: {
    cierra: 0.16,
    fondo: 0.36,
    perfil: [
      [0.28, 0.05],
      [0.42, 0],
      [0.58, 0],
      [0.98, 0.05],
    ],
  },
  cabina: {
    niveles: alturas(
      [0.94, 0.71, -1.66, 1.14],
      [1.23, 0.67, -1.58, 0.8],
      [1.46, 0.6, -1.46, 0.52],
      [1.52, 0.52, -1.34, 0.34],
      [1.55, 0.36, -1.1, 0.1],
    ),
    curva: { adelante: 0.27, atras: 0.12 },
  },
  ventanas: [
    [-Infinity, -0.06],
    [0.0, Infinity],
  ],
  parales: [0.34, 0.33],
  ejes: [-1.16, 1.14],
  llanta: 0.275,
  puertas: [-0.84, -0.03, 0.8],
  farola: { s: [0.36, 0.86], abajo: [0.57, 0.62], arriba: [0.72, 0.79] },
  stop: { s: [0.54, 0.78], abajo: [0.62, 0.66], arriba: [0.9, 0.93] },
  rejilla: [0.6, 0.65, 0.26, 0.28],
  toma: [0.31, 0.47, 0.44, 0.5],
  parachoques: { adelante: 0.53, atras: 0.56 },
  placaAtras: 0.38,
  rin: { brazos: 6, color: 0x8b8f92, grueso: 0.19 },
  basico: true,
};

/** Bajo y largo, con trompa y baúl. */
const sedan: Carro = {
  medio: 0.85,
  arriba: [
    [-2.16, 0.93],
    [-1.95, 0.98],
    [-1.4, 0.97],
    [-0.4, 0.93],
    [0.7, 0.91],
    [1.1, 0.91],
    [1.7, 0.84],
    [2.16, 0.7],
  ],
  abajo: [
    [-2.16, 0.3],
    [-1.6, 0.21],
    [0, 0.17],
    [1.6, 0.18],
    [2.16, 0.22],
  ],
  corte: CORTE,
  lomo: 0.045,
  pliegue: 0.022,
  trompa: {
    cierra: 0.32,
    fondo: 0.72,
    perfil: [
      [0.22, 0.08],
      [0.38, 0],
      [0.5, 0.01],
      [0.71, 0.14],
    ],
  },
  cola: {
    cierra: 0.24,
    fondo: 0.5,
    perfil: [
      [0.3, 0.07],
      [0.45, 0],
      [0.62, 0.03],
      [0.95, 0],
    ],
  },
  cabina: {
    niveles: alturas(
      [0.91, 0.765, -1.6, 1.0],
      [1.18, 0.72, -1.32, 0.63],
      [1.38, 0.64, -1.06, 0.33],
      [1.435, 0.56, -0.92, 0.16],
      [1.465, 0.38, -0.7, -0.02],
    ),
    curva: { adelante: 0.28, atras: 0.2 },
  },
  ventanas: [
    [-Infinity, -0.1],
    [-0.03, Infinity],
  ],
  parales: [0.3, 0.34],
  ejes: [-1.31, 1.35],
  llanta: 0.31,
  puertas: [-0.9, -0.07, 0.78],
  // Angostas y rasgadas.
  farola: { s: [0.4, 1.06], abajo: [0.545, 0.6], arriba: [0.625, 0.715] },
  // Anchos y bajitos: casi se juntan sobre la placa.
  stop: { s: [0.26, 0.98], abajo: [0.7, 0.71], arriba: [0.79, 0.86] },
  rejilla: [0.47, 0.62, 0.3, 0.37],
  toma: [0.26, 0.38, 0.5, 0.56],
  parachoques: { adelante: 0.44, atras: 0.62 },
  placaAtras: 0.44,
  rin: { brazos: 7, color: 0xa4a9ac, grueso: 0.07 },
  placa: PLACA_PARTICULAR,
  pinturas: PINTURAS,
};

/** Alta y maciza, de rejilla grande, con plástico negro abajo y barras en el techo. */
const camioneta: Carro = {
  medio: 0.91,
  arriba: [
    [-2.12, 1.12],
    [-1.8, 1.15],
    [-0.8, 1.12],
    [0.6, 1.1],
    [1.0, 1.12],
    [1.7, 1.1],
    [2.12, 1.0],
  ],
  abajo: [
    [-2.12, 0.42],
    [-1.6, 0.32],
    [0, 0.29],
    [1.6, 0.3],
    [2.12, 0.36],
  ],
  corte: CORTE,
  lomo: 0.045,
  pliegue: 0.028,
  trompa: {
    cierra: 0.2,
    fondo: 0.5,
    perfil: [
      [0.36, 0.09],
      [0.55, 0],
      [0.75, 0],
      [1.0, 0.06],
    ],
  },
  cola: {
    cierra: 0.16,
    fondo: 0.4,
    perfil: [
      [0.4, 0.07],
      [0.57, 0],
      [0.74, 0.01],
      [1.14, 0.08],
    ],
  },
  cabina: {
    niveles: alturas(
      [1.08, 0.84, -2.0, 1.0],
      [1.37, 0.8, -1.88, 0.68],
      [1.61, 0.73, -1.72, 0.42],
      [1.67, 0.64, -1.6, 0.26],
      [1.7, 0.46, -1.35, 0.02],
    ),
    curva: { adelante: 0.24, atras: 0.16 },
  },
  ventanas: [
    [-Infinity, -1.04],
    [-0.98, -0.07],
    [0.0, Infinity],
  ],
  parales: [0.26, 0.32],
  ejes: [-1.31, 1.33],
  llanta: 0.36,
  puertas: [-0.86, -0.04, 0.78],
  farola: { s: [0.54, 1.08], abajo: [0.84, 0.88], arriba: [0.95, 0.99] },
  stop: { s: [0.36, 0.98], abajo: [0.86, 0.84], arriba: [0.96, 1.04] },
  rejilla: [0.67, 0.93, 0.42, 0.5],
  toma: [0.44, 0.58, 0.46, 0.54],
  parachoques: { adelante: 0.63, atras: 0.74 },
  placaAtras: 0.54,
  rin: { brazos: 5, color: 0x9da1a4, grueso: 0.13 },
  campera: true,
  placa: PLACA_PARTICULAR,
  pinturas: PINTURAS,
};

/** Cuadrado, de vidrios parados y farolas redondas, con la llanta de repuesto colgada atrás. */
const campero: Carro = {
  medio: 0.82,
  arriba: [
    [-1.78, 1.12],
    [-1.4, 1.13],
    [0, 1.12],
    [0.7, 1.12],
    [1.3, 1.11],
    [1.86, 1.07],
  ],
  abajo: [
    [-1.78, 0.48],
    [-1.3, 0.42],
    [0, 0.4],
    [1.3, 0.42],
    [1.86, 0.46],
  ],
  corte: {
    fino: [
      [0.97, 0],
      [1, 0.06],
      [1, 0.4],
      [1, 0.76],
      [0.985, 0.8],
      [0.98, 0.94],
      [0.94, 1],
      [0.53, 1.0001],
      [PLIEGUE, 1.0001],
      [0, 1.0002],
    ],
    simple: [
      [0.98, 0],
      [1, 0.42],
      [0.98, 0.9],
      [0.93, 1],
      [0, 1.0001],
    ],
  },
  lomo: 0.02,
  pliegue: 0.02,
  trompa: {
    cierra: 0.07,
    fondo: 0.22,
    perfil: [
      [0.46, 0.02],
      [0.6, 0],
      [1.07, 0.03],
    ],
  },
  cola: {
    cierra: 0.05,
    fondo: 0.16,
    perfil: [
      [0.48, 0.03],
      [0.62, 0],
      [1.12, 0.01],
    ],
  },
  cabina: {
    niveles: alturas(
      [1.1, 0.78, -1.74, 0.72],
      [1.4, 0.76, -1.7, 0.56],
      [1.68, 0.73, -1.66, 0.4],
      [1.75, 0.68, -1.58, 0.3],
      [1.78, 0.52, -1.4, 0.12],
    ),
    curva: { adelante: 0.1, atras: 0.07 },
  },
  ventanas: [
    [-Infinity, -0.46],
    [-0.38, Infinity],
  ],
  parales: [0.2, 0.18],
  ejes: [-1.14, 1.22],
  llanta: 0.38,
  puertas: [-0.42, -0.42, 0.66],
  farola: { s: [0.5, 0.7], abajo: [0.83, 0.83], arriba: [1.02, 1.02] },
  stop: { s: [0.66, 0.76], abajo: [0.76, 0.76], arriba: [1.02, 1.02] },
  rejilla: [0.8, 1.0, 0.4, 0.4],
  toma: [0.55, 0.6, 0.4, 0.42],
  parachoques: { adelante: 0.7, atras: 0.68 },
  placaAtras: 0.53,
  rin: { brazos: 6, color: 0x787c7f, grueso: 0.13 },
  campera: true,
  redondas: true,
  repuesto: 1.1,
  placa: PLACA_PARTICULAR,
  pinturas: [0xe9e8e4, 0xe9e8e4, 0x5d6266, 0x8e2a26, 0x3d5240, 0xb9a98a],
};

export const modelosDeCarro = {
  compacto: armarCarro(compacto),
  sedan: armarCarro(sedan),
  camioneta: armarCarro(camioneta),
  campero: armarCarro(campero),
  // Sin aviso en el techo: en las fotos de Popayán no se ve ninguno que lo lleve.
  taxi: armarCarro({ ...deCiudad, placa: PLACA_DE_SERVICIO, pinturas: [AMARILLO_DE_TAXI] }),
};
