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
  AMBAR,
  aLosLados,
  FAROLA,
  FRENO,
  LUZ,
  NEGRO,
  PINTADO,
  PLACA_DE_SERVICIO,
  PLASTICO,
  pegado,
  RIN,
  VIDRIO,
  varas,
} from './formas.ts';
import {
  type Calcomania,
  crearPiel,
  cuerpo,
  enLaPunta,
  enLasEsquinas,
  type Forma,
  franja,
  junta,
  type Par,
  type Piel,
  panel,
  redondelesEnLaPunta,
} from './piel.ts';
import { ejeDeLejos, huecos, rodajeDe, rueda } from './ruedas.ts';

const BLANCO = 0xefeeea;
const LAMINA = 0xc3c7c9;
const UNION = 0x4a4d50;
const RIN_DE_ACERO = { brazos: 6, color: 0x9a9ea1 };
/** El eje de atrás del furgón. */
const ATRAS = { medio: 0.93, z: -1.6, radio: 0.37 };

/** Un rectángulo plano, de frente. */
const tapa = ([x, y, z]: Medida, [ancho, alto]: Par, color: number): Pieza =>
  pegado(
    [y - alto / 2, y + alto / 2].map((sube): Medida[] => [
      [x - ancho / 2, sube, z],
      [x + ancho / 2, sube, z],
    ]),
    color,
  );

/** Un rectángulo en la trompa o en la cola, de `s[0]` a `s[1]` metros del centro. */
const recta = (
  punta: 1 | -1,
  s: Par,
  [abajo, arriba]: Par,
  color: number,
  capa = 1,
): Calcomania => ({
  punta,
  abajo: s.map((x) => [x, abajo] as const),
  arriba: s.map((x) => [x, arriba] as const),
  color,
  capa,
});
const centrada = (piel: Piel, punta: 1 | -1, medio: number, alto: Par, color: number, capa = 1) =>
  enLaPunta(piel, recta(punta, [-medio, medio], alto, color, capa));

const placa = (piel: Piel, punta: 1 | -1, y: number) =>
  centrada(piel, punta, 0.17, [y, y + 0.12], PLACA_DE_SERVICIO, 3);

const espejo = ([x, y, z]: Medida, [ancho, alto, fondo]: Medida, fino: boolean): Pieza =>
  fino ? caja([x, y, z], [ancho, alto, fondo], NEGRO) : tapa([x, y, z], [ancho, alto], NEGRO);

/** La buseta urbana de unas 20 sillas, con la puerta detrás de la llanta de adelante. */
const BUSETA: Forma = {
  medio: 1.03,
  arriba: [
    [-3.44, 2.58],
    [-3, 2.68],
    [0, 2.7],
    [2.9, 2.68],
    [3.44, 2.56],
  ],
  abajo: [
    [-3.44, 0.46],
    [-2.6, 0.38],
    [0, 0.36],
    [2.9, 0.36],
    [3.44, 0.4],
  ],
  corte: {
    fino: [
      [0.96, 0],
      [1, 0.07],
      [1, 0.36],
      [0.985, 0.6],
      [0.955, 0.84],
      [0.9, 0.93],
      [0.76, 1],
      [0, 1.0001],
    ],
    simple: [
      [0.98, 0],
      [1, 0.36],
      [0.955, 0.86],
      [0.78, 1],
    ],
  },
  lomo: 0.07,
  trompa: {
    cierra: 0.17,
    fondo: 0.42,
    perfil: [
      [0.4, 0.05],
      [0.62, 0],
      [1.15, 0.02],
      [2.2, 0.24],
      [2.7, 0.46],
    ],
  },
  cola: {
    cierra: 0.12,
    fondo: 0.34,
    perfil: [
      [0.46, 0.05],
      [0.7, 0],
      [1.2, 0.01],
      [2.7, 0.16],
    ],
  },
  ejes: [-1.85, 2.3],
  llanta: 0.4,
};
const VENTANAS: readonly Par[] = [
  [-3.02, -2.24],
  [-2.2, -1.3],
  [-1.26, -0.36],
  [-0.32, 0.58],
  [0.62, 1.52],
  [1.56, 2.68],
];
const ALTO_DE_VENTANA: Par = [1.28, 2.12];
/** A la derecha de quien maneja: con el frente hacia +z queda en -x. */
const PUERTA = { desde: 1.02, hasta: 1.72, abajo: 0.42, arriba: 2.2 };

