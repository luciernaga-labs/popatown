import type { Cuerpo, Detalle, Medida, Pieza } from '@popatown/core';
import {
  adorno,
  ambos,
  arco,
  bordear,
  caja,
  cuadro,
  type Linea,
  moldura,
  placa,
  redondo,
  silueta,
  torno,
} from './molduras.ts';
import { relieve } from './piezas.ts';
import {
  ALTO_BAJO,
  ALTO_DE_LA_NAVE,
  ALTO_DEL_ZOCALO,
  AMARILLA,
  CAPILLA,
  CREMA,
  CREMA_CLARA,
  CREMA_PALIDA,
  EJE,
  FIN,
  FIN_DE_LA_CAPILLA,
  FONDO_DEL_REMATE,
  GRUESO,
  HOJA,
  HUECO,
  lote,
  MEDIA_NAVE,
  MEDIO_FRENTE,
  NEGRUZCA,
  PIEDRA,
  PIEDRA_CLARA,
  PIEDRA_GRIS,
  PIEDRA_OSCURA,
  rectangulo,
  TEJA,
  VIDRIO,
} from './san-francisco-planta.ts';

// El costado de la calle 4, la nave alta y el ábside. Dónde queda cada ventana y cada contrafuerte es estimado: en
// las fotos el muro se ve muy de lado.

const BAJANTE = 0x7a4a36;

const CENTRO = (GRUESO + CAPILLA) / 2;
/** De metros desde el frente a metros sobre el muro de la calle 4, donde el frente queda a la derecha. */
const alFondo = (hondo: number) => CENTRO - hondo;
const PORTADA = 11.5;
const VANOS = [18.6, 24.6, 30.6, 36.6, 42.6];
const ENTRE_VANOS = [7, 15.6, 21.6, 27.6, 33.6, 39.6, 45.6];

const tira = (desde: number, hasta: number): readonly Medida[] => [
  [alFondo(hasta), 0, 0],
  [alFondo(desde), 0, 0],
];

const OJO = { ancho: 0.62, alto: 0.92, base: 9.05 };
/** Un lado del copete de la portada: la voluta y el pedazo de frontón que carga. */
const COPETE: Linea = ambos([
  [0, 10.62],
  [0.5, 10.55],
  [0.95, 10.25],
  [1.2, 9.85],
  [1.18, 9],
  [1.32, 8.45],
  [1.66, 8.12],
  [2.2, 8],
  [2.2, 7.6],
]);

