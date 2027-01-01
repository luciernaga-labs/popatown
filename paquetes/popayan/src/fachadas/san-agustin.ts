import type { Cuerpo, Detalle, Pieza } from '@popatown/core';
import { bajantes, faroles } from './adornos.ts';
import { barandas, ventanas } from './casona.ts';
import { HIERRO } from './colores.ts';
import {
  adorno,
  ambos,
  bordear,
  caja,
  type Linea,
  moldura,
  placa,
  quebrar,
  redondo,
  silueta,
  subir,
  torno,
} from './molduras.ts';
import { asomar, canal, relieve, rosca, sobreLaCalle } from './piezas.ts';
import type { Receta } from './receta.ts';

// Iglesia de San Agustín. Se miró en fotos de DavidSMSilva en Wikimedia Commons: la esquina (17-01-2022), la portada
// (13-06-2022) y la puerta de la carrera 6 (30-06-2022). Las proporciones salen de la primera y la segunda, con la
// persona de la puerta como escala: ±0,8 m en las alturas y ±1 m a lo largo. Los vuelos, los fondos, el costado de la
// nave alta y los lados de las torres que dan a los techos son estimados.

const BLANCO = 0xf4f2ec;
const ROJO = 0x84504c;
const ROJO_OSCURO = 0x6e403d;
const LADRILLO = 0xb5a890;
const PIEDRA = 0x77746c;
const PIEDRA_OSCURA = 0x5b5953;
const HUECO = 0x2b2c30;
const TEJA_VIEJA = 0x6b5344;
const BRONCE = 0x4f524b;
const COLORES = {
  muro: BLANCO,
  techo: TEJA_VIEJA,
  carpinteria: HUECO,
  piedra: BLANCO,
  hierro: HIERRO,
} as const;

/** Metros del frente, desde la esquina de la torre hasta el convento. */
const FRENTE = 22.57;
const alOriente = sobreLaCalle([-76.6069183, 2.4396876], [-76.6067274, 2.4396185]);
/** Metros hacia el occidente desde la esquina de la torre, y metros hacia el sur desde el frente. */
const planta = (
  [oriente, occidente]: readonly [number, number],
  [frente, fondo]: readonly [number, number],
) =>
  (
    [
      [occidente, frente],
      [oriente, frente],
      [oriente, fondo],
      [occidente, fondo],
    ] as const
  ).map(([lado, hondo]) => alOriente(FRENTE - lado, hondo));
/** Un dedo por fuera del lote, para que el muro que da a la calle sea el del cuerpo. */
const rectangulo = (...lados: Parameters<typeof planta>) => asomar(planta(...lados));

const TORRE = 6.2;
const SEGUNDA_TORRE = 20.9;
const FIN = 30.4;
const NAVE = [TORRE, 17.4] as const;
const ALERO_BAJO = 4.9;
const ALERO_DE_LA_NAVE = 8.4;

/** Dintel de ladrillo abierto hacia arriba, sobre una ventana. */
const dintel = (en: readonly number[], base: number, ancho: number): Detalle =>
  placa(
    en,
    base,
    [
      [-ancho / 2, 0],
      [-ancho / 2 - 0.14, 0.36],
      [ancho / 2 + 0.14, 0.36],
      [ancho / 2, 0],
    ],
    0.03,
    LADRILLO,
  );

const conDintel = (
  en: readonly number[],
  base: number,
  alto: number,
  ancho: number,
): readonly Detalle[] => [
  ventanas(en, base, alto, ancho),
  { ...barandas(en, ancho, base, alto, 0), material: 'rombos', cantidad: 3 },
  dintel(en, base + alto, ancho),
];

/** El zócalo de sillares, con la junta de sus dos hiladas. */
const sillares: readonly Detalle[] = [
  { tipo: 'relieve', base: 0, alto: 0.4, vuelo: 0.08, color: PIEDRA },
  { tipo: 'relieve', base: 0.43, alto: 0.37, vuelo: 0.06, color: PIEDRA },
  { tipo: 'relieve', base: 0.4, alto: 0.03, vuelo: 0.03, color: PIEDRA_OSCURA },
];

// --- La portada ---

const ALTO_DEL_FRENTE = 10.3;
/** El eje de la puerta, desde el centro del muro que queda a la derecha de la torre. */
const EJE = 11.4 - (TORRE + FRENTE) / 2;
const enElEje = (...lados: readonly number[]) => lados.map((lado) => EJE + lado);