/** De lo que va a los dos lados, solo el de la puerta. */
const aLaDerecha = (piezas: readonly Pieza[]) => piezas.slice(0, 1);

interface Librea {
  /** La máscara de adelante y la culata, si son de otro color. */
  readonly mascara?: number;
  /** La franja de abajo y la raya que va bajo las ventanas. */
  readonly faldon: number;
  readonly raya: number;
  readonly aviso: number;
}

/** De cerca, dos focos sobre un fondo oscuro. La direccional va al borde, aparte. */
const farola = (piel: Piel, [adentro, afuera]: Par, alto: Par): Pieza[] => {
  if (!piel.fino) return enLasEsquinas(piel, recta(1, [adentro, afuera], alto, FAROLA, 2.6));
  const [y, radio] = [(alto[0] + alto[1]) / 2, (alto[1] - alto[0]) * 0.42];
  return [
    ...enLasEsquinas(piel, recta(1, [adentro, afuera], alto, 0x3a4147, 2.6)),
    ...[adentro + 0.1, adentro + 0.265].flatMap((s, i) => [
      ...redondelesEnLaPunta(piel, 1, [s, y], radio, 0xaab2b7, 3.3),
      ...redondelesEnLaPunta(piel, 1, [s, y], radio * 0.68, i ? 0xdde3e6 : LUZ, 4),
    ]),
  ];
};

/** La izquierda, que es +x, y la derecha. */
const direccionalesDe = (
  piel: Piel,
  afuera: number,
  alto: Par,
  atras: readonly Pieza[],
): NonNullable<PiezasDeCerca['direccionales']> => {
  const [izquierda = [], derecha = []] = enLasEsquinas(
    piel,
    recta(1, [afuera - 0.07, afuera - 0.01], [alto[0] + 0.02, alto[1] - 0.02], AMBAR, 3.4),
  ).map((pieza, i) => [pieza, ...atras.slice(i, i + 1)]);
  return [izquierda, derecha];
};

/** Los colores de cada empresa, sin su nombre ni su logo. */
const versionDeBuseta = (
  { mascara, faldon, raya, aviso }: Librea,
  fino: boolean,
): PiezasDeVehiculo => {
  const piel = crearPiel(BUSETA, fino);
  const vuelta: Par = [-1.2, 1.2];
  const { desde, hasta, abajo, arriba } = PUERTA;
  return {
    vidrios: [
      ...VENTANAS.flatMap((tramo) => panel(piel, tramo, ALTO_DE_VENTANA, VIDRIO, 2)),
      centrada(piel, 1, 0.98, [1.24, 2.1], VIDRIO, 3.2),
      centrada(piel, -1, 0.8, [1.34, 2.05], VIDRIO, 2),
      ...(fino ? hojasDeLaPuerta(piel) : []),
    ],
    fijas: [
      ...huecos(piel),
      ...franja(piel, [-3.2, 3.2], 0.72, faldon),
      ...panel(piel, [-3.1, 0, 3.05], [1.06, 1.15], raya, 1.3),
      ...([1, -1] as const).flatMap((punta) => [
        enLaPunta(piel, recta(punta, vuelta, [0.47, 0.72], faldon, 1.3)),
        ...(mascara === undefined
          ? []
          : [enLaPunta(piel, recta(punta, vuelta, [0.72, 1.15], mascara, 1.3))]),
      ]),
      centrada(piel, 1, 0.42, [0.84, 0.98], NEGRO, 2),
      placa(piel, 1, 0.5),
      placa(piel, -1, 0.8),
      ...aLaDerecha(panel(piel, [desde, hasta], [abajo, arriba], NEGRO, 2.5)),
      // Los espejos grandes, colgados de la esquina de arriba.
      ...aLosLados(1.14, (lado) => espejo([lado, 1.78, 3.28], [0.15, 0.36, 0.08], fino)),
      ...(fino ? detallesDeBuseta(piel) : []),
    ],
    pintadas: cuerpo(piel, PINTADO),
    luces: [
      ...farola(piel, [0.56, 0.98], [0.78, 0.98]),
      // De cerca el stop va aparte, y aquí queda su marco.
      ...(fino ? marcosDelStop(piel) : stopsDeBuseta(piel)),
      centrada(piel, 1, 0.7, [2.2, 2.44], aviso, 2.6),
    ],
  };
};

const stopsDeBuseta = (piel: Piel): Pieza[] =>
  enLasEsquinas(piel, recta(-1, [0.76, 0.98], [0.89, 1.12], FRENO, 2.6));