const portada: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: [alFondo(PORTADA)],
    ancho: 2.6,
    base: 0,
    alto: 4.5,
    forma: 'arco',
    fondo: 0.4,
    color: HOJA,
    marco: { ancho: 0.36, color: PIEDRA_CLARA },
    dentro: [
      placa([0], 0, cuadro(0.04, 4.45), 0.02, HUECO),
      placa([0], 2, cuadro(2.55, 0.04), 0.02, HUECO),
      placa([-0.87, -0.44, 0.44, 0.87], 0, cuadro(0.018, 4), 0.015, HUECO),
      ...[0.5, 1.3, 2.2, 3, 3.7].map((y) =>
        placa([-1.05, -0.63, -0.21, 0.21, 0.63, 1.05], y, cuadro(0.08, 0.08), 0.04, NEGRUZCA),
      ),
    ],
  },
  // La piedra a los lados y por encima del arco.
  ...[-1, 1].map((lado) =>
    placa(
      [alFondo(PORTADA)],
      0,
      [
        [lado * 1.64, 0],
        [lado * 2.0, 0],
        [lado * 2.0, 5.95],
        [0, 5.95],
        ...arco(1.64, 3.2, 10)
          .filter(([x]) => x * lado >= -0.01)
          .toSorted(([x], [otro]) => Math.abs(x) - Math.abs(otro)),
      ],
      0.08,
      PIEDRA,
    ),
  ),
  relieve(
    [-2.3, 2.3].map((x) => alFondo(PORTADA) + x),
    0.72,
    1.62,
    4.1,
    0.3,
    PIEDRA,
  ),
  relieve(
    [-2.3, 2.3].map((x) => alFondo(PORTADA) + x),
    0.86,
    0,
    1.45,
    0.46,
    PIEDRA,
  ),
  relieve(
    [-2.3, 2.3].map((x) => alFondo(PORTADA) + x),
    1.02,
    1.45,
    0.17,
    0.56,
    PIEDRA_GRIS,
  ),
  relieve(
    [-2.3, 2.3].map((x) => alFondo(PORTADA) + x),
    0.92,
    5.7,
    0.26,
    0.42,
    PIEDRA_GRIS,
  ),
  relieve(
    [-1.55, 1.55].map((x) => alFondo(PORTADA) + x),
    0.5,
    3.12,
    0.14,
    0.18,
    PIEDRA_GRIS,
  ),
  silueta(
    [alFondo(PORTADA)],
    5.3,
    redondo(1, 1, 18).map(
      ([x, y], i) => [x * (i % 2 ? 0.68 : 0.86), y * (i % 2 ? 0.4 : 0.5)] as const,
    ),
    0.16,
    PIEDRA_CLARA,
  ),
  placa([alFondo(PORTADA)], 5.3, redondo(0.4, 0.22), 0.17, PIEDRA_GRIS),
  adorno([alFondo(PORTADA)], 0, [
    ...(
      [
        [
          [
            [0, 5.95],
            [0.14, 5.95],
            [0.2, 6.5],
            [0, 6.6],
          ],
          PIEDRA_CLARA,
        ],
        [
          [
            [0, 6.6],
            [0.2, 6.6],
            [0.55, 7.05],
            [0, 7.1],
          ],
          PIEDRA_GRIS,
        ],
        [
          [
            [0, 7.1],
            [0.62, 7.1],
            [0.7, 7.42],
            [0, 7.55],
          ],
          PIEDRA_OSCURA,
        ],
      ] as const
    ).map(([perfil, color]) =>
      moldura(
        [
          [-2.66, 0, -0.1],
          [-2.66, 0, 0.3],
          [2.66, 0, 0.3],
          [2.66, 0, -0.1],
        ],
        perfil,
        color,
      ),
    ),
    // El frontón curvo del copete, que se parte a los lados del ojo.
    bordear(
      [
        [-1.75, 9.85],
        [-1.2, 9.95],
        ...arco(1.2, 9.95, 8, 0.72).slice(1, -1),
        [1.2, 9.95],
        [1.75, 9.85],
      ],
      [
        [0, 0],
        [0.1, 0.5],
        [0.36, 0.6],
        [0.4, -0.3],
      ],
      CREMA_CLARA,
    ),
  ]),
  silueta([alFondo(PORTADA)], 0, COPETE, 0.22, CREMA, 0.5),
  silueta(
    [alFondo(PORTADA)],
    OJO.base,
    redondo(OJO.ancho * 0.8, OJO.alto * 0.78, 14),
    0.32,
    CREMA_CLARA,
  ),
  placa(
    [alFondo(PORTADA)],
    OJO.base,
    redondo(OJO.ancho * 0.56, OJO.alto * 0.56, 14),
    0.33,
    0xb9b39c,
  ),
];

/** Los contrafuertes pasan sobre el techo de la nave baja y se recuestan en la alta. */
const contrafuerte = (hondo: number): Pieza => ({
  forma: 'casco',
  cortes: [-0.28, 0.28].map((lado) =>
    (
      [
        [-0.5, ALTO_BAJO - 0.05],
        [-0.5, 8.75],
        [-1.3, 9.6],
        [-2.9, 10.5],
        [MEDIA_NAVE - EJE, 11.3],
        [MEDIA_NAVE - EJE, ALTO_BAJO - 0.05],
      ] as const
    ).map(([z, y]): Medida => [alFondo(hondo) + lado, y, z]),
  ),
  color: CREMA,
});

const LARGO_DE_LA_CAPILLA = FIN_DE_LA_CAPILLA - CAPILLA;
/** La torrecita sobre la capilla de la punta. */
const cupulin: readonly Pieza[] = (
  [
    [
      [
        [2.15, 8.1],
        [2.15, 8.3],
        [1.75, 8.65],
        [1.35, 9.2],
        [1.2, 9.6],
      ],
      CREMA,
    ],
    [
      [
        [1.12, 9.5],
        [1.12, 11.1],
        [1.4, 11.2],
        [1.4, 11.36],
        [1.15, 11.42],
      ],
      CREMA_CLARA,
    ],
    [
      [
        [1.2, 11.4],
        [0.7, 11.85],
        [0.14, 12.05],
        [0.2, 12.25],
        [0, 12.5],
      ],
      PIEDRA_OSCURA,
    ],
  ] as const
).map(([perfil, color]) => torno([0, 0, -2.5], perfil, color, 12));
/** Sus cuatro ventanas en arco, giradas alrededor del eje. */
const ventanasDelCupulin: readonly Pieza[] = [0, 1, 2, 3].map((cual) => {
  const giro = (cual * Math.PI) / 2 + Math.PI / 4;
  const linea = [[-0.24, 9.85], ...arco(0.24, 10.5, 4), [0.24, 9.85]] as const;
  return {
    forma: 'casco',
    cortes: [1, 1.15].map((lejos) =>
      linea.map(
        ([x, y]): Medida => [
          x * Math.cos(giro) + lejos * Math.sin(giro),
          y,
          lejos * Math.cos(giro) - x * Math.sin(giro) - 2.5,
        ],
      ),
    ),
    color: VIDRIO,
  };
});

