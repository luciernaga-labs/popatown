import type { Coordenada, Cuerpo, Detalle, Pieza } from '@popatown/core';
import { MUSAS, type Musa, musa } from './musas.ts';
import { asomar, circulo, plano, relieve, sobreLaCalle, type Trazo, tabla } from './piezas.ts';
import type { Receta } from './receta.ts';

// Teatro Municipal Guillermo Valencia, en la calle 3 con carrera 7. Se miró en siete fotos de Bernard Gagnon
// (19-01-2020) y en las de alejo1595 (8-08-2016) y kaxtillo (23-09-2016). La cantidad y el orden de los vanos se
// contaron. Los adornos, en esas de Gagnon y en las de MariacamilaT (30-08-2011). Las alturas salen de una baranda de 1 m, con ±10 %; los anchos van en proporción al contorno del mapa.

/** Metros hacia el oriente por la calle 3 y hacia el sur por la carrera 7, desde la esquina de las dos. */
const punto = sobreLaCalle([-76.6062528, 2.443253], [-76.6059836, 2.4431678]);
type Planta = readonly (readonly [alOriente: number, alSur: number])[];
const lote = (puntos: Planta): Coordenada[] => puntos.map(([s, t]) => punto(s, t));

const LARGO = 31.35;
const HONDO = 43.7;

const CREMA = 0xe8dcb6;
const VERDE = 0x8fa294;
const YESO = 0xe9e6de;
const REJA = 0x232625;
const VIDRIO = 0x4a5354;
/** Las estrías y los huecos entre dentículos, que se leen por su sombra. */
const VERDE_HONDO = 0x6f8374;
/** Las llagas del almohadillado. */
const LLAGA = 0xcdbf90;
/** Lo que se alcanza a ver detrás de las rejas. */
const PENUMBRA = 0x4d534d;
/** Los ojos de buey son ciegos: por dentro van del color del muro, en sombra. */
const OJO_CIEGO = 0xb3a67f;

const PISO_ALTO = 4.8;
const CORNISA = 9.95;
const TECHO = 10.4;

/** Lo que salen los pabellones. Estimado. */
const SALE = 0.4;
/** La esquina va redondeada, en tres paños. */
const ESQUINA: Planta = [
  [3.3, SALE],
  [2.4, 0.7],
  [0.7, 2.4],
  [SALE, 3.3],
];
/** La misma esquina, en curva: la siguen las molduras y la balaustrada. */
const CURVA: Planta = [
  [3.3, SALE],
  [2.84, 0.5],
  [2.4, 0.7],
  [1.88, 1.03],
  [1.42, 1.42],
  [1.03, 1.88],
  [0.7, 2.4],
  [0.5, 2.84],
  [SALE, 3.3],
];
/** De la calle 3, contados hacia el oriente, y de la carrera 7, hacia el sur. */
const AL_NORTE = [
  [5.9, 10.1],
  [21.7, 25.9],
] as const;
const AL_OCCIDENTE = [
  [6.2, 13],
  [32.8, 39.6],
] as const;

/** Hasta dónde sube el muro de la caja escénica, sin su balaustrada. Estimado. */
const CAJA_ALTA = 13.7;

/** Todo el borde de la calle, con los pabellones: las molduras lo siguen y doblan con él. */
const BORDE: Planta = [
  [LARGO, SALE],
  ...AL_NORTE.toReversed().flatMap(
    ([desde, hasta]): Planta => [
      [hasta, SALE],
      [hasta, 0],
      [desde, 0],
      [desde, SALE],
    ],
  ),
  ...CURVA,
  ...AL_OCCIDENTE.flatMap(
    ([desde, hasta]): Planta => [
      [SALE, desde],
      [0, desde],
      [0, hasta],
      [SALE, hasta],
    ],
  ),
];

/** Moldura que rodea el teatro. Al sur queda a ras, porque ahí sigue el Panteón. */
const moldura = (desde: number, altura: number, vuelo: number, muro = VERDE): Cuerpo => ({
  contorno: asomar(lote([...BORDE, [SALE, HONDO - vuelo], [LARGO, HONDO - vuelo]]), vuelo),
  desde,
  altura,
  techo: 'plano',
  colores: { muro },
  frentes: [],
});

type Puestos = readonly number[];
/** Reparte puestos parejos entre dos puntas, con esa distancia más o menos. */
const repartir = (desde: number, hasta: number, cada: number): number[] => {
  const cuantos = Math.max(1, Math.round((hasta - desde) / cada));
  return Array.from({ length: cuantos }, (_, i) => desde + ((i + 0.5) / cuantos) * (hasta - desde));
};
const arcoDe = (radio: number, partes: number, alto = radio): Trazo =>
  Array.from({ length: partes + 1 }, (_, i) => {
    const giro = Math.PI * (1 - i / partes);
    return [radio * Math.cos(giro), alto * Math.sin(giro)] as const;
  });
