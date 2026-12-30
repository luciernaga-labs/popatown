import type { Coordenada, Detalle, Medida, Pieza } from '@popatown/core';
import { bajantes } from './adornos.ts';
import { alNorte } from './casona.ts';
import { HIERRO } from './colores.ts';
import { asomar, portadaDeArco, relieve, sobreLaCalle } from './piezas.ts';
import type { Receta } from './receta.ts';

// Iglesia de San José. El frente se miró en fotos de Juan Camilo Maya (2009), Aliman5040 (27-01-2014), Bernard
// Gagnon (20-01-2020), Leon petrosyan (2019) y Xemenendura (16-07-2025); la puerta de la carrera 8, en una de
// DavidSMSilva (27-12-2023), y el costado, en las de kaxtillo (24-06-2016). Las alturas se calcularon con las
// personas de las fotos: ±1 m. Lo demás va en proporción a ellas.

/** Metros desde la calle 5 hacia el norte, y metros hacia el oriente desde el eje de la carrera 8. */
const punto = sobreLaCalle([-76.6077864, 2.4419011], [-76.6074569, 2.4427639]);
const MURO = 3.62;
const lote = (puntos: readonly (readonly [number, number])[]): Coordenada[] =>
  puntos.map(([s, t]) => punto(s, t));

const BLANCO = 0xf5f3ee;
/** La cornisa de arriba, la de las torres y la del costado: más naranja que lo demás. */
const CORNISA = 0xe0b07c;
const PILASTRA = 0xeed19c;
const MOLDURA = 0xe3bf88;
const PIEDRA = 0x978c7c;
const PIEDRA_CLARA = 0xa39782;
const PIEDRA_GRIS = 0x807a73;
const LADRILLO = 0x957463;
const CEMENTO = 0x55504b;
const HUECO = 0x26211f;
const VIDRIO = 0x4a5157;
const HOJA = 0x563c31;
const TEJA = 0x6f5143;
const TEJA_OSCURA = 0x3d312c;
const YESO = 0xf1efea;

const FRENTE = 9.6;
/** Hasta dónde llega hacia el norte el cuerpo alto que lleva las dos torres. */
const FIN_DEL_FRENTE = 15.8;
const FIN = 51.4;
const FONDO = -24.4;
/** La esquina de las dos calles es ochavada. Lo que le quita a cada muro es estimado. */
const OCHAVA = 0.75;
/** Medio largo del muro de la calle 5, sin el ochave. */
const MEDIO = (-MURO - FONDO - OCHAVA) / 2;
const HONDO = FIN_DEL_FRENTE - FRENTE;
const ALTO_DEL_FRENTE = 13.5;
const ALTO_DEL_COSTADO = 8.5;

type Linea = readonly (readonly [x: number, y: number])[];
const LADOS = [-1, 1] as const;
const pasos = (cuantos: number) => Array.from({ length: cuantos + 1 }, (_, i) => i / cuantos);

const arco = (radio: number, centro: number, partes = 12): Linea =>
  pasos(partes).map((parte) => {
    const giro = Math.PI * (1 - parte);
    return [radio * Math.cos(giro), centro + radio * Math.sin(giro)] as const;
  });
/** Una línea y su reflejo, para lo que es igual a lado y lado. Va del centro hacia la derecha. */
const ambos = (linea: Linea): Linea => [
  ...linea.toReversed().map(([x, y]) => [-x, y] as const),
  ...linea.filter(([x]) => x > 0),
];

/**
 * Moldura que sigue un camino y dobla las esquinas a inglete. El camino va de occidente a oriente por delante,
 * y el perfil lleva cuánto sale y a qué altura; no puede tener entradas.
 */
const moldura = (
  camino: readonly Medida[],
  perfil: Linea,
  color: number,
  cerrado = false,
): Pieza => {
  const total = camino.length;
  const haciaAfuera = (i: number) => {
    const [a, b] = [camino[(i + total) % total], camino[(i + 1) % total]];
    if (!a || !b || (!cerrado && (i < 0 || i + 1 >= total))) return undefined;
    const largo = Math.hypot(b[0] - a[0], b[2] - a[2]);
    return { x: (a[2] - b[2]) / largo, z: (b[0] - a[0]) / largo };
  };
  const cortes = camino.map(([x, y, z], i) => {
    const antes = haciaAfuera(i - 1) ?? haciaAfuera(i) ?? { x: 0, z: 1 };
    const luego = haciaAfuera(i) ?? antes;
    const abre = 1 + antes.x * luego.x + antes.z * luego.z;
    return perfil.map(
      ([sale, alto]): Medida => [
        x + ((antes.x + luego.x) / abre) * sale,
        y + alto,
        z + ((antes.z + luego.z) / abre) * sale,
      ],
    );
  });
  const [primero = []] = cortes;
  return { forma: 'casco', cortes: cerrado ? [...cortes, primero] : cortes, color };
};
const cara = (a: Medida, b: Medida, c: Medida, d: Medida, color: number): Pieza => ({
  forma: 'lamina',
  filas: [
    [a, b],
    [d, c],
  ],
  color,
});
const caja = (centro: Medida, medidas: Medida, color: number, tapa?: readonly [number, number]) =>
  ({ forma: 'caja', centro, medidas, color, ...(tapa && { tapa }) }) satisfies Pieza;
const adorno = (en: readonly number[], base: number, piezas: readonly Pieza[]): Detalle => ({
  tipo: 'adorno',
  en,
  base,
  piezas,
});