/** La misma altura de la cornisa del frente. */
const CORNISA: readonly (readonly [Linea, number])[] = [
  [
    [
      [0, 7.1],
      [0.1, 7.1],
      [0.26, 7.5],
      [0, 7.56],
    ],
    CREMA_CLARA,
  ],
  [
    [
      [0, 7.56],
      [0.4, 7.62],
      [0.44, 7.86],
      [0, 7.9],
    ],
    CREMA,
  ],
];

/** Los bloques los pinta `suelo/san-francisco.ts` por delante. */
const ZOCALO: Linea = [
  [0, 0],
  [0.1, 0],
  [0.1, ALTO_DEL_ZOCALO - 0.08],
  [0, ALTO_DEL_ZOCALO],
];

const costado: readonly Detalle[] = [
  adorno([0], 0, [
    ...[tira(GRUESO, PORTADA - 2.7), tira(PORTADA + 2.7, CAPILLA)].flatMap((camino) => [
      moldura(camino, ZOCALO, PIEDRA_GRIS),
      ...CORNISA.map(([perfil, color]) => moldura(camino, perfil, color)),
    ]),
    // El borde de las tejas y el techo de la nave baja.
    moldura(
      tira(GRUESO + 0.1, CAPILLA),
      [
        [-0.2, 7.92],
        [0.56, 7.88],
        [0.56, 7.98],
        [-0.2, 8.28],
      ],
      TEJA,
    ),
    {
      forma: 'lamina',
      filas: [
        [0.5, 7.98],
        [MEDIA_NAVE - EJE, 9.9],
      ].map(([z = 0, y = 0]) => [alFondo(CAPILLA), alFondo(GRUESO)].map((x): Medida => [x, y, z])),
      color: TEJA,
    },
    ...[15.6, 21.6, 27.6, 33.6, 39.6, 45.6].map(contrafuerte),
  ]),
  // Un bajante al lado de la esquina, con su codo.
  relieve([alFondo(6.2)], 0.13, 0.35, 7, 0.16, BAJANTE),
  relieve([alFondo(6.2)], 0.15, 0, 0.35, 0.24, BAJANTE),
  relieve(ENTRE_VANOS.map(alFondo), 0.8, ALTO_DEL_ZOCALO, 7.1 - ALTO_DEL_ZOCALO, 0.08, AMARILLA),
  ...portada,
  // Los tres ojos junto a la portada y las ventanas angostas que siguen.
  {
    tipo: 'vano',
    en: VANOS.slice(1).map(alFondo),
    ancho: 0.95,
    base: 3.9,
    alto: 2.3,
    forma: 'arco',
    fondo: 0.35,
    color: 0xd8d2b8,
  },
  placa(
    VANOS.slice(1).map(alFondo),
    4.7,
    [[-0.2, 0], ...arco(0.2, 0.75, 4), [0.2, 0]],
    -0.33,
    VIDRIO,
  ),
  silueta([4.4, VANOS[0] ?? 0].map(alFondo), 5.9, redondo(0.46, 0.6), 0.06, CREMA_CLARA),
  placa([4.4, VANOS[0] ?? 0].map(alFondo), 5.9, redondo(0.32, 0.45), 0.07, VIDRIO),
];