const PEDESTAL = 1.75;
const CAPITEL = 8.55;
/** Metros del eje y del muro a cada columna. Las de adentro salen más. */
const COLUMNAS = [
  [-4.3, 0.5],
  [-2.95, 0.8],
  [2.95, 0.8],
  [4.3, 0.5],
] as const;
const PARES = [-3.62, 3.62] as const;

const columnas = adorno(
  [EJE],
  0,
  COLUMNAS.flatMap(([x, z]): Pieza[] => [
    torno(
      [x, PEDESTAL, z],
      [
        [0.52, 0],
        [0.52, 0.16],
        [0.38, 0.42],
      ],
      ROJO,
      8,
    ),
    torno(
      [x, PEDESTAL, z],
      [
        [0.38, 0.42],
        [0.37, 2.6],
        [0.31, CAPITEL - PEDESTAL],
      ],
      BLANCO,
      8,
    ),
    // El capitel jónico: un cojín, y aparte sus volutas.
    caja([x, CAPITEL + 0.2, z], [0.86, 0.26, 0.74], ROJO),
  ]),
);

/** Dos en cada capitel, mirando a la calle. */
const volutas = COLUMNAS.map(([x, z]) =>
  placa(enElEje(x - 0.42, x + 0.42), CAPITEL + 0.1, redondo(0.21, 0.21, 8), z + 0.39, ROJO),
);

const pedestales: readonly Detalle[] = [
  relieve(enElEje(-4.3, 4.3), 1.25, 0, PEDESTAL, 1.05),
  relieve(enElEje(-2.95, 2.95), 1.45, 0, PEDESTAL, 1.35),
  // Las piedras que quedaron a la vista en el revoque.
  placa(
    enElEje(-2.95, 2.95),
    1,
    [
      [-0.42, 0],
      [-0.42, 0.34],
      [0.42, 0.34],
      [0.42, 0],
    ],
    1.37,
    PIEDRA,
  ),
  placa(
    enElEje(-4.3, 4.3),
    1,
    [
      [-0.3, 0],
      [-0.3, 0.34],
      [0.3, 0.34],
      [0.3, 0],
    ],
    1.07,
    PIEDRA,
  ),
];

const orilla = (sale: number) =>
  quebrar(EJE - 5, EJE + 5, [EJE - PARES[1], EJE + PARES[1]], {
    ancho: 2.5,
    muro: 0.12,
    sale,
  });
/** El arquitrabe rojo, el friso blanco y la cornisa roja, que salen sobre cada par de columnas. */
const entablamento = adorno(
  [0],
  0,
  (
    [
      [CAPITEL + 0.33, 0.55, 0.06, ROJO],
      [CAPITEL + 0.88, 0.5, 0, BLANCO],
      [CAPITEL + 1.38, 0.32, 0.1, ROJO_OSCURO],
      [CAPITEL + 1.7, 0.24, 0.3, BLANCO],
      [CAPITEL + 1.94, 0.12, 0.38, ROJO],
    ] as const
  ).map(([base, alto, sale, color], i, todas) =>
    moldura(
      subir(orilla(1.15), base),
      [
        [0, 0],
        [sale, 0],
        [sale, alto],
        // La de encima tapa la cara de arriba de las demás.
        ...(i === todas.length - 1 ? [[-0.1, alto] as const] : []),
      ],
      color,
    ),
  ),
);

/** Los dientes rojos bajo la cornisa. */
const dentellones: readonly Detalle[] = [
  {
    tipo: 'relieve',
    en: [EJE - PARES[1], EJE + PARES[1]],
    ancho: 2.6,
    base: CAPITEL + 1.6,
    alto: 0.1,
    vuelo: 1.38,
    denticulos: true,
    color: ROJO,
  },
  {
    tipo: 'relieve',
    en: [EJE],
    ancho: 4.6,
    base: CAPITEL + 1.6,
    alto: 0.1,
    vuelo: 0.35,
    denticulos: true,
    color: ROJO,
  },
];

const SOBRE_LA_CORNISA = CAPITEL + 2.06;
const PICO = 2.15;
/** La pendiente del frontón, del centro hacia la derecha. */
const faldon = (desde: number, hasta: number): Linea =>
  [desde, hasta].map((x) => [x, PICO * (1 - x / 5.1)] as const);