/** Una cara lisa pegada al muro, sin cantos. */
const placa = (
  en: readonly number[],
  base: number,
  puntos: Linea,
  vuelo: number,
  color?: number,
): Detalle => ({
  tipo: 'silueta',
  en,
  base,
  puntos,
  vuelo,
  soloCara: true,
  ...(color !== undefined && { color }),
});
const cuadro = (ancho: number, alto: number): Linea => [
  [-ancho / 2, 0],
  [-ancho / 2, alto],
  [ancho / 2, alto],
  [ancho / 2, 0],
];
const redondo = (radioX: number, radioY: number, centro: number, lados = 14): Linea =>
  Array.from({ length: lados }, (_, i) => {
    const giro = (-i * 2 * Math.PI) / lados;
    return [radioX * Math.cos(giro), centro + radioY * Math.sin(giro)] as const;
  });
const silueta = (
  base: number,
  puntos: Linea,
  vuelo: number,
  color: number,
  en: readonly number[] = [0],
): Detalle => ({ tipo: 'silueta', en, base, puntos, vuelo, fondo: 0, color });

/** Los dientes bajo una cornisa. En las fotos hay uno cada 30 cm; aquí, uno cada 45. */
const dientes = (
  desde: number,
  hasta: number,
  vuelo: number,
  color: number,
  altura: (x: number) => number,
): readonly Detalle[] => {
  const cuantos = Math.round((hasta - desde) / 0.45);
  return Array.from({ length: cuantos }, (_, i) => {
    const x = desde + ((i + 0.5) * (hasta - desde)) / cuantos;
    return placa([x], altura(x) - 0.17, cuadro(0.22, 0.19), vuelo, color);
  });
};

const pilastras = (en: readonly number[], ancho: number): readonly Detalle[] => [
  relieve(en, ancho, 0, 10.7, 0.18, PILASTRA),
  // El capitel se pasa de la punta del muro y tapa la arista del ochave.
  silueta(10.62, cuadro(ancho + 0.16, 0.2), 0.26, PIEDRA_GRIS, en),
  silueta(10.82, cuadro(ancho + 0.36, 0.24), 0.36, PIEDRA_GRIS, en),
];
const aspillera = (en: readonly number[], base: number): readonly Detalle[] => [
  {
    tipo: 'vano',
    en,
    ancho: 0.3,
    base,
    alto: 1.8,
    forma: 'arco',
    fondo: 0.15,
    color: HUECO,
    marco: { ancho: 0.17, color: MOLDURA },
  },
  relieve(en, 0.78, base - 0.16, 0.14, 0.16, MOLDURA),
];

// --- Lo que rodea el cuerpo alto: zócalo y cornisas ---

const PICO = 1.7;
/** Hasta dónde sube la cornisa en el centro, a lado y lado. */
const MEDIO_CENTRO = 5;
const enPico = (x: number) => PICO * Math.max(0, 1 - Math.abs(x) / MEDIO_CENTRO);
const enCurva = (x: number) =>
  Math.abs(x) < MEDIO_CENTRO ? 0.5 * (1 + Math.cos((Math.PI * x) / MEDIO_CENTRO)) : 0;
const ESQUINA: readonly Medida[] = [
  [MEDIO, 0, 0],
  [MEDIO + OCHAVA, 0, -OCHAVA],
  [MEDIO + OCHAVA, 0, -HONDO],
];
const alrededor = (centro: readonly Medida[]): readonly Medida[] => [
  [-MEDIO, 0, -HONDO],
  [-MEDIO, 0, 0],
  ...centro,
  ...ESQUINA,
];
const CAMINO_EN_PICO = alrededor(
  [-MEDIO_CENTRO, 0, MEDIO_CENTRO].map((x): Medida => [x, enPico(x), 0]),
);
const CAMINO_EN_CURVA = alrededor(
  pasos(8).map((parte): Medida => {
    const x = (parte * 2 - 1) * MEDIO_CENTRO;
    return [x, enCurva(x), 0];
  }),
);
const zocalo = (camino: readonly Medida[]): readonly Pieza[] => [
  moldura(
    camino,
    [
      [0, -0.4],
      [0.24, -0.4],
      [0.24, 0.84],
      [0, 0.84],
    ],
    PIEDRA,
  ),
  moldura(
    camino,
    [
      [0, 0.84],
      [0.24, 0.84],
      [0.34, 0.92],
      [0.32, 1.1],
      [0, 1.24],
    ],
    PIEDRA_CLARA,
  ),
];
const BASE_DE_ARRIBA = 12.45;
const BASE_DE_ABAJO = 11.06;