const ANCHO_DE_LA_CAPILLA = EJE - MEDIA_NAVE;
/** La capilla dobla hacia el convento: sus cornisas van en una sola pieza. */
const alrededorDeLaCapilla: readonly Medida[] = [
  [-LARGO_DE_LA_CAPILLA / 2, 0, -ANCHO_DE_LA_CAPILLA],
  [-LARGO_DE_LA_CAPILLA / 2, 0, 0],
  [LARGO_DE_LA_CAPILLA / 2, 0, 0],
];
const capilla: readonly Detalle[] = [
  adorno([0], 0, [
    ...CORNISA.map(([perfil, color]) => moldura(alrededorDeLaCapilla, perfil, color)),
    moldura(alrededorDeLaCapilla, ZOCALO, PIEDRA_GRIS),
    ...cupulin,
    ...ventanasDelCupulin,
  ]),
  {
    tipo: 'vano',
    en: [0],
    ancho: 0.8,
    base: 3.9,
    alto: 2.3,
    forma: 'arco',
    fondo: 0.3,
    color: VIDRIO,
  },
  relieve([-LARGO_DE_LA_CAPILLA / 2 + 0.5], 0.13, 0.3, 7, 0.16, BAJANTE),
  relieve(
    [LARGO_DE_LA_CAPILLA / 2 - 0.4],
    0.8,
    ALTO_DEL_ZOCALO,
    7.1 - ALTO_DEL_ZOCALO,
    0.08,
    AMARILLA,
  ),
];

/** El paso de dos arcos que une la capilla al ábside, visto desde el convento. */
const alConvento: readonly Detalle[] = [
  adorno([0], 0, [
    caja([-1.3, 9.75, -0.5], [2.3, 3.4, 1.4], CREMA),
    caja([-1.3, 11.5, -0.45], [2.5, 0.2, 1.7], CREMA_CLARA),
  ]),
  placa([-1.8, -0.8], 8.5, [[-0.34, 0], ...arco(0.34, 1.95, 6), [0.34, 0]], 0.22, HUECO),
  {
    tipo: 'vano',
    en: [-1.2],
    ancho: 1.9,
    base: 0.8,
    alto: 5.2,
    forma: 'arco',
    fondo: 0.5,
    color: 0xddd6bc,
  },
];

// --- La nave alta ---

const FIN_DE_LA_NAVE = FIN - MEDIA_NAVE * 2 + 0.6;
const CENTRO_DE_LA_NAVE = (FONDO_DEL_REMATE + FIN_DE_LA_NAVE) / 2;
const enLaNave = (hondo: number) => CENTRO_DE_LA_NAVE - hondo;
const LUNETOS = [6.5, 12.6, 18.6, 24.6, 30.6, 36.6, 42.6, 48];
const nave = (lado: 1 | -1): readonly Detalle[] => [
  placa(
    LUNETOS.map((hondo) => enLaNave(hondo) * lado),
    10.75,
    [[-0.62, 0], ...arco(0.62, 0.85, 6), [0.62, 0]],
    0.03,
    CREMA_CLARA,
  ),
  placa(
    LUNETOS.map((hondo) => enLaNave(hondo) * lado),
    10.85,
    [[-0.46, 0], ...arco(0.46, 0.8, 6), [0.46, 0]],
    0.04,
    VIDRIO,
  ),
  relieve([0], FIN_DE_LA_NAVE - FONDO_DEL_REMATE, 12.35, 0.3, 0.16, CREMA_CLARA),
];

// --- El ábside, de ocho lados ---

const MEDIO_LADO = MEDIA_NAVE * Math.tan(Math.PI / 8);
const CENTRO_DEL_ABSIDE = FIN - MEDIA_NAVE;
const ALTO_DEL_ABSIDE = 13.6;
const octavos = [0, 1, 2, 3, 4, 5, 6, 7];

/** Lleva un punto de la cara del occidente a cualquiera de las ocho: corrido, altura y distancia al eje. */
const enElOctavo =
  (cual: number) =>
  (x: number, y: number, lejos: number): Medida => {
    const giro = (cual * Math.PI) / 4;
    const [seno, coseno] = [Math.sin(giro), Math.cos(giro)];
    return [x * coseno + lejos * seno, y, lejos * coseno - x * seno - MEDIA_NAVE];
  };
const calada = (cual: number, linea: Linea, sale: number, color: number): Pieza => {
  const p = enElOctavo(cual);
  return {
    forma: 'casco',
    cortes: [MEDIA_NAVE - 0.05, MEDIA_NAVE + sale].map((lejos) =>
      linea.map(([x, y]) => p(x, y, lejos)),
    ),
    color,
  };
};
const enArco = (medio: number, base: number, hasta: number): Linea => [
  [-medio, base],
  ...arco(medio, hasta, 6),
  [medio, base],
];
/** Las caras que se ven: de la del convento hacia la calle 4 y hacia el patio. */
const VISTAS = [
  [6, false],
  [7, true],
  [0, false],
  [1, true],
  [2, false],
] as const;