const marcosDelStop = (piel: Piel): Pieza[] =>
  enLasEsquinas(piel, recta(-1, [0.74, 1.0], [0.74, 1.14], 0x4a1013, 1.8));

const hojasDeLaPuerta = (piel: Piel): Pieza[] => {
  const alto: Par = [PUERTA.abajo + 0.1, PUERTA.arriba - 0.08];
  const medio = (PUERTA.desde + PUERTA.hasta) / 2;
  return [
    ...aLaDerecha(panel(piel, [PUERTA.desde + 0.05, medio - 0.025], alto, VIDRIO, 3.6)),
    ...aLaDerecha(panel(piel, [medio + 0.025, PUERTA.hasta - 0.05], alto, VIDRIO, 3.6)),
  ];
};

const detallesDeBuseta = (piel: Piel): Pieza[] => [
  // El caucho de los vidrios, y donde se corre cada ventana.
  centrada(piel, 1, 1.02, [1.2, 2.14], NEGRO, 2.3),
  centrada(piel, -1, 0.84, [1.3, 2.09], NEGRO, 1.4),
  ...panel(
    piel,
    [-3.06, 0, 2.72],
    [ALTO_DE_VENTANA[0] - 0.035, ALTO_DE_VENTANA[1] + 0.035],
    NEGRO,
    1.2,
  ),
  ...VENTANAS.flatMap(([a, b]) =>
    panel(piel, [(a + b) / 2 - 0.012, (a + b) / 2 + 0.012], ALTO_DE_VENTANA, 0x1b1c1e, 2.8),
  ),
  ...enLasEsquinas(piel, recta(1, [0.54, 1.0], [0.76, 1.0], NEGRO, 2)),
  // Los espaldares, a contraluz, y la tapa del motor.
  ...VENTANAS.flatMap(([a, b]) =>
    [a, (a + b) / 2].flatMap((z) =>
      panel(piel, [z + 0.1, z + 0.3], [ALTO_DE_VENTANA[0], 1.62], 0x0c0f12, 2.5),
    ),
  ),
  ...[1.18, 1.24].map((y) => centrada(piel, -1, 0.5, [y, y + 0.014], UNION, 2)),
  // La raya de cada parachoques.
  ...([1, -1] as const).map((punta) =>
    enLaPunta(piel, recta(punta, [-1, 1], [0.715, 0.727], UNION, 2)),
  ),
  ...[0.88, 0.94].map((y) => centrada(piel, 1, 0.4, [y - 0.006, y + 0.006], 0x5a5e61, 2.8)),
  ...varas(
    [
      [0.929, 2.26, 3.02],
      [1.134, 2.14, 3.24],
      [1.134, 1.94, 3.28],
    ],
    0.018,
    NEGRO,
    4,
  ),
  ...[-0.55, 0.12].map((x) =>
    vara(
      [
        [x, 1.24, 3.45],
        [x + 0.46, 1.62, 3.37],
      ],
      0.012,
      NEGRO,
      3,
    ),
  ),
  // La escotilla del techo.
  caja([0, 2.79, -0.6], [0.7, 0.08, 0.7], LAMINA),
  vara(
    [
      [0.5, 0.4, -3.2],
      [0.5, 0.4, -3.46],
    ],
    0.04,
    0x6f7376,
    6,
  ),
];

const PIEL_DE_BUSETA = crearPiel(BUSETA, true);
const DE_BUSETA = {
  rodaje: rodajeDe(PIEL_DE_BUSETA, RIN_DE_ACERO),
  stops: stopsDeBuseta(PIEL_DE_BUSETA),
  direccionales: direccionalesDe(
    PIEL_DE_BUSETA,
    0.98,
    [0.78, 0.98],
    enLasEsquinas(PIEL_DE_BUSETA, recta(-1, [0.76, 0.98], [0.76, 0.87], AMBAR, 2.6)),
  ),
};
const armarBuseta = (librea: Librea): ModeloDeVehiculo => ({
  cerca: { ...versionDeBuseta(librea, true), ...DE_BUSETA },
  lejos: versionDeBuseta(librea, false),
  pinturas: [BLANCO, BLANCO, 0xe4e2dc],
});