/** Franja en medio punto, del radio de afuera al de adentro. */
const rosca = (afuera: number, adentro: number, partes: number): Trazo => [
  ...arcoDe(afuera, partes),
  ...arcoDe(adentro, partes).toReversed(),
];
/** Barra delgada entre dos puntos. */
const barra = ([x0, y0]: Trazo[number], [x1, y1]: Trazo[number], grueso: number): Trazo => {
  const largo = Math.hypot(x1 - x0, y1 - y0);
  const [nx, ny] = [(-(y1 - y0) / largo) * (grueso / 2), ((x1 - x0) / largo) * (grueso / 2)];
  return [
    [x0 + nx, y0 + ny],
    [x1 + nx, y1 + ny],
    [x1 - nx, y1 - ny],
    [x0 - nx, y0 - ny],
  ];
};

/** Hojas blancas de vidrios pequeños, con el tablero de abajo y la luneta calada si es de arco. */
const hojas = (base: number, ancho: number, alto: number, forma: 'arco' | 'recto'): Detalle[] => {
  const recto = forma === 'arco' ? alto - ancho / 2 : alto;
  const franja = (y: number, grueso: number) =>
    plano([0], base + y, 0.02, tabla(ancho, grueso), YESO);
  const parales = (en: Puestos, grueso: number) =>
    plano(en, base, 0.03, tabla(grueso, recto), YESO);
  const vidrios = 5;
  return [
    franja(0, 0.6),
    ...Array.from({ length: vidrios }, (_, i) =>
      franja(0.6 + ((i + 1) * (recto - 0.6)) / vidrios - 0.05, i === vidrios - 1 ? 0.1 : 0.05),
    ),
    parales([0, 0.04 - ancho / 2, ancho / 2 - 0.04], 0.09),
    parales([-ancho / 4, ancho / 4], 0.045),
    ...(forma === 'arco' ? [plano([0], base + recto, 0.02, arcoDe(ancho / 2, 6), YESO)] : []),
  ];
};

const ALTO_DEL_ARCO = 3.45;
/** Reja de dos hojas: barrotes, aspa y un aro en cada una, y abanico de hierro arriba. */
const reja = (ancho: number): Detalle[] => {
  const recto = ALTO_DEL_ARCO - ancho / 2;
  const hoja = ancho / 2;
  const hierro = (en: Puestos, base: number, trazo: Trazo) => plano(en, base, 0.12, trazo, REJA);
  const alCentro = [-hoja / 2, hoja / 2];
  const radio = hoja / 2 - 0.02;
  const aro = circulo(radio);
  const cierre = (trazo: Trazo) => [...trazo, ...trazo.slice(0, 1)];
  return [
    hierro([0], 0, tabla(0.06, recto)),
    hierro(repartir(-hoja, hoja, 0.36), 0, tabla(0.025, recto)),
    ...[0.08, 0.62, recto - 0.03].map((y) => hierro([0], y, tabla(ancho, 0.045))),
    hierro(alCentro, 0.62, barra([-hoja / 2, 0], [hoja / 2, recto - 0.62], 0.03)),
    hierro(alCentro, 0.62, barra([-hoja / 2, recto - 0.62], [hoja / 2, 0], 0.03)),
    hierro(alCentro, 0.62 + (recto - 0.62) / 2, [
      ...cierre(aro),
      ...cierre(circulo(radio - 0.035)).toReversed(),
    ]),
    ...[-0.8, -0.27, 0.27, 0.8].map((giro) =>
      hierro([0], recto, barra([0, 0], [Math.sin(giro) * hoja, Math.cos(giro) * hoja], 0.03)),
    ),
  ];
};
/** Puerta blanca de vidrios detrás de la reja: tres filas, y la luneta en gajos. */
const puertaBlanca = (ancho: number): Detalle[] => {
  const recto = ALTO_DEL_ARCO - ancho / 2;
  const vidrio = (ancho / 4) * 0.62;
  return [
    ...[0.45, 0.45 + (recto - 0.5) / 3, 0.45 + ((recto - 0.5) * 2) / 3].map((y) =>
      plano(
        repartir(-ancho / 2, ancho / 2, ancho / 4),
        y,
        0.03,
        tabla(vidrio, recto / 3 - 0.28),
        VIDRIO,
      ),
    ),
    ...[-1.25, -0.63, 0, 0.63, 1.25].map((giro) => {
      const [x, y] = [Math.sin(giro), Math.cos(giro)];
      const [cerca, lejos] = [ancho * 0.2, ancho * 0.42];
      return plano(
        [0],
        recto + 0.06,
        0.03,
        barra([x * cerca, y * cerca], [x * lejos, y * lejos], 0.22),
        VIDRIO,
      );
    }),
  ];
};

/** Arco de la calle, con marco verde ancho y reja negra. */
const arcos = (en: Puestos, ancho = 1.45, blanca = false): Detalle => ({
  tipo: 'vano',
  en,
  ancho,
  base: 0,
  alto: ALTO_DEL_ARCO,
  forma: 'arco',
  fondo: 0.3,
  marco: { ancho: 0.3, color: VERDE },
  color: blanca ? YESO : PENUMBRA,
  dentro: [...(blanca ? puertaBlanca(ancho) : []), ...reja(ancho)],
});

