import type { Detalle, Medida, Pieza } from '@popatown/core';
import {
  adorno,
  ambos,
  arco,
  bordear,
  caja,
  columna,
  cuadro,
  type Linea,
  moldura,
  pinaculo,
  placa,
  quebrar,
  redondo,
  silueta,
  subir,
  torno,
} from './molduras.ts';
import { relieve } from './piezas.ts';
import {
  ALTO_BAJO,
  ALTO_DE_LA_NAVE,
  CREMA,
  CREMA_CLARA,
  GRUESO,
  HOJA,
  HUECO,
  MEDIA_NAVE,
  MEDIO_FRENTE,
  NEGRUZCA,
  PIEDRA,
  PIEDRA_CLARA,
  PIEDRA_GRIS,
  PIEDRA_OSCURA,
  VIDRIO,
} from './san-francisco-planta.ts';

// El frente de San Francisco. Las alturas se calcularon con las personas de las fotos: ±1 m. Lo demás va en
// proporción a ellas.

/** Desde el eje de la puerta hacia cada lado. */
const COLUMNAS = [-3.76, -2.26, 2.26, 3.76];
const HORNACINAS = [-4.72, 4.72];
const PILASTRAS = [-9.1, -5.62, 5.62, 9.1];
const PUERTAS = [-7.3, 7.3];
/** Donde se acaba la piedra y empieza la cornisa crema. */
const PIE_DE_LA_CORNISA = 6.1;
const PEDESTAL = 1.75;

const clavos = (ancho: number, alturas: readonly number[], cada: number, sale: number) =>
  alturas.flatMap((y) => {
    const cuantos = Math.floor(ancho / cada);
    return Array.from({ length: cuantos }, (_, i) =>
      placa([(i - (cuantos - 1) / 2) * cada], y, cuadro(0.075, 0.075), sale, NEGRUZCA),
    );
  });

/**
 * Los reflectores cálidos que se ven en las columnas en un video de Alejandro (31-12-2026). Cuántos son es estimado.
 * El mapa de luz se mira desde arriba: los de una fila ya bañan todo el alto, y los de arriba solo brillan.
 */
const reflectores = (
  en: readonly number[],
  base: number,
  sale: number,
  fuerza: number,
): Detalle => ({
  tipo: 'adorno',
  en,
  base,
  separacion: sale,
  piezas: [caja([0, 0, 0], [0.2, 0.16, 0.2], NEGRUZCA)],
  foco: { grupo: 'iglesias', radio: 6.5, fuerza, lampara: { altura: 0.08, radio: 0.12 } },
});

/** El anillo de piedra que rodea un arco, con más relieve que el marco. */
const anillo = (radio: number, centro: number, ancho: number): Pieza =>
  moldurado(
    [[-radio, 0], ...arco(radio, centro, 10), [radio, 0]],
    [
      [0, 0],
      [0, 0.2],
      [ancho, 0.24],
      [ancho, 0],
    ],
  );
const moldurado = (linea: Linea, perfil: Linea) => bordear(linea, perfil, PIEDRA_CLARA);

/** Figura de hábito largo con capucha, sin rasgos y con las manos cruzadas al pecho. */
const fraile = ([x, y, z]: Medida, alto: number): readonly Pieza[] => {
  const m = alto / 1.7;
  const en = (a: number, b: number, c: number): Medida => [x + a * m, y + b * m, z + c * m];
  const corte = (b: number, ancho: number, fondo: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const giro = (i / 6) * Math.PI * 2;
      return en(Math.cos(giro) * ancho, b, Math.sin(giro) * fondo);
    });
  return [
    {
      forma: 'casco',
      cortes: [
        corte(0, 0.31, 0.22),
        corte(0.8, 0.22, 0.18),
        corte(1.2, 0.27, 0.18),
        corte(1.4, 0.12, 0.13),
      ],
      color: PIEDRA_CLARA,
    },
    {
      forma: 'tubo',
      puntos: [
        [en(0, 1.48, 0.02), 0.15 * m],
        [en(0, 1.56, 0.02), 0.13 * m],
      ],
      lados: 6,
      redondo: true,
      color: PIEDRA_CLARA,
    },
    ...[-1, 1].map(
      (lado): Pieza => ({
        forma: 'tubo',
        puntos: [
          [en(lado * 0.26, 1.24, 0.02), 0.08 * m],
          [en(lado * 0.27, 0.95, 0.12), 0.08 * m],
          [en(lado * -0.06, 1.12, 0.24), 0.05 * m],
        ],
        lados: 4,
        color: PIEDRA,
      }),
    ),
  ];
};