const cornisas: Detalle = adorno([0], 0, [
  ...(
    [
      [
        [
          [0, 0],
          [0.22, 0.06],
          [0.26, 0.2],
          [0, 0.2],
        ],
        MOLDURA,
      ],
      [
        [
          [0, 0.2],
          [0.34, 0.25],
          [0.4, 0.44],
          [0, 0.5],
        ],
        MOLDURA,
      ],
    ] as const
  ).map(([perfil, color]) =>
    moldura(
      CAMINO_EN_CURVA.map(([x, y, z]): Medida => [x, y + BASE_DE_ABAJO, z]),
      perfil,
      color,
    ),
  ),
  ...(
    [
      [
        [
          [0, 0],
          [0.2, 0.08],
          [0.28, 0.34],
          [0, 0.34],
        ],
        CORNISA,
      ],
      [
        [
          [0, 0.34],
          [0.48, 0.44],
          [0.52, 0.62],
          [0, 0.62],
        ],
        CORNISA,
      ],
      [
        [
          [0, 0.62],
          [0.64, 0.68],
          [0.72, 0.94],
          [0, 1],
        ],
        CORNISA,
      ],
      // El borde de las tejas que la cubren.
      [
        [
          [0.3, 0.98],
          [0.8, 0.92],
          [0.8, 1.02],
          [0.1, 1.2],
        ],
        TEJA_OSCURA,
      ],
    ] as const
  ).map(([perfil, color]) =>
    moldura(
      CAMINO_EN_PICO.map(([x, y, z]): Medida => [x, y + BASE_DE_ARRIBA, z]),
      perfil,
      color,
    ),
  ),
  // El techo entre las torres. No sale en las fotos: es estimado.
  {
    forma: 'lamina',
    filas: [
      [-MEDIO, MEDIO, 0],
      [-MEDIO, MEDIO + OCHAVA, -OCHAVA],
      [-MEDIO, MEDIO + OCHAVA, -HONDO],
    ].map(([a = 0, b = 0, z = 0]): Medida[] => [
      [a, ALTO_DEL_FRENTE + 0.03, z],
      [b, ALTO_DEL_FRENTE + 0.03, z],
    ]),
    color: TEJA,
  },
  // La pirámide del pico.
  caja([0, 14.55 + PICO, -0.15], [0.8, 1.5, 0.8], MOLDURA, [0.04, 0.04]),
  // El zócalo se corta en la portada.
  ...zocalo([
    [-MEDIO, 0, 0],
    [-4.27, 0, 0],
  ]),
  ...zocalo([[4.27, 0, 0], ...ESQUINA]),
]);

/** La cresta de tejas paradas sobre la cornisa, con su filo en ondas. */
const cresta = (desde: number, hasta: number, altura: (x: number) => number): Detalle => {
  const tejas = Math.round((hasta - desde) / 0.62);
  const filo = pasos(tejas * 3).map((parte, i) => {
    const x = desde + parte * (hasta - desde);
    return [x, altura(x) + (i % 3 ? 0.48 : 0.3)] as const;
  });
  const pie = [
    hasta,
    ...(desde < 0 && altura(0) > 0 ? [MEDIO_CENTRO, 0, -MEDIO_CENTRO] : []),
    desde,
  ];
  return placa([0], 13.55, [...filo, ...pie.map((x) => [x, altura(x)] as const)], 0.12, MOLDURA);
};

// --- Las torres ---

const APOTEMA = 2.25;
/** Medio ancho de las cuatro caras con arco. Las otras cuatro son más angostas. */
const MEDIA_CARA = 1.3;
const ALTO_DE_TORRE = 3.35;
const CENTRO_DE_TORRE = -2.85;
/** Lo que sube la cornisa sobre cada arco. */
const ONDA = 0.62;
/** Lleva un punto de la cara del frente a cada una de las cuatro: corrido, altura y distancia al eje. */
const enLaCara =
  (cual: number) =>
  (x: number, y: number, lejos: number): Medida => {
    const giro = (cual * Math.PI) / 2;
    const [seno, coseno] = [Math.sin(giro), Math.cos(giro)];
    return [x * coseno + lejos * seno, y, CENTRO_DE_TORRE + lejos * coseno - x * seno];
  };