const perfilDelFaldon = (sale: number): Linea => [
  [-0.3, sale - 0.25],
  [-0.05, sale],
  [0.14, sale + 0.12],
  [0.14, 0],
];

const fronton: readonly Detalle[] = [
  silueta(
    [EJE],
    SOBRE_LA_CORNISA,
    ambos([
      [0, PICO],
      [5.1, 0],
    ]),
    0.3,
    BLANCO,
    0.6,
  ),
  // En los lados el frontón sale con las columnas: por eso se ve partido.
  silueta(
    enElEje(0),
    SOBRE_LA_CORNISA,
    [
      [-5, 0],
      [-2.4, PICO * (1 - 2.4 / 5.1)],
      [-2.4, 0],
    ],
    1.15,
    BLANCO,
  ),
  silueta(
    enElEje(0),
    SOBRE_LA_CORNISA,
    [
      [2.4, 0],
      [2.4, PICO * (1 - 2.4 / 5.1)],
      [5, 0],
    ],
    1.15,
    BLANCO,
  ),
  adorno([EJE], SOBRE_LA_CORNISA, [
    bordear(ambos(faldon(0, 2.4)), perfilDelFaldon(0.5), ROJO),
    bordear(faldon(2.3, 5.2), perfilDelFaldon(1.4), ROJO),
    bordear(
      faldon(2.3, 5.2)
        .toReversed()
        .map(([x, y]) => [-x, y] as const),
      perfilDelFaldon(1.4),
      ROJO,
    ),
  ]),
];

const PUERTA = { ancho: 2.5, alto: 4.35, marco: 0.38 };

const puertaMayor: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: [EJE],
    ancho: PUERTA.ancho,
    base: 0,
    alto: PUERTA.alto,
    forma: 'arco',
    fondo: 0.6,
    color: 0x30343f,
    hoja: 'porton',
    marco: { ancho: PUERTA.marco, color: PIEDRA },
  },
  relieve(enElEje(-1.44, 1.44), 0.52, 2.95, 0.2, 0.2, PIEDRA),
  relieve(enElEje(-1.44, 1.44), 0.5, 0, 0.25, 0.2, PIEDRA_OSCURA),
  relieve([EJE], 0.3, PUERTA.alto - 0.02, 0.52, 0.2),
  ...conDintel([EJE], 6.35, 1.75, 0.85),
];

const DERECHA = EJE + 7.8;
const LARGO_DEL_FRENTE = FRENTE - TORRE;
/** El pedazo de muro que queda entre la portada y el convento. */
const LISO = [EJE + 5.1, LARGO_DEL_FRENTE / 2] as const;
const enElLiso = (LISO[0] + LISO[1]) / 2;
const ancho = LISO[1] - LISO[0];

/** La reja de hierro que cierra el rincón, a un paso del muro. */
const reja = adorno(
  [enElLiso],
  0,
  ((z: number): Pieza[] => [
    ...[0.35, 1.75].map((y) => caja([0, y, z], [ancho, 0.05, 0.03], HIERRO)),
    ...Array.from({ length: 12 }, (_, i): Pieza => {
      const x = ((i + 0.5) / 12 - 0.5) * ancho;
      return {
        forma: 'tubo',
        puntos: [
          [[x, 0, z], 0.018],
          [[x, 2, z], 0.018],
        ],
        lados: 3,
        color: HIERRO,
      };
    }),
  ])(1.25),
);

const frente: readonly Detalle[] = [
  ...pedestales,
  columnas,
  ...volutas,
  entablamento,
  ...dentellones,
  ...fronton,
  ...puertaMayor,
  ...conDintel([DERECHA], 2.9, 1.15, 0.85),
  ...conDintel([DERECHA], 6, 1.6, 0.85),
  relieve([enElLiso], ancho, 0, 0.8, 0.06, PIEDRA),
  // La cornisa roja que corona el muro liso.
  relieve([enElLiso], ancho, ALTO_DEL_FRENTE - 0.5, 0.22, 0.14, ROJO_OSCURO),
  relieve([enElLiso], ancho, ALTO_DEL_FRENTE - 0.28, 0.3, 0.3, ROJO),
  faroles([EJE + 6.1], 4.1, 0.75),
  reja,
];