/** El follaje tallado: rollos a los lados de una concha. */
const COPETE: Linea = ambos([
  [0, 0.62],
  [0.14, 0.48],
  [0.24, 0.6],
  [0.36, 0.5],
  [0.3, 0.34],
  [0.5, 0.36],
  [0.62, 0.18],
  [0.56, 0],
  [0.4, 0.1],
  [0.24, 0.02],
  [0.12, 0.14],
]);

/** Óvalo de borde ondulado, como los marcos de los óculos. */
const festoneado = (radioX: number, radioY: number, ondas: number): Linea =>
  redondo(1, 1, ondas * 2).map(([x, y], i) => {
    const largo = i % 2 ? 0.84 : 1;
    return [x * radioX * largo, y * radioY * largo] as const;
  });

/** Cuatro de cada nueve piedras se notan más claras o más oscuras que las demás. */
const sillares: readonly Detalle[] = Array.from({ length: 13 }, (_, fila) =>
  Array.from({ length: 25 }, (_, i) => {
    const x = (i - 12 + (fila % 2) / 2) * 0.76;
    const y = 0.35 + fila * 0.43;
    const libre =
      (Math.abs(x) > 1.95 || y > 5.35) &&
      PUERTAS.every((puerta) => Math.abs(x - puerta) > 1.65 || (y > 3.9 && y < 4.4)) &&
      Math.abs(x) < 9.2 &&
      [...HORNACINAS, ...COLUMNAS].every((otra) => Math.abs(x - otra) > 0.75);
    const suerte = (fila * 5 + i * 7) % 9;
    if (!libre || suerte > 3) return [];
    return [placa([x], y, cuadro(0.72, 0.4), 0.008, suerte < 2 ? 0xafaba1 : 0x98948b)];
  }).flat(),
).flat();

const puertaGrande: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: [0],
    ancho: 2.8,
    base: 0,
    alto: 5,
    forma: 'arco',
    fondo: 0.5,
    color: HOJA,
    marco: { ancho: 0.34, color: PIEDRA },
    dentro: [
      placa([0], 0, cuadro(0.04, 4.95), 0.02, HUECO),
      placa([0], 2.75, cuadro(2.75, 0.05), 0.02, HUECO),
      placa([-0.98, -0.49, 0.49, 0.98], 0, cuadro(0.018, 4.4), 0.015, HUECO),
      ...clavos(2.6, [0.5, 1.4, 2.4, 3.05, 3.8], 0.4, 0.04),
    ],
  },
  adorno([0], 0, [
    anillo(1.42, 3.6, 0.2),
    // La clave y las impostas.
    caja([0, 5.12, 0.18], [0.34, 0.5, 0.36], PIEDRA_CLARA, [0.5, 0.36]),
    ...[-1.58, 1.58].map((x) => caja([x, 3.6, 0.17], [0.52, 0.17, 0.36], PIEDRA_CLARA)),
  ]),
];

const puertasDeLosLados: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: PUERTAS,
    ancho: 2.2,
    base: 0,
    alto: 3.6,
    forma: 'arco',
    fondo: 0.45,
    color: HOJA,
    marco: { ancho: 0.22, color: PIEDRA_CLARA },
    dentro: [
      placa([0], 0, cuadro(0.04, 3.55), 0.02, HUECO),
      placa([-0.55, 0.55], 0, cuadro(0.018, 3.2), 0.015, HUECO),
      // La ventanilla de rejilla.
      placa([-0.42], 1.9, cuadro(0.4, 0.42), 0.02, HUECO),
      ...clavos(2, [0.5, 1.4, 2.6], 0.5, 0.04),
    ],
  },
  relieve([-8.55, -6.05, 6.05, 8.55], 0.34, 2.42, 0.14, 0.2, PIEDRA_CLARA),
  // Los óculos ovalados, con su reja.
  silueta(PUERTAS, 5.12, festoneado(1.02, 0.68, 12), 0.13, PIEDRA_CLARA),
  silueta(PUERTAS, 5.12, redondo(0.66, 0.4), 0.17, PIEDRA),
  placa(PUERTAS, 5.12, redondo(0.54, 0.29), 0.18, HUECO),
  placa(
    PUERTAS.flatMap((x) => [x - 0.2, x, x + 0.2]),
    4.85,
    cuadro(0.025, 0.54),
    0.19,
    PIEDRA_OSCURA,
  ),
];