/** La cabina de un camión pequeño: sin trompa, con el motor debajo de las sillas. */
const CABEZA: Forma = {
  medio: 0.92,
  arriba: [
    [1.0, 2.0],
    [1.5, 2.04],
    [2.1, 2.02],
    [2.56, 1.95],
  ],
  abajo: [
    [1.0, 0.5],
    [2.56, 0.44],
  ],
  corte: {
    fino: [
      [0.95, 0],
      [1, 0.1],
      [1, 0.46],
      [0.97, 0.62],
      [0.9, 0.88],
      [0.82, 0.96],
      [0.66, 1],
      [0, 1.0001],
    ],
    simple: [
      [0.97, 0],
      [1, 0.46],
      [0.9, 0.9],
      [0.7, 1],
    ],
  },
  lomo: 0.05,
  trompa: {
    cierra: 0.14,
    fondo: 0.36,
    perfil: [
      [0.44, 0.04],
      [0.6, 0],
      [1.15, 0.03],
      [1.9, 0.34],
      [2.05, 0.48],
    ],
  },
  ejes: [1.78],
  llanta: 0.37,
};
const FURGON = { medio: 0.98, abajo: 0.86, arriba: 2.62, atras: -2.58, adelante: 0.86 };

const versionDeFurgon = (fino: boolean): PiezasDeVehiculo => {
  const { medio, abajo, arriba, atras, adelante } = FURGON;
  const [alto, largo] = [arriba - abajo, adelante - atras];
  const [y, z] = [(arriba + abajo) / 2, (adelante + atras) / 2];
  const piel = crearPiel(CABEZA, fino);
  const deVidrio: Par = [1.3, 1.82];
  return {
    vidrios: [
      // De lejos la cabina tiene menos cortes y el vidrio la cruzaría.
      centrada(piel, 1, fino ? 0.8 : 0.74, deVidrio, VIDRIO, fino ? 4 : 5),
      ...panel(piel, [1.3, 2.1], deVidrio, VIDRIO, 2),
    ],
    fijas: [
      caja([0, y, z], [medio * 2, alto, largo], BLANCO),
      // Los perfiles de aluminio de las esquinas y del piso.
      ...aLosLados(medio, (x) => caja([x, abajo + 0.04, z], [0.05, 0.12, largo + 0.02], LAMINA)),
      ...(fino
        ? [
            ...aLosLados(medio, (x) =>
              caja([x, arriba - 0.03, z], [0.05, 0.08, largo + 0.02], LAMINA),
            ),
            ...[atras, adelante].flatMap((punta) =>
              aLosLados(medio - 0.02, (x) => caja([x, y, punta], [0.07, alto, 0.05], LAMINA)),
            ),
          ]
        : [tapa([0, y, atras - 0.016], [medio * 2 - 0.08, alto - 0.1], LAMINA)]),
      // El chasís.
      caja([0, 0.66, -0.75], [0.8, 0.22, 3.7], NEGRO),
      ...huecos(piel),
      ...(fino ? [] : ejeDeLejos(ATRAS.medio, ATRAS.z, ATRAS.radio)),
      centrada(piel, 1, 0.98, [0.47, 0.68], PLASTICO, 1.4),
      centrada(piel, 1, 0.44, [0.94, 1.06], NEGRO, 1.4),
      placa(piel, 1, 0.52),
      caja([0, 0.56, atras + 0.04], [1.7, 0.12, 0.06], NEGRO),
      tapa([0, 0.7, atras - 0.016], [0.34, 0.12], PLACA_DE_SERVICIO),
      tapa([0, y, atras - 0.032], [0.03, alto - 0.1], NEGRO),
      ...aLosLados(1.06, (x) => espejo([x, 1.56, 2.3], [0.13, 0.32, 0.07], fino)),
      ...(fino ? detallesDeFurgon(piel, deVidrio) : []),
    ],
    pintadas: cuerpo(piel, PINTADO),
    luces: [
      ...farola(piel, [0.52, 0.92], [0.74, 0.92]),
      ...(fino ? [] : aLosLados(0.78, (x) => tapa([x, 0.7, atras - 0.016], [0.22, 0.12], FRENO))),
    ],
  };
};