const torres = (en: readonly number[]): Detalle => {
  const torno = (perfil: Linea, color: number, lados = 8, pie: Medida = [0, 0, CENTRO_DE_TORRE]) =>
    ({ forma: 'torno', pie, perfil, lados, color }) satisfies Pieza;
  const contorno = [0, 1, 2, 3].flatMap((cual) => {
    const p = enLaCara(cual);
    return [p(-MEDIA_CARA, 0, APOTEMA), p(MEDIA_CARA, 0, APOTEMA)];
  });
  const ondulado = [0, 1, 2, 3].flatMap((cual) =>
    pasos(4).map((parte) => {
      const x = parte * 2 - 1;
      const sube = Math.max(0, Math.cos((x * Math.PI) / 2)) * ONDA;
      return enLaCara(cual)(x * MEDIA_CARA, ALTO_DE_TORRE + sube, APOTEMA);
    }),
  );
  const RADIO = 0.68;
  const hueco: Linea = [[-RADIO, 0.95], ...arco(RADIO, 2.7, 4), [RADIO, 0.95]];
  const caras = [0, 1, 2, 3].flatMap((cual): Pieza[] => {
    const p = enLaCara(cual);
    const orilla: Linea = [
      [-MEDIA_CARA, 0.95],
      ...pasos(4).map((parte) => {
        const x = parte * 2 - 1;
        return [x * MEDIA_CARA, ALTO_DE_TORRE + Math.cos((x * Math.PI) / 2) * ONDA] as const;
      }),
      [MEDIA_CARA, 0.95],
    ];
    const enFila = (linea: Linea, lejos: number) => linea.map(([x, y]) => p(x, y, lejos));
    return [
      { forma: 'lamina', filas: [enFila(hueco, APOTEMA), enFila(orilla, APOTEMA)], color: BLANCO },
      // El grueso del muro.
      {
        forma: 'lamina',
        filas: [enFila(hueco, APOTEMA - 0.5), enFila(hueco, APOTEMA)],
        color: BLANCO,
      },
      // La cara angosta que sigue.
      cara(
        p(MEDIA_CARA, 0.95, APOTEMA),
        enLaCara(cual + 1)(-MEDIA_CARA, 0.95, APOTEMA),
        enLaCara(cual + 1)(-MEDIA_CARA, ALTO_DE_TORRE, APOTEMA),
        p(MEDIA_CARA, ALTO_DE_TORRE, APOTEMA),
        BLANCO,
      ),
    ];
  });
  // Los pilares a los lados de cada arco, con su bola. Los de atrás no se ven desde la calle.
  const pilares = [0, 1, 3].flatMap((cual) =>
    LADOS.flatMap((lado): Pieza[] => {
      const pie = enLaCara(cual)(lado * 1, 0.95, APOTEMA + 0.1);
      return [
        torno(
          [
            [0.33, 0],
            [0.33, 0.8],
            [0.47, 0.88],
            [0.47, 1],
            [0, 1.3],
          ],
          MOLDURA,
          4,
          pie,
        ),
        torno(
          [
            [0, 1.22],
            [0.17, 1.38],
            [0, 1.56],
          ],
          CEMENTO,
          4,
          pie,
        ),
      ];
    }),
  );
  return adorno(en, ALTO_DEL_FRENTE, [
    moldura(
      contorno,
      [
        [-0.4, 0],
        [0.12, 0],
        [0.12, 0.72],
        [-0.4, 0.72],
      ],
      BLANCO,
      true,
    ),
    moldura(
      contorno,
      [
        [-0.4, 0.72],
        [0.28, 0.75],
        [0.3, 0.95],
        [-0.5, 1],
      ],
      MOLDURA,
      true,
    ),
    ...caras,
    ...pilares,
    moldura(
      ondulado,
      [
        [-0.1, -0.05],
        [0.24, 0.1],
        [0.3, 0.3],
        [-0.1, 0.3],
      ],
      CORNISA,
      true,
    ),
    moldura(
      ondulado,
      [
        [-0.1, 0.3],
        [0.44, 0.36],
        [0.5, 0.58],
        [-0.3, 0.64],
      ],
      CORNISA,
      true,
    ),
    torno(
      [
        [2.45, 3.8],
        [1.3, 4.35],
        [0.75, 5.35],
        [0.3, 6.35],
        [0.4, 6.45],
        [0.17, 6.65],
        [0.32, 6.85],
        [0.28, 7.05],
        [0, 7.2],
      ],
      CEMENTO,
    ),
    // La campana, vista a contraluz en 2008. Su tamaño es estimado.
    torno(
      [
        [0.5, 1.7],
        [0.32, 2.1],
        [0.26, 2.5],
        [0, 2.6],
      ],
      0x4d4a3a,
      6,
    ),
    caja([0, 2.75, CENTRO_DE_TORRE], [0.12, 0.14, APOTEMA * 2 - 0.9], HOJA),
    caja([0, 7.9, CENTRO_DE_TORRE], [0.09, 1.5, 0.09], HIERRO),
    caja([0, 8.15, CENTRO_DE_TORRE], [0.75, 0.09, 0.09], HIERRO),
    ...LADOS.flatMap((x) =>
      LADOS.map((z) =>
        caja([x * 1.7, 4.35, CENTRO_DE_TORRE + z * 1.7], [0.42, 0.7, 0.42], CEMENTO, [0.04, 0.04]),
      ),
    ),
  ]);
};

// --- El nicho de la portada ---

/** El frente se hunde entre las pilastras del centro. El fondo y el sesgo de sus lados son estimados. */
const NICHO = { afuera: 4.27, adentro: 3.2, fondo: 1, imposta: 6.7 };
const SESGO = Math.hypot(NICHO.afuera - NICHO.adentro, NICHO.fondo);

/** Un punto sobre el muro sesgado de un lado: metros desde la calle, altura y cuánto sale de él. */
const enElSesgo =
  (lado: 1 | -1) =>
  (hacia: number, y: number, sale = 0): Medida => {
    const [x, z] = [(NICHO.afuera - NICHO.adentro) / SESGO, NICHO.fondo / SESGO];
    return [lado * (NICHO.afuera - hacia * x - sale * z), y, NICHO.fondo - hacia * z + sale * x];
  };

type EnElSesgo = ReturnType<typeof enElSesgo>;
const PIE_DEL_SANTO = 1.95;
const CENTRO_DEL_SANTO = 0.74;

/** Figura de manto largo, sin rasgos. En las fotos una carga un niño y la otra lleva mitra y báculo. */
const santo = (p: EnElSesgo, obispo: boolean): readonly Pieza[] => {
  const en = (x: number, y: number, sale: number) =>
    p(CENTRO_DEL_SANTO + x, PIE_DEL_SANTO + y, sale + 0.02);
  const corte = (y: number, ancho: number, fondo: number, x = 0) =>
    Array.from({ length: 6 }, (_, i) => {
      const giro = (i / 6) * Math.PI * 2;
      return en(x + Math.cos(giro) * ancho, y, Math.sin(giro) * fondo);
    });
  const bola = (x: number, y: number, sale: number, radio: number): Pieza => ({
    forma: 'tubo',
    puntos: [
      [en(x, y - radio * 0.3, sale), radio],
      [en(x, y + radio * 0.3, sale), radio],
    ],
    lados: 5,
    redondo: true,
    color: YESO,
  });
  const brazo = (puntos: readonly Medida[], radio: number, color = YESO): Pieza => ({
    forma: 'tubo',
    puntos: puntos.map((punto) => [punto, radio] as const),
    lados: 4,
    color,
  });
  return [
    {
      forma: 'casco',
      cortes: [
        corte(0, 0.34, 0.26),
        corte(0.25, 0.27, 0.22),
        corte(0.95, 0.25, 0.21, 0.02),
        corte(1.38, 0.27, 0.16),
        corte(1.5, 0.08, 0.08),
      ],
      color: YESO,
    },
    bola(0, 1.64, 0.02, 0.12),
    ...(obispo
      ? [
          {
            forma: 'casco',
            cortes: [corte(1.72, 0.12, 0.1), corte(1.86, 0.13, 0.08), corte(2.03, 0.02, 0.02)],
            color: YESO,
          } satisfies Pieza,
          brazo([en(-0.24, 1.3, 0.02), en(-0.32, 1.02, 0.14), en(-0.33, 1.2, 0.24)], 0.07),
          brazo([en(-0.34, 0, 0.24), en(-0.34, 1.85, 0.24)], 0.025),
          brazo([en(0.24, 1.3, 0.02), en(0.26, 1, 0.12), en(0.08, 1.1, 0.24)], 0.07),
        ]
      : [
          brazo([en(-0.24, 1.3, 0.02), en(-0.28, 1, 0.12), en(0.1, 0.98, 0.26)], 0.07),
          brazo([en(0.18, 1.0, 0.2), en(0.14, 1.42, 0.2)], 0.11),
          bola(0.12, 1.55, 0.2, 0.08),
        ]),
  ];
};