const pilastras: readonly Detalle[] = [
  relieve(PILASTRAS, 0.62, PEDESTAL, 3.7, 0.14, PIEDRA),
  relieve(PILASTRAS, 0.78, 0, PEDESTAL - 0.14, 0.24, PIEDRA_GRIS),
  relieve(PILASTRAS, 0.86, PEDESTAL - 0.14, 0.14, 0.32, PIEDRA_CLARA),
  placa(PILASTRAS, 0.85, redondo(0.2, 0.42), 0.25, PIEDRA_CLARA),
  adorno(PILASTRAS, PIE_DE_LA_CORNISA - 0.65, [
    caja([0, 0.27, 0.12], [0.62, 0.54, 0.24], PIEDRA_OSCURA, [0.98, 0.44]),
    caja([0, 0.6, 0.18], [1.02, 0.1, 0.46], PIEDRA_OSCURA),
  ]),
];

const DELANTE = 0.46;
const columnas: readonly Detalle[] = [
  // Detrás de cada columna hay una pilastra lisa.
  relieve(COLUMNAS, 0.66, PEDESTAL, 4.3, 0.12, PIEDRA_GRIS),
  relieve(COLUMNAS, 0.86, 0, PEDESTAL - 0.16, 0.8, PIEDRA_GRIS),
  relieve(COLUMNAS, 0.96, PEDESTAL - 0.16, 0.16, 0.88, PIEDRA_CLARA),
  relieve(COLUMNAS, 0.96, 0, 0.26, 0.88, PIEDRA),
  placa(
    COLUMNAS,
    0.95,
    [
      [-0.24, 0],
      [0, 0.46],
      [0.24, 0],
      [0, -0.46],
    ],
    0.81,
    PIEDRA_CLARA,
  ),
  // El tablero que une los pedestales por debajo de cada hornacina.
  relieve([-3, 3, -4.75, 4.75], 0.9, 0, PEDESTAL - 0.16, 0.2, PIEDRA),
  relieve([-3, 3, -4.75, 4.75], 0.9, PEDESTAL - 0.16, 0.16, 0.28, PIEDRA_CLARA),
  placa([-3, 3, -4.75, 4.75], 0.5, cuadro(0.6, 0.75), 0.21, PIEDRA_GRIS),
  adorno(
    COLUMNAS,
    PEDESTAL,
    columna({
      pie: [0, 0, DELANTE],
      alto: PIE_DE_LA_CORNISA - PEDESTAL,
      radio: 0.25,
      color: PIEDRA_CLARA,
      capitel: PIEDRA_OSCURA,
      tallada: PIEDRA,
    }),
  ),
];

const hornacinas: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: HORNACINAS,
    ancho: 0.8,
    base: 2.65,
    alto: 1.95,
    forma: 'arco',
    fondo: 0.42,
    color: PIEDRA_OSCURA,
    marco: { ancho: 0.14, color: PIEDRA_CLARA },
  },
  relieve(
    HORNACINAS.flatMap((x) => [x - 0.5, x + 0.5]),
    0.2,
    4.1,
    0.1,
    0.16,
    PIEDRA_CLARA,
  ),
  silueta(HORNACINAS, 4.86, COPETE, 0.12, PIEDRA_CLARA),
  adorno(HORNACINAS, 0, [
    // La repisa, en gajos.
    torno(
      [0, 0, 0],
      [
        [0.06, 1.95],
        [0.32, 2.08],
        [0.4, 2.3],
        [0.36, 2.38],
        [0.52, 2.5],
        [0.52, 2.66],
        [0, 2.66],
      ],
      PIEDRA,
      10,
    ),
    torno(
      [0, 2.64, -0.1],
      [
        [0.3, 0],
        [0.27, 0.12],
        [0, 0.12],
      ],
      PIEDRA_CLARA,
      6,
    ),
    ...fraile([0, 2.76, -0.1], 1.5),
  ]),
];