// --- La torre de la esquina ---

const ALERO_DE_LA_TORRE = 12.4;
const CAMPANAS = [-1.15, 1.15] as const;
const BASE_DE_LAS_CAMPANAS = 9;

const arcosDeCampana = (conCampana: boolean): readonly Detalle[] => [
  {
    tipo: 'vano',
    en: CAMPANAS,
    ancho: 1.05,
    base: BASE_DE_LAS_CAMPANAS,
    alto: 2.15,
    forma: 'arco',
    abierto: true,
    ...(conCampana && {
      dentro: [
        {
          tipo: 'torneado',
          en: [0],
          base: 10,
          separacion: 0,
          perfil: [
            [0.3, 0],
            [0.17, 0.28],
            [0, 0.55],
          ],
          color: BRONCE,
        },
      ],
    }),
  },
  // La rosca de ladrillo de cada arco.
  placa(CAMPANAS, BASE_DE_LAS_CAMPANAS + 1.625, rosca(0.83, 0.525, 6), 0.03, LADRILLO),
  { tipo: 'relieve', base: 11.75, alto: 0.16, vuelo: 0.08 },
  { tipo: 'relieve', base: 11.91, alto: 0.24, vuelo: 0.16 },
];

/** Donde la cornisa parte la torre. De ahí para arriba se ve por los cuatro lados. */
const MEDIA_TORRE = 6.09;
const PILASTRAS = [-2.55, 2.55] as const;

const abajoEnLaTorre: readonly Detalle[] = [
  ...sillares,
  relieve(PILASTRAS, 1.1, 0.8, 5.15, 0.07),
  { tipo: 'relieve', base: 5.95, alto: 0.14, vuelo: 0.09 },
];
const arribaEnLaTorre: readonly Detalle[] = [
  ...arcosDeCampana(true),
  relieve(PILASTRAS, 1.1, MEDIA_TORRE + 0.2, 5.46, 0.07),
  { tipo: 'relieve', base: MEDIA_TORRE, alto: 0.2, vuelo: 0.2 },
];

// --- El costado de la carrera 6 ---

/** Metros desde el frente hasta la puerta lateral. */
const PUERTA_LATERAL = 10.6;
const CENTRO_DEL_COSTADO = (TORRE + SEGUNDA_TORRE) / 2;
/** El muro mira al oriente: el frente de la iglesia queda a la derecha. */
const alFondo = (...hondos: readonly number[]) => hondos.map((hondo) => CENTRO_DEL_COSTADO - hondo);
const [LATERAL = 0] = alFondo(PUERTA_LATERAL);

const costado: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: [LATERAL],
    ancho: 2.3,
    base: 0.1,
    alto: 3.9,
    forma: 'arco',
    fondo: 0.6,
    color: HUECO,
    hoja: 'porton',
    marco: { ancho: 0.34, color: LADRILLO },
  },
  relieve([LATERAL - 1.35, LATERAL + 1.35], 0.6, 2.72, 0.18, 0.16, LADRILLO),
  relieve([LATERAL - 1.35, LATERAL + 1.35], 0.58, 0, 0.28, 0.16, PIEDRA),
  relieve([LATERAL], 0.28, 3.98, 0.44, 0.16),
  relieve([LATERAL - 2.05, LATERAL + 2.05, ...alFondo(15.1, 17.7)], 1, 0, 4.75, 0.08, LADRILLO),
  // Los sillares del zócalo, que la puerta y sus pilastras cortan.
  relieve([(CENTRO_DEL_COSTADO - TORRE + LATERAL + 2.55) / 2], 1.85, 0, 0.76, 0.05, PIEDRA),
  relieve([(LATERAL - 2.55 + CENTRO_DEL_COSTADO - 14.6) / 2], 1.45, 0, 0.76, 0.05, PIEDRA),
  relieve(alFondo(16.4), 1.6, 0, 0.76, 0.05, PIEDRA),
  relieve(alFondo(19.55), 2.7, 0, 0.76, 0.05, PIEDRA),
  faroles([LATERAL + 3.15], 2.5, 0.75),
  canal(SEGUNDA_TORRE - TORRE, ALERO_BAJO),
  bajantes(alFondo(7.3, 13.2), ALERO_BAJO, 4),
];