/** Las llagas del almohadillado, en los pedazos de muro que dejan los arcos. */
const llagas = (desde: number, hasta: number, vanos: Puestos, medio = 1.05): readonly Detalle[] => {
  const orden = vanos.toSorted((a, b) => a - b);
  const trozos = [desde, ...orden.map((en) => en + medio)].flatMap((inicio, i) => {
    const fin = Math.min(hasta, (orden[i] ?? Number.POSITIVE_INFINITY) - medio);
    return fin - inicio > 0.12 ? [[(inicio + fin) / 2, fin - inicio] as const] : [];
  });
  return [1.45, 1.95, 2.45, 2.95, 3.45, 3.95].flatMap((y) =>
    trozos.map(([en, ancho]) => plano([en], y, 0.012, tabla(ancho, 0.035), LLAGA)),
  );
};

const CAPITEL: Trazo = [
  [-0.11, 0],
  [-0.13, 0.16],
  [-0.19, 0.28],
  [0.19, 0.28],
  [0.13, 0.16],
  [0.11, 0],
];
const ALFEIZAR = PISO_ALTO + 0.15;
/** Hueco del piso alto. El marco son dos pilastrillas estriadas con su capitel. */
const enElPisoAlto = (
  en: Puestos,
  ancho: number,
  alto: number,
  forma: 'arco' | 'recto',
): readonly Detalle[] => {
  const recto = forma === 'arco' ? alto - ancho / 2 : alto;
  const aLosLados = (lejos: number) => en.flatMap((x) => [x - lejos, x + lejos]);
  const pilastrilla = ancho / 2 + 0.11;
  return [
    {
      tipo: 'vano',
      en,
      ancho,
      base: ALFEIZAR,
      alto,
      forma,
      fondo: 0.25,
      marco: { ancho: 0.22, color: VERDE },
      color: VIDRIO,
      dentro: hojas(ALFEIZAR, ancho, alto, forma),
    },
    plano(aLosLados(pilastrilla), ALFEIZAR + 0.1, 0.11, tabla(0.05, recto - 0.5), VERDE_HONDO),
    plano(aLosLados(pilastrilla), ALFEIZAR + recto - 0.3, 0.14, CAPITEL, VERDE),
    ...(forma === 'arco'
      ? [
          {
            tipo: 'silueta',
            en,
            base: ALFEIZAR + recto,
            puntos: rosca(ancho / 2 + 0.42, ancho / 2 + 0.2, 8),
            vuelo: 0.2,
            fondo: 0,
            color: VERDE,
          } satisfies Detalle,
        ]
      : []),
  ];
};

const baranda = (en: Puestos, ancho: number): Detalle => ({
  tipo: 'baranda',
  en,
  ancho,
  base: ALFEIZAR,
  alto: 0.95,
  material: 'hierro',
  vuelo: 0,
  cantidad: Math.round(ancho / 0.2),
});

const cornisita = (en: Puestos, ancho: number): readonly Detalle[] => [
  relieve(en, ancho - 0.2, PISO_ALTO + 2.76, 0.14, 0.14, VERDE),
  relieve(en, ancho, PISO_ALTO + 2.9, 0.14, 0.24, VERDE),
];
const ovalo = (radio: number, puntas: number): Trazo =>
  Array.from({ length: puntas }, (_, i) => {
    const giro = (-(i + 0.5) * Math.PI * 2) / puntas;
    return [radio * 1.05 * Math.cos(giro), radio * Math.sin(giro)] as const;
  });
const ojos = (en: Puestos, radio = 0.4, color = OJO_CIEGO): readonly Detalle[] => [
  plano(en, 8.5, 0.05, ovalo(radio, 12), VERDE),
  plano(en, 8.5, 0.06, ovalo(radio * 0.68, 10), color),
];
/** Ventana recta con su cornisita y, encima, un ojo de buey entre dos pilastrillas. */
const rectas = (en: Puestos, ojo = OJO_CIEGO): readonly Detalle[] => [
  ...enElPisoAlto(en, 1.15, 2.5, 'recto'),
  ...cornisita(en, 1.95),
  ...ojos(en, 0.4, ojo),
  plano(
    en.flatMap((x) => [x - 0.72, x + 0.72]),
    PISO_ALTO + 3.04,
    0.05,
    tabla(0.24, 1.4),
    VERDE,
  ),
  baranda(en, 1.5),
];

/** Un arco entre dos huecos rectos, con un balcón largo. */
const triple = (en: number): readonly Detalle[] => [
  ...enElPisoAlto([en], 1.35, 3.35, 'arco'),
  ...enElPisoAlto([en - 1.5, en + 1.5], 0.8, 2.55, 'recto'),
  ...cornisita([en - 1.68, en + 1.68], 1.25),
  ...ojos([en - 1.75, en + 1.75], 0.36),
  { ...baranda([en], 4.6), vuelo: 0.3 } as Detalle,
];