/** Los tres pisos de la cornisa crema: arquitrabe, friso y vuelo, con su filo negro. */
export const cornisaBaja = (camino: readonly Medida[]): readonly Pieza[] => [
  moldura(
    subir(camino, PIE_DE_LA_CORNISA),
    [
      [0, 0],
      [0.06, 0],
      [0.14, 0.34],
      [0, 0.42],
    ],
    CREMA_CLARA,
  ),
  moldura(
    subir(camino, PIE_DE_LA_CORNISA + 0.42),
    [
      [0, 0],
      [0.05, 0],
      [0.05, 0.72],
      [0, 0.72],
    ],
    CREMA,
  ),
  moldura(
    subir(camino, PIE_DE_LA_CORNISA + 1.14),
    [
      [0, 0],
      [0.14, 0.02],
      [0.3, 0.3],
      [0.3, 0.38],
      [0, 0.4],
    ],
    CREMA_CLARA,
  ),
  moldura(
    subir(camino, PIE_DE_LA_CORNISA + 1.52),
    [
      [0, 0],
      [0.4, 0.02],
      [0.46, 0.24],
      [0, 0.3],
    ],
    CREMA,
  ),
  moldura(
    subir(camino, PIE_DE_LA_CORNISA + 1.76),
    [
      [0, 0],
      [0.5, 0],
      [0.48, 0.1],
      [0, 0.24],
    ],
    NEGRUZCA,
  ),
];

const ROMBO: Linea = [
  [-0.1, 0],
  [0, 0.1],
  [0.1, 0],
  [0, -0.1],
];
export const rombos = (en: readonly number[], vuelo = 0.16): Detalle =>
  placa(en, PIE_DE_LA_CORNISA + 0.78, ROMBO, vuelo, PIEDRA_OSCURA);

const cornisa: readonly Detalle[] = [
  adorno([0], 0, [
    ...cornisaBaja([
      // Da la vuelta por la esquina de la calle 4.
      [-MEDIO_FRENTE, 0, -GRUESO],
      ...quebrar(-MEDIO_FRENTE, MEDIO_FRENTE, COLUMNAS, { ancho: 0.8, muro: 0.1, sale: 0.72 }),
    ]),
    // El escudo sobre la puerta.
    {
      forma: 'casco',
      cortes: [
        festoneado(0.5, 0.56, 7).map(([x, y]): Medida => [x, 6.95 + y, 0.12]),
        festoneado(0.44, 0.5, 7).map(([x, y]): Medida => [x, 6.95 + y, 0.34]),
      ],
      color: PIEDRA,
    },
    caja([0, 6.97, 0.35], [0.4, 0.46, 0.08], PIEDRA_CLARA, [0.4, 0.08]),
  ]),
  rombos([
    -9, -8.2, -7.3, -6.4, -5.6, -4.8, -3, -1.5, -0.9, 0.9, 1.5, 3, 4.8, 5.6, 6.4, 7.3, 8.2, 9,
  ]),
  rombos(COLUMNAS, 0.78),
];

// --- El muro alto y sus aletas ---

/** El borde de una aleta, de afuera hacia adentro: el rollo de la punta, la loma y la curva que sube. */
const ALETA: Linea = [
  [9.55, 8.3],
  [9.45, 8.62],
  [9.15, 8.82],
  [8.75, 8.8],
  [8.35, 8.72],
  [7.8, 8.82],
  [7.3, 9.12],
  [6.85, 9.5],
  [6.45, 9.62],
  [6.15, 9.45],
  [6.02, 9.2],
  [5.92, 9.5],
  [5.65, 9.62],
  [5.35, 9.85],
  [5.1, 10.4],
  [4.95, 11.2],
  [4.82, 12.3],
];
const espejar = (linea: Linea): Linea => linea.map(([x, y]) => [-x, y] as const);
/** Los dos lados, cada uno de izquierda a derecha. */
const aletas: readonly Linea[] = [espejar(ALETA), ALETA.toReversed()];

const FILO: Linea = [
  [0, -0.4],
  [0, 0.14],
  [0.12, 0.16],
  [0.16, -0.4],
];

const lados: readonly Detalle[] = [
  ...aletas.map((linea) => {
    const [primero = [0, 0], ultimo = [0, 0]] = [linea[0], linea.at(-1)];
    return silueta(
      [0],
      0,
      [[primero[0], ALTO_BAJO], ...linea, [ultimo[0], ALTO_BAJO]],
      0.02,
      CREMA,
      0.4,
    );
  }),
  adorno([0], 0, [
    ...aletas.map((linea) => bordear(linea, FILO, PIEDRA_GRIS)),
    // La franja sobre la cornisa.
    ...[-1, 1].map((lado) => caja([lado * 7.2, 8.2, -0.02], [4.7, 0.26, 0.34], PIEDRA_GRIS)),
    ...[-6.72, 6.72].flatMap((x) => [
      caja([x, 9.72, -0.1], [0.72, 0.2, 0.72], NEGRUZCA),
      pinaculo([x, 9.82, -0.1], 1.45, NEGRUZCA),
      // El adorno que cuelga debajo del pináculo.
      torno(
        [x, 0, 0.06],
        [
          [0, 8.75],
          [0.1, 8.95],
          [0.05, 9.05],
          [0.2, 9.35],
          [0.3, 9.62],
        ],
        NEGRUZCA,
        5,
      ),
    ]),
    ...[-5.5, 5.5].map((x) => pinaculo([x, 8.33, 0.05], 0.75, NEGRUZCA)),
  ]),
  silueta([-8.85, 8.85], 8.5, redondo(0.27, 0.27, 10), 0.2, PIEDRA_GRIS),
];