/** Un lado del nicho: el muro sesgado, la hornacina de ladrillo con marco de piedra y su repisa. */
const ladoDelNicho = (lado: 1 | -1): readonly Pieza[] => {
  const p = enElSesgo(lado);
  const MITAD = 0.38;
  const [a, b] = [CENTRO_DEL_SANTO - MITAD, CENTRO_DEL_SANTO + MITAD];
  const ALTO = 4.4;
  const curva = (radio: number): Linea =>
    arco(radio, 3.8, 6).map(([x, y]) => [CENTRO_DEL_SANTO + x, y]);
  const muro = ([x0, x1]: Linea[number], [y0, y1]: Linea[number]) =>
    cara(p(x0, y0), p(x1, y0), p(x1, y1), p(x0, y1), BLANCO);
  const aro = (radio: number): Linea => [
    [CENTRO_DEL_SANTO - radio, PIE_DEL_SANTO],
    ...curva(radio),
    [CENTRO_DEL_SANTO + radio, PIE_DEL_SANTO],
  ];
  const repisa = (largo: number, y: number): Medida[] => [
    p(CENTRO_DEL_SANTO - largo, y, 0),
    p(CENTRO_DEL_SANTO + largo, y, 0),
    p(CENTRO_DEL_SANTO + largo, y, 0.34),
    p(CENTRO_DEL_SANTO - largo, y, 0.34),
  ];
  return [
    muro([0, a], [0, NICHO.imposta]),
    muro([b, SESGO], [0, NICHO.imposta]),
    muro([a, b], [0, PIE_DEL_SANTO]),
    muro([a, b], [ALTO, NICHO.imposta]),
    {
      forma: 'lamina',
      filas: [curva(MITAD).map(([x, y]) => p(x, y)), curva(MITAD).map(([x]) => p(x, ALTO))],
      color: BLANCO,
    },
    {
      forma: 'lamina',
      filas: [PIE_DEL_SANTO, ALTO].map((y) =>
        pasos(4).map((parte) => p(a + parte * (b - a), y, -0.42 * Math.sin(parte * Math.PI))),
      ),
      color: LADRILLO,
    },
    {
      forma: 'lamina',
      filas: [aro(MITAD - 0.05), aro(MITAD + 0.2)].map((linea) =>
        linea.map(([x, y]) => p(x, y, 0.06)),
      ),
      color: PIEDRA,
    },
    {
      forma: 'casco',
      cortes: [
        [
          p(CENTRO_DEL_SANTO - 0.2, 1.4, 0),
          p(CENTRO_DEL_SANTO + 0.2, 1.4, 0),
          p(CENTRO_DEL_SANTO + 0.2, 1.4, 0.1),
          p(CENTRO_DEL_SANTO - 0.2, 1.4, 0.1),
        ],
        repisa(0.5, 1.78),
        repisa(0.62, 1.82),
        repisa(0.62, PIE_DEL_SANTO),
      ],
      color: PIEDRA,
    },
    ...santo(p, lado > 0),
    // La imposta que recibe el arco.
    {
      forma: 'casco',
      cortes: [0, SESGO].map((x) => [
        p(x, NICHO.imposta - 0.18, 0),
        p(x, NICHO.imposta - 0.12, 0.14),
        p(x, NICHO.imposta + 0.02, 0.18),
        p(x, NICHO.imposta + 0.06, 0),
      ]),
      color: MOLDURA,
    },
  ];
};

const lados: Detalle = adorno([0], 0, [
  ...LADOS.flatMap(ladoDelNicho),
  // La cara de abajo del arco, que también va sesgada.
  {
    forma: 'lamina',
    filas: (
      [
        [NICHO.afuera - 0.01, NICHO.fondo],
        [NICHO.adentro, 0],
      ] as const
    ).map(([radio, z]) => arco(radio, NICHO.imposta, 14).map(([x, y]): Medida => [x, y, z])),
    color: PILASTRA,
  },
]);