const ARQUITRABE = CORNISA - 0.75;
const pilastras = (en: Puestos, ancho = 0.5): readonly Detalle[] => [
  relieve(en, ancho, PISO_ALTO, CORNISA - PISO_ALTO, 0.12, VERDE),
  plano(
    en.flatMap((x) => [x - 0.13, x, x + 0.13]),
    PISO_ALTO + 0.4,
    0.13,
    tabla(0.045, 3.3),
    VERDE_HONDO,
  ),
  {
    tipo: 'silueta',
    en,
    base: ARQUITRABE - 0.5,
    puntos: CAPITEL.map(([x, y]) => [x * 2.1, y * 1.8] as const),
    vuelo: 0.24,
    fondo: 0,
    color: VERDE,
  },
];

/** Columna corintia pegada al pabellón, con sus estrías. Las hojas del capitel van en dos pisos, sin tallar. */
const columnas = (en: Puestos): Detalle => {
  const alto = ARQUITRABE - PISO_ALTO;
  const torno = (perfil: Trazo, lados: number): Pieza => ({
    forma: 'torno',
    pie: [0, 0, 0],
    perfil,
    lados,
    color: VERDE,
  });
  const estria = (giro: number): Pieza => ({
    forma: 'lamina',
    filas: (
      [
        [0.275, 0.55],
        [0.245, alto - 0.75],
      ] as const
    ).map(([radio, y]) =>
      [giro - 0.09, giro + 0.09].map(
        (angulo) => [Math.sin(angulo) * radio, y, Math.cos(angulo) * radio] as const,
      ),
    ),
    color: VERDE_HONDO,
  });
  return {
    tipo: 'adorno',
    en,
    base: PISO_ALTO,
    separacion: 0.12,
    piezas: [
      { forma: 'caja', centro: [0, 0.1, 0], medidas: [0.72, 0.2, 0.72], color: VERDE },
      torno(
        [
          [0.36, 0.2],
          [0.27, 0.42],
          [0.235, alto - 0.62],
        ],
        8,
      ),
      torno(
        [
          [0.24, alto - 0.62],
          [0.34, alto - 0.36],
          [0.29, alto - 0.34],
          [0.44, alto - 0.08],
        ],
        8,
      ),
      { forma: 'caja', centro: [0, alto - 0.05, 0], medidas: [0.74, 0.1, 0.74], color: VERDE },
      ...[-1.2, -0.6, 0, 0.6, 1.2].map(estria),
    ],
  };
};

/** Sillares de los dos pisos, uno largo y uno corto por turnos. */
const sillares = (en: number, hacia: 1 | -1): readonly Detalle[] =>
  (
    [
      [0.95, PISO_ALTO - 0.4],
      [PISO_ALTO, ARQUITRABE],
    ] as const
  ).flatMap(([desde, hasta]) => {
    const alto = (hasta - desde) / 9;
    return [
      relieve([en + hacia * 0.14], 0.28, desde, hasta - desde, 0.06, VERDE),
      ...[0, 2, 4, 6, 8].map((i) =>
        relieve([en + hacia * 0.23], 0.46, desde + i * alto, alto, 0.09, VERDE),
      ),
    ];
  });

const ZOCALO: Detalle = { tipo: 'relieve', base: 0, alto: 0.95, vuelo: 0.08, color: VERDE };

/** Dentículos y canecillos bajo la cornisa. Un dentículo son sus dos sombras: contarlos en cajas cuesta seis veces más. */
const dientes = (desde: number, hasta: number): readonly Detalle[] => [
  plano(repartir(desde, hasta, 0.24), CORNISA - 0.17, 0.212, tabla(0.1, 0.1), VERDE_HONDO),
  relieve(repartir(desde, hasta, 1), 0.13, CORNISA - 0.1, 0.1, 0.45, VERDE),
];

const BALAUSTRE: Pieza = {
  forma: 'torno',
  pie: [0, 0, 0],
  perfil: [
    [0.09, 0],
    [0.16, 0.26],
    [0.075, 0.8],
  ],
  lados: 4,
  color: CREMA,
};
/** Lo que la balaustrada se recoge del borde del muro. */
const RECOGIDA = -0.2;
/** Antepecho de balaustres panzudos, con su pasamanos verde. Se cuentan ocho entre dos pedestales. */
const balaustrada = (desde: number, hasta: number): readonly Detalle[] => [
  {
    tipo: 'adorno',
    en: repartir(desde, hasta, 0.45),
    base: TECHO,
    separacion: RECOGIDA,
    piezas: [BALAUSTRE],
  },
  pasamanos(desde, hasta),
];
const pasamanos = (desde: number, hasta: number): Detalle => ({
  tipo: 'adorno',
  en: [(desde + hasta) / 2],
  base: TECHO + 0.8,
  separacion: RECOGIDA,
  piezas: [
    {
      forma: 'caja',
      centro: [0, 0.08, 0],
      medidas: [hasta - desde, 0.16, 0.3],
      tapa: [hasta - desde, 0.4],
      color: VERDE,
    },
  ],
});
const pedestales = (en: Puestos, ancho = 0.75): Detalle => ({
  tipo: 'adorno',
  en,
  base: TECHO,
  separacion: RECOGIDA - 0.05,
  piezas: [
    { forma: 'caja', centro: [0, 0.48, 0], medidas: [ancho, 0.96, 0.6], color: CREMA },
    {
      forma: 'caja',
      centro: [0, 1, 0],
      medidas: [ancho + 0.05, 0.14, 0.65],
      tapa: [ancho + 0.2, 0.8],
      color: VERDE,
    },
  ],
});
/** Tramo ciego del antepecho, junto al frontón de la carrera 7. */
const antepechoCiego = (desde: number, hasta: number): readonly Detalle[] => [
  {
    tipo: 'silueta',
    en: [(desde + hasta) / 2],
    base: TECHO,
    puntos: tabla(hasta - desde, 0.8),
    vuelo: 0,
    fondo: 0.25,
  },
  pasamanos(desde, hasta),
];