// --- El remate ---

/** De adentro hacia afuera. */
const REMATE: Linea = ambos([
  [0, 17.4],
  [0.6, 17.28],
  [1.15, 16.88],
  [1.52, 16.32],
  [1.66, 15.75],
  [2.2, 15.72],
  [2.8, 15.5],
  [3.3, 15.08],
  [3.8, 14.78],
  [4.3, 14.68],
  [4.8, 14.68],
]);

const remate: readonly Detalle[] = [
  silueta(
    [0],
    0,
    [[-4.8, ALTO_DE_LA_NAVE - 0.02], ...REMATE, [4.8, ALTO_DE_LA_NAVE - 0.02]],
    0.01,
    CREMA,
    1.4,
  ),
];

const ENTRE_ARRIBA = ALTO_DE_LA_NAVE - 0.95;
/** La cornisa alta sube en arco sobre la ventana. */
const enArco = (camino: readonly Medida[]): readonly Medida[] => {
  const centro = arco(1.62, 0, 10, 1).map(([x, y]): Medida => [x, y, 0.06]);
  const corte = camino.findIndex(([x]) => x > 0);
  return [...camino.slice(0, corte), ...centro, ...camino.slice(corte)];
};
const CAMINO_ALTO = enArco([
  [-MEDIA_NAVE, 0, -1.7],
  ...quebrar(-MEDIA_NAVE, MEDIA_NAVE, COLUMNAS, { ancho: 0.62, muro: 0.06, sale: 0.52 }),
  [MEDIA_NAVE, 0, -1.7],
]);

const cornisaAlta: readonly Pieza[] = (
  [
    [
      0,
      [
        [0, 0],
        [0.05, 0],
        [0.12, 0.26],
        [0, 0.3],
      ],
      CREMA_CLARA,
    ],
    [
      0.5,
      [
        [0, 0],
        [0.1, 0],
        [0.32, 0.3],
        [0, 0.34],
      ],
      CREMA_CLARA,
    ],
    [
      0.82,
      [
        [0, 0],
        [0.38, 0],
        [0.36, 0.1],
        [0, 0.22],
      ],
      NEGRUZCA,
    ],
  ] as const
).map(([y, perfil, color]) => moldura(subir(CAMINO_ALTO, ENTRE_ARRIBA + y), perfil, color));

const tablero = (en: readonly number[], base: number, ancho: number, alto: number): Detalle => ({
  tipo: 'relieve',
  en,
  ancho,
  base,
  alto,
  vuelo: 0.05,
  borde: 0.07,
  color: CREMA_CLARA,
});

const ventana: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: [0],
    ancho: 1.6,
    base: 9.95,
    alto: 2.25,
    forma: 'arco',
    fondo: 0.35,
    color: VIDRIO,
    marco: { ancho: 0.3, color: PIEDRA },
    dentro: [
      placa([-0.4, 0, 0.4], 9.95, cuadro(0.05, 2.1), 0.03, HOJA),
      ...[10.35, 10.75, 11.15, 11.55].map((y) => placa([0], y, cuadro(1.6, 0.05), 0.03, HOJA)),
    ],
  },
  // La hornacina de piedra que la sostiene, con un rollo a cada lado.
  silueta(
    [0],
    8.38,
    ambos([
      [0, 1.66],
      [1.06, 1.6],
      [1.06, 1.42],
      [0.78, 1.36],
      [0.76, 0.95],
      [1.0, 0.5],
      [1.12, 0.14],
      [1.0, 0],
    ]),
    0.24,
    PIEDRA,
  ),
  placa([0], 8.6, [[-0.27, 0], ...arco(0.27, 0.88, 6), [0.27, 0]], 0.25, HUECO),
  adorno([0], 0, [
    caja([0, 8.55, 0.38], [0.8, 0.12, 0.34], PIEDRA_CLARA),
    ...fraile([0, 8.61, 0.4], 1.02),
    ...[-0.44, 0.44].map((x) => caja([x, 9.1, 0.3], [0.14, 1.05, 0.16], PIEDRA_CLARA)),
    caja([0, 9.78, 0.34], [1.5, 0.13, 0.36], PIEDRA_CLARA),
  ]),
];