// --- La torre del fondo ---

const ANCHO_DEL_FONDO = 8;
const arcosDelFondo = (en: readonly number[]): Detalle => ({
  tipo: 'vano',
  en,
  ancho: 0.9,
  base: 8.5,
  alto: 1.6,
  forma: 'arco',
  soloCara: true,
});
const rayaDelFondo: Detalle = { tipo: 'relieve', base: 7.9, alto: 0.12, vuelo: 0.05 };

const MEDIO_FONDO = 5.6;

const cuerpos: readonly Cuerpo[] = [
  {
    contorno: rectangulo([0, TORRE], [0, TORRE]),
    altura: MEDIA_TORRE,
    techo: 'plano',
    colores: COLORES,
    frentes: [
      {
        mira: 'norte',
        pisos: [],
        detalles: [...abajoEnLaTorre, faroles([0.7], 3.7, 0.75)],
      },
      {
        mira: 'oriente',
        pisos: [],
        detalles: [...abajoEnLaTorre, ventanas([0], 2.9, 1.5, 0.6), faroles([2.5], 3.9, 0.75)],
      },
    ],
  },
  {
    contorno: rectangulo([0, TORRE], [0, TORRE]),
    desde: MEDIA_TORRE,
    altura: ALERO_DE_LA_TORRE,
    techo: 'teja',
    colores: COLORES,
    frentes: [
      {
        mira: 'norte',
        pisos: [],
        detalles: [...arribaEnLaTorre, ...conDintel([0.3], 6.55, 1.2, 0.65)],
      },
      {
        mira: 'oriente',
        pisos: [],
        detalles: [...arribaEnLaTorre, ventanas([0], 6.6, 1.1, 0.5)],
      },
      { mira: 'sur', pisos: [], detalles: arcosDeCampana(false) },
      { mira: 'occidente', pisos: [], detalles: arcosDeCampana(false) },
    ],
  },
  {
    contorno: rectangulo([TORRE, FRENTE], [0, 1.2]),
    altura: ALTO_DEL_FRENTE,
    techo: 'plano',
    colores: COLORES,
    frentes: [{ mira: 'norte', pisos: [], detalles: frente }],
  },
  {
    contorno: rectangulo([0, TORRE], [TORRE, SEGUNDA_TORRE]),
    altura: ALERO_BAJO,
    techo: 'teja',
    colores: COLORES,
    frentes: [{ mira: 'oriente', pisos: [], detalles: costado }],
  },
  {
    contorno: planta(NAVE, [1.2, SEGUNDA_TORRE]),
    altura: ALERO_DE_LA_NAVE,
    techo: 'teja',
    colores: COLORES,
    // Sus ventanas de arco quedan detrás del techo de la nave baja: desde la calle no se ven.
    frentes: [],
  },
  {
    contorno: rectangulo([0, ANCHO_DEL_FONDO], [SEGUNDA_TORRE, FIN]),
    altura: MEDIO_FONDO,
    techo: 'plano',
    colores: COLORES,
    frentes: [
      {
        mira: 'oriente',
        pisos: [],
        detalles: [ventanas([-2.9, 0, 2.5], 1.9, 1.6, 0.9)],
      },
    ],
  },
  {
    contorno: rectangulo([0, ANCHO_DEL_FONDO], [SEGUNDA_TORRE, FIN]),
    desde: MEDIO_FONDO,
    altura: 11.2,
    techo: 'teja',
    colores: COLORES,
    frentes: [
      {
        mira: 'oriente',
        pisos: [],
        detalles: [
          arcosDelFondo([-1.6, 1.2]),
          rayaDelFondo,
          ventanas([-2.9, 0, 2.5], 5.8, 1.4, 0.8),
        ],
      },
      {
        mira: 'norte',
        pisos: [],
        detalles: [arcosDelFondo([-1.6, 1.2]), rayaDelFondo, ventanas([-0.2], 6, 1.4, 1.1)],
      },
    ],
  },
];

export const sanAgustin: Receta = {
  // Lo que queda entre las torres y el patio del colegio no se ve desde la calle: su altura es estimada.
  altura: 5.6,
  fachada: {
    techo: 'teja',
    colores: COLORES,
    frentes: [],
    ciegos: ['norte', 'sur', 'oriente', 'occidente'],
    cuerpos,
  },
};