const detallesDeFurgon = (piel: Piel, [abajo, arriba]: Par): Pieza[] => {
  const { abajo: piso, arriba: techo, atras } = FURGON;
  const [alto, y] = [techo - piso, (techo + piso) / 2];
  return [
    centrada(piel, 1, 0.84, [abajo - 0.035, arriba + 0.035], NEGRO, 2.6),
    ...panel(piel, [1.26, 2.14], [abajo - 0.035, arriba + 0.035], NEGRO, 1.2),
    ...enLasEsquinas(piel, recta(1, [0.5, 0.94], [0.72, 0.94], NEGRO, 1.6)),
    ...junta(piel, 1.14, [0.95, 1.86], UNION),
    ...junta(piel, 2.2, [0.92, 1.24], UNION),
    ...aLosLados(0.935, (x) => caja([x, 1.14, 1.3], [0.025, 0.03, 0.15], NEGRO)),
    // Las uniones de las láminas del cajón y los reflectivos.
    ...[0.25, 0.5, 0.75].flatMap((parte) =>
      aLosLados(FURGON.medio, (x) =>
        caja(
          [x, y, atras + (FURGON.adelante - atras) * parte],
          [0.012, alto - 0.16, 0.022],
          LAMINA,
        ),
      ),
    ),
    ...[0.12, 0.5, 0.88].flatMap((parte) =>
      aLosLados(FURGON.medio + 0.022, (x) =>
        caja(
          [x, piso + 0.04, atras + (FURGON.adelante - atras) * parte],
          [0.012, 0.04, 0.2],
          FRENO,
        ),
      ),
    ),
    // Las varillas y las bisagras de las puertas de atrás.
    ...aLosLados(0.22, (x) => caja([x, y, atras - 0.02], [0.03, alto - 0.16, 0.03], RIN)),
    ...[0.3, 0.7].flatMap((parte) =>
      aLosLados(0.86, (x) => caja([x, piso + alto * parte, atras - 0.01], [0.18, 0.05, 0.03], RIN)),
    ),
    // El tanque y los guardabarros de caucho.
    caja([0.72, 0.62, -0.25], [0.34, 0.32, 0.7], 0x55585b),
    ...aLosLados(0.75, (x) => caja([x, 0.45, -2.08], [0.42, 0.42, 0.02], NEGRO)),
    ...varas(
      [
        [0.88, 1.72, 2.16],
        [1.06, 1.74, 2.3],
      ],
      0.014,
      NEGRO,
      4,
    ),
    ...[-0.42, 0.06].map((x) =>
      vara(
        [
          [x, 1.3, 2.54],
          [x + 0.38, 1.38, 2.5],
        ],
        0.01,
        NEGRO,
        3,
      ),
    ),
  ];
};

const stopsDeFurgon = aLosLados(0.78, (x) =>
  caja([x, 0.7, FURGON.atras], [0.22, 0.12, 0.05], FRENO),
);

/** Las dos llantas de cada lado, atrás, van en una sola pieza: giran juntas. */
const rodajeDeFurgon = (): Rodaje => {
  const { ruedas, ...igual } = rodajeDe(crearPiel(CABEZA, true), RIN_DE_ACERO);
  const { medio, z, radio } = ATRAS;
  const piezas = rueda(radio, 0.4, RIN_DE_ACERO);
  const atras = [-1, 1].map((lado) => ({ centro: [lado * medio, radio, z] as const, piezas }));
  return { ...igual, ruedas: [...ruedas, ...atras] };
};

export const modelosDeServicio = {
  /** Blanca con máscara azul y franja amarilla: la que más se ve en las fotos de prensa. */
  busetaAzul: armarBuseta({
    mascara: 0x1f4b9c,
    faldon: 0xe9ae22,
    raya: 0x1f4b9c,
    aviso: 0xf3d873,
  }),
  /** Blanca con la franja roja. */
  busetaRoja: armarBuseta({ faldon: 0xb3262b, raya: 0xb3262b, aviso: 0xf0ede2 }),
  /** Blanca con verde. */
  busetaVerde: armarBuseta({ faldon: 0x2f8f5b, raya: 0x2f8f5b, aviso: 0xf0ede2 }),
  furgon: {
    cerca: {
      ...versionDeFurgon(true),
      rodaje: rodajeDeFurgon(),
      stops: stopsDeFurgon,
      direccionales: direccionalesDe(
        crearPiel(CABEZA, true),
        0.92,
        [0.74, 0.92],
        aLosLados(0.62, (x) => caja([x, 0.7, FURGON.atras], [0.1, 0.12, 0.05], AMBAR)).toReversed(),
      ),
    },
    lejos: versionDeFurgon(false),
    pinturas: [BLANCO, BLANCO, BLANCO, 0xb4b7ba, 0x2d5d94],
  },
} satisfies Record<string, ModeloDeVehiculo>;