/** Los brazos cruzados frente a una cruz, sobre una nube: el emblema de los franciscanos. */
const emblema: readonly Detalle[] = [
  placa(
    [0],
    14.42,
    [
      [-0.62, -0.3],
      [-0.7, 0],
      [-0.52, 0.22],
      [-0.4, 0.12],
      [-0.2, 0.26],
      [0, 0.14],
      [0.2, 0.26],
      [0.4, 0.12],
      [0.52, 0.22],
      [0.7, 0],
      [0.62, -0.3],
      [0.36, -0.48],
      [0, -0.42],
      [-0.36, -0.48],
    ],
    0.06,
    0xa9cbdc,
  ),
  silueta([0], 14.4, cuadro(0.17, 0.95), 0.14, 0x6a4631),
  silueta([0], 14.92, cuadro(0.66, 0.17), 0.14, 0x6a4631),
  silueta(
    [0],
    14.2,
    [
      [-0.5, 0.1],
      [0.22, 0.62],
      [0.32, 0.5],
      [-0.36, -0.04],
    ],
    0.19,
    0x8a5a44,
  ),
  silueta(
    [0],
    14.2,
    [
      [0.36, -0.04],
      [-0.32, 0.5],
      [-0.22, 0.62],
      [0.5, 0.1],
    ],
    0.22,
    0xb98a6c,
  ),
];

export const frenteAlto: readonly Detalle[] = [
  ...remate,
  adorno([0], 0, [
    ...cornisaAlta,
    bordear(
      REMATE,
      [
        [-0.5, 0],
        [-0.42, 0.14],
        [-0.12, 0.3],
        [-0.12, 0],
      ],
      CREMA_CLARA,
    ),
    bordear(
      REMATE,
      [
        [-0.12, -0.8],
        [-0.12, 0.36],
        [0.02, 0.38],
        [0.1, -0.8],
      ],
      PIEDRA_GRIS,
    ),
    ...(
      [
        [0, 17.45],
        [-2.05, 15.78],
        [2.05, 15.78],
        [-4.5, 14.74],
        [4.5, 14.74],
      ] as const
    ).map(([x, y]) => pinaculo([x, y, -0.2], 1.35, NEGRUZCA)),
    ...COLUMNAS.map((x) => pinaculo([x, ALTO_DE_LA_NAVE + 0.02, 0.4], 1.2, NEGRUZCA)),
  ]),
  // El pie de las columnas y la franja que las une.
  relieve([0], MEDIA_NAVE * 2, ALTO_BAJO, 0.3, 0.1, PIEDRA_GRIS),
  relieve(COLUMNAS, 0.62, ALTO_BAJO, 0.46, 0.58, PIEDRA_GRIS),
  relieve(COLUMNAS, 0.5, 8.5, 3.6, 0.1, CREMA_CLARA),
  adorno(
    COLUMNAS,
    8.54,
    columna({
      pie: [0, 0, 0.32],
      alto: ENTRE_ARRIBA - 8.54,
      radio: 0.18,
      color: PIEDRA_GRIS,
      capitel: PIEDRA_OSCURA,
      tallada: PIEDRA,
      lados: 6,
    }),
  ),
  tablero([-3.01, 3.01], 8.8, 0.62, 2.9),
  tablero([-4.42, 4.42], 8.8, 0.48, 2.9),
  // Entre la cornisa alta y el remate.
  relieve([-2, 2, -3.76, 3.76], 0.4, 13.25, 1.1, 0.07, CREMA_CLARA),
  tablero([-2.9, 2.9], 13.35, 0.9, 1.2),
  ...ventana,
  ...emblema,
  { tipo: 'reloj', en: [0], base: 16.02, radio: 0.48 },
  reflectores([-3, 3], ENTRE_ARRIBA - 0.5, 0.7, 0),
];

export const portada: readonly Detalle[] = [
  reflectores([...PILASTRAS, -3, 3], PIE_DE_LA_CORNISA + 0.2, 0.95, 0.55),
  ...puertaGrande,
  ...puertasDeLosLados,
  ...pilastras,
  ...columnas,
  ...hornacinas,
  ...sillares,
  ...cornisa,
  ...lados,
];