/** Una banda que sigue un trazo y se adelgaza hacia las puntas: un tallo de acanto. */
const tallo = (camino: Trazo, grueso: number): Trazo => {
  const orillas = camino.map(([x, y], i) => {
    const [ax, ay] = camino[i - 1] ?? [x, y];
    const [bx, by] = camino[i + 1] ?? [x, y];
    const largo = Math.hypot(bx - ax, by - ay);
    const medio = (grueso / 2) * (0.35 + 0.65 * Math.sin((Math.PI * i) / (camino.length - 1)));
    const [nx, ny] = [(-(by - ay) / largo) * medio, ((bx - ax) / largo) * medio];
    return [
      [x + nx, y + ny],
      [x - nx, y - ny],
    ] as const;
  });
  return [...orillas.map(([arriba]) => arriba), ...orillas.map(([, abajo]) => abajo).toReversed()];
};
/** Hoja de acanto con dos lóbulos por lado. `cae` es cuánto se inclina la punta. */
const acanto = (x: number, y: number, alto: number, cae: number): Trazo =>
  (
    [
      [-0.05, 0],
      [-0.2, 0.2],
      [-0.09, 0.32],
      [-0.23, 0.55],
      [-0.08, 0.64],
      [-0.12, 0.86],
      [0.02, 1],
      [0.12, 0.82],
      [0.07, 0.64],
      [0.23, 0.5],
      [0.09, 0.32],
      [0.2, 0.16],
      [0.05, 0],
    ] as const
  ).map(([lado, parte]) => [x + lado * alto ** 0.6 + cae * parte ** 2, y + parte * alto] as const);
/** La mitad derecha del follaje del frontón, dibujada a ojo de las fotos. La otra es su espejo. */
const FOLLAJE: readonly Trazo[] = [
  tallo(
    [
      [0.1, 0.12],
      [0.6, 0.08],
      [1.1, 0.26],
      [1.55, 0.36],
      [1.95, 0.2],
      [2.3, 0.14],
      [2.52, 0.34],
      [2.44, 0.6],
      [2.2, 0.62],
      [2.14, 0.44],
    ],
    0.17,
  ),
  tallo(
    [
      [0.6, 0.1],
      [0.22, 0.24],
      [0.1, 0.56],
      [0.24, 0.84],
      [0.48, 0.78],
      [0.46, 0.58],
    ],
    0.13,
  ),
  acanto(0.6, 0.06, 1.72, -0.18),
  acanto(1.18, 0.16, 1.2, 0.22),
  acanto(1.74, 0.16, 0.8, 0.36),
];
/** Cartela de la clave: escudo entre volutas. No se distingue qué trae pintado. */
const CARTELA: Trazo = [
  [-0.16, 0],
  [-0.3, 0.16],
  [-0.2, 0.42],
  [-0.4, 0.85],
  [-0.3, 1.2],
  [-0.14, 1.3],
  [-0.16, 1.62],
  [0, 1.72],
  [0.16, 1.62],
  [0.14, 1.3],
  [0.3, 1.2],
  [0.4, 0.85],
  [0.2, 0.42],
  [0.3, 0.16],
  [0.16, 0],
];

/** Frontón de medio punto rebajado, con la bóveda que sigue detrás, su follaje y la cartela en la clave. */
const fronton = (en: number, medio: number): readonly Detalle[] => {
  const alto = 2.35;
  const curva = (merma: number) => arcoDe(medio - merma, 14, alto - merma);
  const banda = (afuera: number, adentro: number): Trazo => [
    ...curva(afuera),
    ...curva(adentro).toReversed(),
  ];
  const abre = medio / 3.1;
  const alAncho = (trazo: Trazo, lado: 1 | -1): Trazo => {
    const puesto = trazo.map(([x, y]) => [x * abre * lado, y] as const);
    return lado === 1 ? puesto : puesto.toReversed();
  };
  return [
    { tipo: 'silueta', en: [en], base: TECHO, puntos: curva(0), vuelo: 0.06, fondo: 3.5 },
    {
      tipo: 'silueta',
      en: [en],
      base: TECHO,
      puntos: banda(-0.15, 0.2),
      vuelo: 0.36,
      fondo: 0,
      color: VERDE,
    },
    {
      tipo: 'silueta',
      en: [en],
      base: TECHO,
      puntos: banda(0.2, 0.34),
      vuelo: 0.16,
      fondo: 0,
      color: VERDE,
    },
    ...FOLLAJE.flatMap((trazo) =>
      ([1, -1] as const).map((lado) => plano([en], TECHO + 0.1, 0.12, alAncho(trazo, lado), VERDE)),
    ),
    {
      tipo: 'silueta',
      en: [en],
      base: TECHO + alto - 0.5,
      puntos: CARTELA,
      vuelo: 0.5,
      fondo: 0.05,
      color: VERDE,
    },
    plano([en], TECHO + alto + 0.35, 0.515, ovalo(0.24, 8), CREMA),
  ];
};