const PORTADA = { ancho: 2.2, alto: 3.95, marco: 0.32, eje: 1.86 };
/** El camino de las cornisas de la portada: se quiebra sobre las pilastras. */
const quiebre = (y: number): readonly Medida[] => {
  const [a, b, sale] = [PORTADA.eje - 0.42, PORTADA.eje + 0.42, 0.24];
  const mitad: readonly Medida[] = [
    [a, y, 0.1],
    [a, y, sale],
    [b, y, sale],
    [b, y, -0.1],
  ];
  return [...mitad.toReversed().map(([x, alto, z]): Medida => [-x, alto, z]), ...mitad];
};
const SOL = 6.1;
const portada: readonly Detalle[] = [
  {
    tipo: 'vano',
    en: [0],
    ancho: PORTADA.ancho,
    base: 0,
    alto: PORTADA.alto,
    forma: 'arco',
    fondo: 0.45,
    color: HOJA,
    marco: { ancho: PORTADA.marco, color: PIEDRA_CLARA },
    dentro: [
      placa([0], 0, cuadro(0.05, PORTADA.alto - 0.02), 0.02, HUECO),
      placa([-0.32, 0.32], 1.25, cuadro(0.13, 0.32), 0.05, HUECO),
    ],
  },
  // La piedra entre el arco y las pilastras.
  ...LADOS.map((lado) =>
    placa(
      [0],
      2.85,
      [
        [lado * 1.4, 0],
        [lado * 1.5, 0],
        [lado * 1.5, 1.45],
        [0, 1.45],
        ...arco(1.4, 0, 8)
          .filter(([x]) => x * lado >= -0.01)
          .toSorted(([x], [otro]) => Math.abs(x) - Math.abs(otro)),
      ],
      0.095,
      PIEDRA,
    ),
  ),
  // Pilastras sobre pedestales, con la imposta del arco y la clave.
  relieve([-PORTADA.eje, PORTADA.eje], 0.92, 1.95, 2.4, 0.24, PIEDRA),
  relieve([-PORTADA.eje, PORTADA.eje], 0.9, 0, 1.62, 0.4, PIEDRA),
  relieve([-PORTADA.eje, PORTADA.eje], 1.06, 0, 0.42, 0.5, PIEDRA),
  relieve([-PORTADA.eje, PORTADA.eje], 1.2, 1.62, 0.12, 0.58, PIEDRA_GRIS),
  relieve([-PORTADA.eje, PORTADA.eje], 0.96, 1.74, 0.24, 0.42, PIEDRA_CLARA),
  relieve([-PORTADA.eje, PORTADA.eje], 0.9, 3.98, 0.36, 0.32, PIEDRA_CLARA),
  relieve([-1.26, 1.26], 0.46, 2.72, 0.14, 0.18, PIEDRA_CLARA),
  silueta(
    3.75,
    [
      [-0.12, 0],
      [-0.24, 0.5],
      [0.24, 0.5],
      [0.12, 0],
    ],
    0.28,
    PIEDRA_CLARA,
  ),
  relieve([0], 2.9, 4.3, 0.75, 0.12, PIEDRA),
  relieve([-PORTADA.eje, PORTADA.eje], 0.84, 4.5, 0.55, 0.24, PIEDRA),
  adorno([0], 0, [
    moldura(
      quiebre(4.3),
      [
        [0, 0],
        [0.12, 0.05],
        [0.14, 0.18],
        [0, 0.22],
      ],
      PIEDRA_CLARA,
    ),
    moldura(
      quiebre(5.05),
      [
        [0, 0],
        [0.3, 0.2],
        [0.36, 0.38],
        [0, 0.46],
      ],
      PIEDRA_GRIS,
    ),
  ]),
  // El segundo cuerpo, con un rollo a cada lado.
  silueta(
    5.5,
    [
      ...ambos([
        [1.02, 1.22],
        [1.02, 0.95],
        [1.16, 0.6],
        [1.4, 0.4],
        [1.55, 0.56],
        [1.78, 0.6],
        [1.95, 0.44],
        [1.96, 0],
      ]),
    ],
    0.18,
    PIEDRA,
  ),
  silueta(5.72, redondo(0.17, 0.17, 0.1, 8), 0.24, PIEDRA_CLARA, [-1.72, 1.72]),
  // El sol, con sus rayos, y una cruz en el medio.
  placa(
    [0],
    SOL,
    Array.from({ length: 40 }, (_, i) => {
      const radio = i % 2 ? 0.4 : 0.56;
      const giro = (-i * 2 * Math.PI) / 40;
      return [radio * Math.cos(giro), radio * Math.sin(giro)] as const;
    }),
    0.21,
    PIEDRA_CLARA,
  ),
  silueta(SOL, redondo(0.38, 0.38, 0, 16), 0.25, 0xc9bfa9),
  placa([0], SOL - 0.24, cuadro(0.07, 0.46), 0.27, PIEDRA_CLARA),
  placa([0], SOL - 0.02, cuadro(0.34, 0.07), 0.27, PIEDRA_CLARA),
  // La ventana del coro: jambas talladas, ladrillo a los lados y un dintel curvo.
  relieve([0], 2.3, 6.72, 0.16, 0.32, PIEDRA_GRIS),
  {
    tipo: 'vano',
    en: [0],
    ancho: 1.1,
    base: 6.9,
    alto: 1.75,
    forma: 'arco',
    fondo: 0.35,
    color: VIDRIO,
    marco: { ancho: 0.2, color: PIEDRA_CLARA },
    dentro: [
      placa([-0.18, 0.18], 6.9, cuadro(0.05, 1.68), 0.03, HOJA),
      placa([0], 7.3, cuadro(1.1, 0.05), 0.03, HOJA),
      placa([0], 7.7, cuadro(1.1, 0.05), 0.03, HOJA),
      placa([0], 8.08, cuadro(1.1, 0.06), 0.03, HOJA),
    ],
  },
  ...LADOS.flatMap((lado) => [
    placa(
      [0],
      6.88,
      [
        [lado * 0.74, 0],
        [lado * 0.86, 0],
        [lado * 0.86, 2.05],
        [0, 2.27],
        [0, 1.94],
        [lado * 0.5, 1.75],
        [lado * 0.74, 1.24],
      ],
      0.08,
      LADRILLO,
    ),
  ]),
  relieve([-0.97, 0.97], 0.22, 6.88, 2.05, 0.2, PIEDRA_CLARA),
  silueta(
    8.93,
    [
      ...ambos([
        [0, 0.52],
        [0.6, 0.46],
        [1.08, 0.3],
        [1.24, 0.2],
        [1.24, 0.02],
      ]),
      ...ambos([
        [0, 0.2],
        [1.05, 0],
      ]).toReversed(),
    ],
    0.38,
    PIEDRA_GRIS,
  ),
  relieve([-2.75, 2.75], 0.9, 0, 1.12, 0.24, PIEDRA),
];