const abside: readonly Detalle[] = [
  adorno([0], 0, [
    ...(
      [
        [
          [
            [-0.1, 0],
            [0.12, 0],
            [0.12, 0.75],
            [-0.1, 0.82],
          ],
          PIEDRA_GRIS,
        ],
        [
          [
            [-0.1, 12.55],
            [0.1, 12.55],
            [0.34, 13.1],
            [-0.1, 13.2],
          ],
          CREMA_CLARA,
        ],
        [
          [
            [-0.1, 13.2],
            [0.46, 13.2],
            [0.46, 13.42],
            [-0.1, 13.7],
          ],
          CREMA,
        ],
      ] as const
    ).map(([perfil, color]) =>
      moldura(
        octavos.map((cual) => enElOctavo(cual)(-MEDIO_LADO, 0, MEDIA_NAVE)),
        perfil,
        color,
        true,
      ),
    ),
    ...VISTAS.flatMap(([cual, conVentana]) => [
      calada(cual, enArco(0.62, 10, 11.35), 0.02, conVentana ? VIDRIO : 0xddd6bc),
      calada(
        cual,
        redondo(0.46).map(([x, y]) => [x, 8.9 + y] as const),
        0.02,
        0xddd6bc,
      ),
    ]),
    // Un anillo bajo, la media naranja y la linterna con su bola.
    ...(
      [
        [
          [
            [4.2, 13.5],
            [4.2, 13.85],
            [3.6, 13.95],
            ...[0, 0.18, 0.36, 0.54, 0.72].map((parte) => {
              const giro = parte * (Math.PI / 2);
              return [3.55 * Math.cos(giro), 14 + 3.2 * Math.sin(giro)] as const;
            }),
          ],
          CREMA,
          20,
        ],
        [
          [
            [1.5, 16.7],
            [1.5, 17],
            [1.22, 17.05],
            [1.22, 18.9],
            [1.6, 19.05],
            [1.6, 19.25],
            [1.3, 19.4],
            [0.16, 19.75],
            [0.26, 19.95],
            [0, 20.25],
          ],
          CREMA_CLARA,
          14,
        ],
      ] as const
    ).map(([perfil, color, cuantos]) => torno([0, 0, -MEDIA_NAVE], perfil, color, cuantos)),
    ...octavos
      .filter((cual) => cual % 2)
      .map((cual): Pieza => {
        const p = enElOctavo(cual);
        return {
          forma: 'casco',
          cortes: [1, 1.25].map((lejos) =>
            enArco(0.25, 17.4, 18.2).map(([x, y]) => p(x, y, lejos)),
          ),
          color: VIDRIO,
        };
      }),
  ]),
];

const octogono = lote(
  octavos.map((cual) => {
    const giro = ((cual + 0.5) * Math.PI) / 4;
    const radio = MEDIA_NAVE / Math.cos(Math.PI / 8);
    return [EJE + radio * Math.sin(giro), CENTRO_DEL_ABSIDE + radio * Math.cos(giro)] as const;
  }),
);

const colores = { muro: CREMA, piedra: PIEDRA, techo: TEJA } as const;

export const cuerposDelCostado: readonly Cuerpo[] = [
  {
    contorno: rectangulo([0, MEDIO_FRENTE * 2], [GRUESO, CAPILLA]),
    altura: ALTO_BAJO,
    techo: 'plano',
    colores: { ...colores, muro: CREMA_PALIDA },
    frentes: [{ mira: 'sur', pisos: [], detalles: costado }],
  },
  {
    contorno: rectangulo([0, ANCHO_DE_LA_CAPILLA], [CAPILLA, FIN_DE_LA_CAPILLA]),
    altura: ALTO_BAJO,
    techo: 'plano',
    colores: { ...colores, muro: AMARILLA, techo: CREMA },
    frentes: [
      { mira: 'sur', pisos: [], detalles: capilla },
      { mira: 'occidente', pisos: [], detalles: alConvento },
    ],
  },
  {
    contorno: octogono,
    altura: ALTO_DEL_ABSIDE,
    techo: 'plano',
    colores: { ...colores, muro: AMARILLA, techo: CREMA },
    frentes: [{ mira: 'occidente', muro: 1, pisos: [], detalles: abside }],
  },
  {
    contorno: rectangulo([EJE - MEDIA_NAVE, EJE + MEDIA_NAVE], [FONDO_DEL_REMATE, FIN_DE_LA_NAVE]),
    desde: ALTO_BAJO - 0.1,
    altura: ALTO_DE_LA_NAVE,
    techo: 'teja',
    colores,
    frentes: [
      { mira: 'sur', pisos: [], detalles: nave(1) },
      { mira: 'norte', pisos: [], detalles: nave(-1) },
    ],
  },
];