/** El frente de la calle 3 mira al norte: el oriente queda a la izquierda. */
const NORTE_MEDIO = (ESQUINA[0]?.[0] ?? 0) / 2 + LARGO / 2;
const alNorte = (...s: readonly number[]) => s.map((puesto) => NORTE_MEDIO - puesto);
const OCCIDENTE_MEDIO = (ESQUINA[3]?.[1] ?? 0) / 2 + HONDO / 2;
const alOccidente = (...t: readonly number[]) => t.map((puesto) => puesto - OCCIDENTE_MEDIO);

const [EJE_NORTE = 0, NORTE_ORIENTE = 0, NORTE_ESQUINA = 0] = alNorte(15.9, 28.6, 4.75);
const [EJE_OCCIDENTE = 0, OCCIDENTE_ESQUINA = 0, OCCIDENTE_SUR = 0] = alOccidente(
  22.9,
  4.85,
  41.65,
);

const MITAD_NORTE = (LARGO - 3.3) / 2;
const MITAD_OCCIDENTE = (HONDO - 3.3) / 2;
/** El centro del arco y sus vecinos, sin contar los pabellones. */
const ARCOS_NORTE = [NORTE_ORIENTE, EJE_NORTE - 3.6, EJE_NORTE, EJE_NORTE + 3.6, NORTE_ESQUINA];
const ARCOS_OCCIDENTE = [
  OCCIDENTE_ESQUINA,
  ...[-7.95, -4.77, -1.59, 1.59, 4.77, 7.95].map((puesto) => EJE_OCCIDENTE + puesto),
  OCCIDENTE_SUR,
];

const PATIO_NORTE = pareja(alNorte(10.1, 21.7));
const PATIO_OCCIDENTE = pareja(alOccidente(13, 32.8));

/** El remate de la caja escénica se ve por encima de los dos frentes: pasamanos, pedestales y balaustres planos. */
const remateDeLaCaja = (desde: number, hasta: number, retiro: number): readonly Detalle[] => [
  plano(repartir(desde, hasta, 0.5), CAJA_ALTA, -retiro, tabla(0.2, 0.75), CREMA),
  {
    tipo: 'adorno',
    en: [(desde + hasta) / 2],
    base: CAJA_ALTA + 0.75,
    separacion: -retiro,
    piezas: [
      {
        forma: 'caja',
        centro: [0, 0.07, -0.1],
        medidas: [hasta - desde, 0.14, 0.4],
        color: VERDE,
      },
    ],
  },
  {
    tipo: 'adorno',
    en: [desde, desde + (hasta - desde) / 3, hasta - (hasta - desde) / 3, hasta],
    base: CAJA_ALTA,
    separacion: -retiro,
    piezas: [{ forma: 'caja', centro: [0, 0.5, -0.1], medidas: [0.7, 1, 0.6], color: VERDE }],
  },
];

const calle3: readonly Detalle[] = [
  ZOCALO,
  arcos([NORTE_ORIENTE], 1.45, true),
  arcos(ARCOS_NORTE.slice(1)),
  ...llagas(0.46 - MITAD_NORTE, PATIO_NORTE[0] - 4.2, [NORTE_ORIENTE]),
  ...llagas(...PATIO_NORTE, ARCOS_NORTE.slice(1, 4)),
  ...rectas([NORTE_ORIENTE, EJE_NORTE - 4.35, EJE_NORTE + 4.35, NORTE_ESQUINA]),
  ...triple(EJE_NORTE),
  ...pilastras([EJE_NORTE - 2.95, EJE_NORTE + 2.95]),
  ...sillares(-MITAD_NORTE, 1),
  ...sillares(MITAD_NORTE, -1),
  ...dientes(...PATIO_NORTE),
  ...dientes(...pareja(alNorte(26.4, LARGO))),
  ...dientes(...pareja(alNorte(3.3, 5.4))),
  ...fronton(EJE_NORTE, 3.1),
  ...balaustrada(...pareja(alNorte(10.1, 12.6))),
  ...balaustrada(...pareja(alNorte(19.2, 21.7))),
  ...balaustrada(...pareja(alNorte(25.9, LARGO - 0.4))),
  ...balaustrada(...pareja(alNorte(3.6, 5.9))),
  pedestales(alNorte(LARGO - 0.2), 0.4),
  ...remateDeLaCaja(...pareja(alNorte(7, 25)), 12 - SALE),
];