const frenteDeLaCalle5: readonly Detalle[] = [
  cornisas,
  ...pilastras([-MEDIO + 0.8, MEDIO - 0.8], 1.6),
  ...pilastras([-4.95, 4.95], 1.35),
  {
    tipo: 'vano',
    en: [0],
    ancho: NICHO.afuera * 2,
    base: 0,
    alto: NICHO.imposta + NICHO.afuera,
    forma: 'arco',
    fondo: NICHO.fondo,
    color: BLANCO,
    dentro: [lados, ...portada],
  },
  ...dientes(-MEDIO, MEDIO, 0.3, MOLDURA, (x) => BASE_DE_ABAJO + 0.02 + enCurva(x)),
  ...dientes(-MEDIO, MEDIO, 0.56, MOLDURA, (x) => BASE_DE_ARRIBA + 0.62 + enPico(x)),
  cresta(-MEDIO, MEDIO, enPico),
  // El muro que sube con el pico.
  {
    tipo: 'silueta',
    en: [0],
    base: ALTO_DEL_FRENTE - 0.02,
    puntos: [
      [-MEDIO_CENTRO, 0],
      [0, PICO],
      [MEDIO_CENTRO, 0],
    ],
    vuelo: 0.004,
    fondo: 0.5,
  },
  // El óculo, bajo un arco que nace de la cornisa.
  silueta(
    BASE_DE_ABAJO + 1.42,
    [
      ...ambos([
        [0, 1.02],
        [0.42, 0.9],
        [0.72, 0.6],
        [0.82, 0.2],
        [0.82, -0.05],
      ]),
      ...ambos([
        [0, 0.8],
        [0.32, 0.7],
        [0.54, 0.46],
        [0.6, 0.15],
        [0.6, -0.05],
      ]).toReversed(),
    ],
    0.16,
    MOLDURA,
  ),
  placa([0], BASE_DE_ABAJO + 1.8, redondo(0.2, 0.2, 0, 10), 0.05, HUECO),
  ...aspillera([-7.1, 7.1], 5.2),
  // Placa de mármol, sin su texto.
  relieve([7.1], 0.62, 2.45, 0.78, 0.04, 0xd9d3c6),
  torres([-7.25, 7.25]),
];

const LARGO_DEL_COSTADO = HONDO - OCHAVA;
const costadoDelFrente: readonly Detalle[] = [
  ...pilastras([-LARGO_DEL_COSTADO / 2 + 0.65, LARGO_DEL_COSTADO / 2 - 0.6], 1.15),
  ...dientes(
    -LARGO_DEL_COSTADO / 2,
    LARGO_DEL_COSTADO / 2,
    0.3,
    MOLDURA,
    () => BASE_DE_ABAJO + 0.02,
  ),
  ...dientes(
    -LARGO_DEL_COSTADO / 2,
    LARGO_DEL_COSTADO / 2,
    0.56,
    MOLDURA,
    () => BASE_DE_ARRIBA + 0.62,
  ),
  cresta(-LARGO_DEL_COSTADO / 2, LARGO_DEL_COSTADO / 2, () => 0),
  ...aspillera([0], 8.4),
  {
    tipo: 'vano',
    en: [0],
    ancho: 0.4,
    base: 3,
    alto: 1.3,
    fondo: 0.2,
    color: HUECO,
    marco: { ancho: 0.1, color: PIEDRA_GRIS },
  },
];

const enElCostado = alNorte(FIN_DEL_FRENTE, FIN);
const OJOS = enElCostado([31.5, 45.6]);
const [PUERTA = 0] = enElCostado([21]);
const MEDIA_NAVE = (FIN - FIN_DEL_FRENTE) / 2;
const alLargo = (desde: number, hasta: number): readonly Medida[] =>
  enElCostado([desde, hasta]).map((x): Medida => [x, 0, 0]);