const carrera7: readonly Detalle[] = [
  ZOCALO,
  arcos([OCCIDENTE_ESQUINA], 1.45, true),
  arcos(ARCOS_OCCIDENTE.slice(1)),
  ...llagas(...PATIO_OCCIDENTE, ARCOS_OCCIDENTE.slice(1, 7)),
  ...llagas(PATIO_OCCIDENTE[1] + 6.8, MITAD_OCCIDENTE - 0.46, [OCCIDENTE_SUR]),
  ...rectas([
    OCCIDENTE_ESQUINA,
    ...[-8.1, -4.3, 4.3, 8.1].map((puesto) => EJE_OCCIDENTE + puesto),
    OCCIDENTE_SUR,
  ]),
  ...triple(EJE_OCCIDENTE),
  ...pilastras([EJE_OCCIDENTE - 6.2, EJE_OCCIDENTE + 6.2]),
  ...sillares(-MITAD_OCCIDENTE, 1),
  ...sillares(MITAD_OCCIDENTE, -1),
  ...dientes(...PATIO_OCCIDENTE),
  ...dientes(...pareja(alOccidente(3.3, 5.7))),
  ...dientes(...pareja(alOccidente(40.1, HONDO))),
  ...fronton(EJE_OCCIDENTE, 3.6),
  ...balaustrada(...pareja(alOccidente(3.6, 6.2))),
  ...balaustrada(...pareja(alOccidente(13, 16.5))),
  ...antepechoCiego(...pareja(alOccidente(16.5, 19.2))),
  ...antepechoCiego(...pareja(alOccidente(26.6, 29.3))),
  ...balaustrada(...pareja(alOccidente(29.3, 32.8))),
  ...balaustrada(...pareja(alOccidente(39.6, HONDO - 0.4))),
  pedestales(alOccidente(16.5, 29.3, HONDO - 0.2), 0.4),
  ...remateDeLaCaja(...pareja(alOccidente(12, 36)), 7 - SALE),
];

const COLORES = { muro: CREMA, piedra: CREMA, carpinteria: VIDRIO, hierro: REJA } as const;

/** Pabellón saliente: columnas a los lados, uno o dos ejes de arcos y dos musas arriba. */
const pabellon = (
  contorno: Planta,
  mira: 'norte' | 'occidente',
  ancho: number,
  ejes: readonly number[],
  musas: readonly [Musa, Musa],
): Cuerpo => {
  const orilla = ancho / 2 - 0.42;
  return {
    contorno: lote(contorno),
    desde: 0.01,
    altura: TECHO,
    techo: 'plano',
    colores: COLORES,
    frentes: [
      {
        mira,
        pisos: [],
        detalles: [
          ZOCALO,
          arcos(ejes),
          ...llagas(-ancho / 2, ancho / 2, ejes),
          ...enElPisoAlto(ejes, 1.25, 3.35, 'arco'),
          baranda(ejes, 1.6),
          columnas([-orilla, orilla]),
          ...dientes(-ancho / 2 - 0.2, ancho / 2 + 0.2),
          ...balaustrada(0.37 - orilla, orilla - 0.37),
          pedestales([-orilla, orilla]),
          ...musas.map((cual, i) =>
            musa(i === 0 ? -orilla : orilla, TECHO + 1.07, RECOGIDA - 0.05, cual),
          ),
        ],
      },
    ],
  };
};

const [NORTE_1, NORTE_2] = AL_NORTE;
const [OCCIDENTE_1, OCCIDENTE_2] = AL_OCCIDENTE;
const haciaLaCalle3 = ([desde, hasta]: readonly [number, number]): Planta => [
  [desde, 0],
  [hasta, 0],
  [hasta, 1.5],
  [desde, 1.5],
];
const haciaLaCarrera7 = ([desde, hasta]: readonly [number, number]): Planta => [
  [0, desde],
  [1.5, desde],
  [1.5, hasta],
  [0, hasta],
];