/** Los ojos ovalados son dos; el puesto del primero es estimado. */
const costadoDeLaCarrera8: readonly Detalle[] = [
  adorno([0], 0, [
    // El zócalo se corta en la portada.
    ...zocalo(alLargo(FIN_DEL_FRENTE + 0.02, 19.1)),
    ...zocalo(alLargo(22.9, FIN)),
    moldura(
      alLargo(FIN_DEL_FRENTE + 0.1, FIN),
      [
        [0, 7.12],
        [0.2, 7.2],
        [0.28, 7.46],
        [0, 7.46],
      ],
      CORNISA,
    ),
    moldura(
      alLargo(FIN_DEL_FRENTE + 0.1, FIN),
      [
        [0, 7.46],
        [0.46, 7.52],
        [0.52, 7.76],
        [0, 7.76],
      ],
      CORNISA,
    ),
    moldura(
      alLargo(FIN_DEL_FRENTE + 0.1, FIN),
      [
        [0, 7.76],
        [0.68, 7.82],
        [0.74, 8.06],
        [0, 8.1],
      ],
      CORNISA,
    ),
  ]),
  ...dientes(-MEDIA_NAVE + 0.1, MEDIA_NAVE, 0.22, MOLDURA, () => 7.16),
  ...portadaDeArco(PUERTA, {
    ancho: 1.9,
    alto: 3.1,
    marco: 0.35,
    pilastra: 0.65,
    friso: 0.7,
    piedra: PIEDRA,
    hoja: HOJA,
  }),
  // Pedestal y capitel de cada pilastra, y el vuelo de la cornisa.
  relieve([PUERTA - 1.625, PUERTA + 1.625], 0.8, 0, 1.2, 0.36, PIEDRA),
  relieve([PUERTA - 1.625, PUERTA + 1.625], 0.95, 1.2, 0.12, 0.44, PIEDRA_GRIS),
  relieve([PUERTA - 1.625, PUERTA + 1.625], 0.95, 3.2, 0.25, 0.32, PIEDRA_CLARA),
  relieve([PUERTA], 4.6, 4.31, 0.16, 0.55, PIEDRA_GRIS),
  // El hueco se abre hacia afuera: por eso la sombra y el fondo no tienen el mismo centro.
  placa(OJOS, 0, redondo(0.62, 0.95, 4.2), 0.02, 0xc9c5bd),
  placa(OJOS, 0, redondo(0.3, 0.55, 4.25), 0.03, HUECO),
  {
    tipo: 'vano',
    en: enElCostado([26, 38.5, 48.6]),
    ancho: 0.7,
    base: 5.9,
    alto: 0.95,
    fondo: 0.3,
    color: HUECO,
  },
  bajantes(enElCostado([18, 28.5, 40.5, 50.9]), ALTO_DEL_COSTADO, 0.4),
];

const COLORES = { muro: BLANCO, techo: TEJA, carpinteria: HOJA, piedra: PIEDRA } as const;
const cornisaAlta: Detalle = {
  tipo: 'relieve',
  base: 10.5,
  alto: 0.6,
  vuelo: 0.4,
  color: CORNISA,
};

/**
 * Cúpula apuntada de cerámica verdosa, sin tambor y con linterna blanca. Desde la calle asoma apenas: su tamaño
 * es estimado.
 */
const cupula: Detalle = {
  tipo: 'adorno',
  en: [0],
  base: 11.2,
  piezas: (
    [
      [
        [
          [4.6, 0],
          [4.6, 0.7],
          [4.95, 0.8],
          [4.95, 1.05],
          [4.3, 1.15],
        ],
        BLANCO,
      ],
      [
        [
          [4.3, 1.1],
          [4.05, 2.4],
          [3.35, 3.8],
          [2.2, 5.1],
          [0.9, 6],
        ],
        0x7c8276,
      ],
      [
        [
          [1.05, 5.8],
          [1.05, 7.4],
          [1.35, 7.55],
          [1.35, 7.75],
        ],
        BLANCO,
      ],
      [
        [
          [1.35, 7.75],
          [0.3, 8.35],
          [0.12, 8.9],
          [0, 9.8],
        ],
        CEMENTO,
      ],
    ] as const
  ).map(
    ([perfil, color]): Pieza => ({
      forma: 'torno',
      pie: [0, 0, -8.8],
      perfil,
      lados: 12,
      color,
    }),
  ),
};

export const sanJose: Receta = {
  altura: ALTO_DEL_COSTADO,
  contorno: lote([
    [FRENTE, -MURO - OCHAVA],
    [FRENTE + OCHAVA, -MURO],
    [FIN, -MURO],
    [FIN, -10.5],
    [63.1, -10.5],
    [65, -11.3],
    [66.4, -13],
    [67, -15],
    [66.7, -17.1],
    [65.8, -18.5],
    [64.6, -19.6],
    [63.1, -20.2],
    [FIN, -20.2],
    [FIN, FONDO],
    [FRENTE, FONDO],
  ]),
  fachada: {
    techo: 'teja',
    colores: COLORES,
    frentes: [{ mira: 'oriente', pisos: [], detalles: costadoDeLaCarrera8 }],
    cuerpos: [
      {
        contorno: asomar(
          lote([
            [FRENTE, -MURO - OCHAVA],
            [FRENTE + OCHAVA, -MURO],
            [FIN_DEL_FRENTE, -MURO],
            [FIN_DEL_FRENTE, FONDO],
            [FRENTE, FONDO],
          ]),
        ),
        altura: ALTO_DEL_FRENTE,
        techo: 'plano',
        colores: COLORES,
        frentes: [
          { mira: 'sur', pisos: [], detalles: frenteDeLaCalle5 },
          { mira: 'oriente', pisos: [], detalles: costadoDelFrente },
        ],
      },
      // La nave y el crucero, más altos que el muro de la calle. Cuánto se retiran es estimado.
      {
        contorno: lote([
          [FIN_DEL_FRENTE, -9],
          [40, -9],
          [40, -19],
          [FIN_DEL_FRENTE, -19],
        ]),
        desde: ALTO_DEL_COSTADO,
        altura: 11.2,
        techo: 'teja',
        colores: COLORES,
        frentes: [{ mira: 'oriente', pisos: [], detalles: [cornisaAlta] }],
      },
      {
        contorno: lote([
          [40, -5.2],
          [51, -5.2],
          [51, -22.8],
          [40, -22.8],
        ]),
        desde: ALTO_DEL_COSTADO,
        altura: 11.2,
        techo: 'teja',
        colores: COLORES,
        frentes: (['sur', 'oriente'] as const).map((mira) => ({
          mira,
          pisos: [],
          detalles: mira === 'oriente' ? [cornisaAlta, cupula] : [cornisaAlta],
        })),
      },
    ],
  },
};