/** Pasa la curva al frente del paño del medio: a lo largo, hacia la derecha de quien mira, y hacia la calle. */
const enElPano = CURVA.map(([s, t]) => {
  const [a, b] = [s - 1.55, t - 1.55];
  return [(b - a) / Math.SQRT2, -(a + b) / Math.SQRT2] as const;
});
/** Caja que sigue un pedazo de la curva, entre dos distancias a ella. */
const enCurva = (
  i: number,
  [desde, hasta]: readonly [number, number],
  [adentro, afuera]: readonly [number, number],
  [abajo, arriba]: readonly [number, number],
): Pieza => {
  const [[x0, z0], [x1, z1]] = [enElPano[i] ?? [0, 0], enElPano[i + 1] ?? [0, 0]];
  const largo = Math.hypot(x1 - x0, z1 - z0);
  const [ux, uz] = [(x1 - x0) / largo, (z1 - z0) / largo];
  const esquina = (parte: number, lejos: number, y: number) =>
    [x0 + (x1 - x0) * parte - uz * lejos, y, z0 + (z1 - z0) * parte + ux * lejos] as const;
  return {
    forma: 'casco',
    cortes: [abajo, arriba].map((y) => [
      esquina(desde, adentro, y),
      esquina(hasta, adentro, y),
      esquina(hasta, afuera, y),
      esquina(desde, afuera, y),
    ]),
    color: VERDE,
  };
};
const PANOS = Array.from({ length: CURVA.length - 1 }, (_, i) => i);
/** La cornisa y la balaustrada en curva. Los pedestales tapan los dos empalmes. */
const vueltaDeLaEsquina: Detalle = {
  tipo: 'adorno',
  en: [0],
  base: 0,
  piezas: [
    ...PANOS.flatMap((i): Pieza[] => {
      const [[x0, z0], [x1, z1]] = [enElPano[i] ?? [0, 0], enElPano[i + 1] ?? [0, 0]];
      const largo = Math.hypot(x1 - x0, z1 - z0);
      const [nx, nz] = [(z1 - z0) / largo, -(x1 - x0) / largo];
      const pie = [(x0 + x1) / 2 + nx * -RECOGIDA, TECHO, (z0 + z1) / 2 + nz * -RECOGIDA] as const;
      return [
        enCurva(i, [0, 1], [RECOGIDA - 0.18, RECOGIDA + 0.18], [TECHO + 0.8, TECHO + 0.96]),
        enCurva(i, [0.4, 0.6], [0.2, 0.46], [CORNISA - 0.1, CORNISA]),
        ...[0.05, 0.38, 0.7].map(
          (desde): Pieza => ({
            forma: 'lamina',
            filas: [CORNISA - 0.17, CORNISA - 0.07].map((y) =>
              [desde, desde + 0.2].map(
                (parte) =>
                  [
                    x0 + (x1 - x0) * parte + nx * 0.215,
                    y,
                    z0 + (z1 - z0) * parte + nz * 0.215,
                  ] as const,
              ),
            ),
            color: VERDE_HONDO,
          }),
        ),
        { ...BALAUSTRE, pie } as Pieza,
      ];
    }),
    ...[0, PANOS.length].map((i): Pieza => {
      const [x, z] = enElPano[i] ?? [0, 0];
      return {
        forma: 'torno',
        pie: [x, TECHO, z - 0.25],
        perfil: [
          [0.34, 0],
          [0.34, 0.94],
          [0.44, 1.05],
          [0, 1.06],
        ],
        lados: 4,
        color: CREMA,
      };
    }),
  ],
};

/** El paño del medio de la esquina: puerta grande y, arriba, una ventana con su ojo. */
const esquina: Cuerpo = {
  contorno: asomar(lote([...ESQUINA, [3.3, 3.3]])),
  altura: TECHO,
  techo: 'plano',
  colores: COLORES,
  frentes: [
    {
      mira: 'norte',
      pisos: [],
      detalles: [arcos([0], 1.6, true), ...rectas([0], REJA), vueltaDeLaEsquina],
    },
  ],
};

/** La caja del escenario, más alta y retirada de las dos calles. Su tamaño es estimado. */
const CAJA: Planta = [
  [7, 12],
  [25, 12],
  [25, 36],
  [7, 36],
];
const cajaEscenica: readonly Cuerpo[] = [
  {
    contorno: lote(CAJA),
    desde: TECHO,
    altura: CAJA_ALTA,
    techo: 'plano',
    colores: COLORES,
    frentes: [],
  },
  {
    contorno: asomar(lote(CAJA), 0.3),
    desde: CAJA_ALTA - 0.45,
    altura: CAJA_ALTA - 0.05,
    techo: 'plano',
    colores: { muro: VERDE },
    frentes: [],
  },
];

export const teatro: Receta = {
  altura: TECHO,
  contorno: lote([[LARGO, SALE], ...ESQUINA, [SALE, HONDO], [LARGO, HONDO]]),
  fachada: {
    techo: 'plano',
    colores: COLORES,
    desgaste: 0.6,
    frentes: [
      { mira: 'norte', pisos: [], detalles: calle3 },
      { mira: 'occidente', pisos: [], detalles: carrera7 },
    ],
    cuerpos: [
      esquina,
      pabellon(haciaLaCalle3(NORTE_1), 'norte', 4.2, [0], [MUSAS.clio, MUSAS.terpsicore]),
      pabellon(haciaLaCalle3(NORTE_2), 'norte', 4.2, [0], [MUSAS.polimnia, MUSAS.euterpe]),
      pabellon(
        haciaLaCarrera7(OCCIDENTE_1),
        'occidente',
        6.8,
        [-1.45, 1.45],
        [MUSAS.melpomene, MUSAS.coronada],
      ),
      pabellon(
        haciaLaCarrera7(OCCIDENTE_2),
        'occidente',
        6.8,
        [-1.45, 1.45],
        [MUSAS.urania, MUSAS.delSur],
      ),
      moldura(PISO_ALTO - 0.4, PISO_ALTO - 0.2, 0.12),
      moldura(PISO_ALTO - 0.2, PISO_ALTO, 0.28),
      moldura(CORNISA - 0.75, CORNISA - 0.6, 0.12),
      moldura(CORNISA - 0.2, CORNISA, 0.2),
      moldura(CORNISA, TECHO - 0.05, 0.5),
      ...cajaEscenica,
    ],
  },
};

function pareja([a = 0, b = 0]: readonly number[]): readonly [number, number] {
  return [Math.min(a, b), Math.max(a, b)];
}
