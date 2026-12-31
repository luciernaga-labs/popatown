import type { Medida, Modelo, Pieza } from '@popatown/core';

/**
 * Bancas y faroles del Parque Caldas, según fotos de 2012 a 2022. Todas las medidas son estimadas
 * comparando con personas, con un margen de 15 %.
 */
const caja = (centro: Medida, medidas: Medida, color: number): Pieza => ({
  forma: 'caja',
  centro,
  medidas,
  color,
});
/** Reparte `cantidad` puntos a la misma distancia, centrados en cero. */
const repartir = (cantidad: number, paso: number) =>
  Array.from({ length: cantidad }, (_, i) => (i - (cantidad - 1) / 2) * paso);

const MADERA = [0x6b3a30, 0x7a4636, 0x723f33];
const madera = (i: number) => MADERA[(i * 7) % 3] ?? 0x6b3a30;
const LARGO = 5.6;
/** El asiento va en tres tramos que se quiebran 2,5° a un lado y al otro. */
const quiebre = (x: number) => {
  const tramo = LARGO / 3;
  const parte = (x + LARGO / 2) % tramo;
  const subiendo = Math.floor((x + LARGO / 2) / tramo) !== 1;
  return ((subiendo ? parte : tramo - parte) - tramo / 2) * Math.tan((2.5 * Math.PI) / 180);
};
const baseDePlaza: Pieza = {
  forma: 'caja',
  centro: [0, 0.2, 0],
  medidas: [4.7, 0.4, 0.62],
  tapa: [4.7, 0.44],
  color: 0x2e2f28,
};
/** Corrido hacia una punta: se usa por los dos lados. */
const respaldoDePlaza: Pieza = {
  forma: 'caja',
  centro: [0.9, 0.66, 0],
  medidas: [1.7, 0.42, 0.36],
  tapa: [1.7, 0.16],
  color: 0x6b3a30,
};

const bancaDePlaza: Modelo = {
  piezas: [
    baseDePlaza,
    ...[-1, 1].map((lado) => caja([2.36 * lado, 0.17, 0], [0.04, 0.33, 0.54], 0x9a9890)),
    ...[-1, 1].flatMap((lado) =>
      repartir(20, 0.22).map((x): Pieza => {
        const fila = (y: number, z: number): Medida[] => [
          [x - 0.015, y, z * lado],
          [x + 0.015, y, z * lado],
        ];
        return {
          forma: 'lamina',
          filas: [fila(0.06, 0.3), fila(0.28, 0.251)],
          color: 0x15160f,
        };
      }),
    ),
    ...repartir(46, LARGO / 46).map((x, i) =>
      caja([x, 0.425, quiebre(x)], [0.115, 0.05, 1.2], madera(i)),
    ),
    ...[-1, 1].flatMap((lado) =>
      repartir(3, LARGO / 3).map((x): Pieza => {
        const punta = (corrido: number) =>
          [[x + corrido, 0.36, 0.5 * lado + quiebre(x + corrido)], 0.05] as const;
        return {
          forma: 'tubo',
          puntos: [punta(-0.92), punta(0.92)],
          lados: 4,
          color: 0x8a4a2c,
        };
      }),
    ),
    respaldoDePlaza,
  ],
  lejos: [
    {
      desde: 15,
      piezas: [baseDePlaza, caja([0, 0.425, 0], [LARGO, 0.05, 1.2], 0x723f33), respaldoDePlaza],
    },
    {
      desde: 60,
      piezas: [caja([0, 0.225, 0], [5.4, 0.45, 0.9], 0x5f372d), respaldoDePlaza],
    },
  ],
  solidos: repartir(5, 1.1).map((x) => ({ en: [x, 0], radio: 0.8 })),
  asientos: [-2.2, -1.5, 0.55, 1.25].map((x) => [x, 0.45, 0.32]),
};

const TABLILLA = [0x22352f, 0x2b4038];
const HIERRO = 0x1d1d1f;
/** El espaldar se echa hacia atrás 15°. */
const respaldoEn = (y: number) => -0.2 - (y - 0.45) * Math.tan((15 * Math.PI) / 180);
const tubo = (
  x: number,
  puntos: readonly (readonly [y: number, z: number])[],
  radio: number,
  lados: number,
): Pieza => ({
  forma: 'tubo',
  puntos: puntos.map(([y, z]) => [[x, y, z], radio]),
  lados,
  color: HIERRO,
});
/** Una espiral de lado: da vueltas alrededor de un punto mientras se cierra. */
const voluta = (
  [y, z]: readonly [number, number],
  radio: number,
  desde: number,
  vueltas: number,
  pasos: number,
) =>
  Array.from({ length: pasos + 1 }, (_, i) => {
    const angulo = desde + (i / pasos) * vueltas * Math.PI * 2;
    const r = radio * (1 - (0.6 * i) / pasos);
    return [y + Math.sin(angulo) * r, z + Math.cos(angulo) * r] as const;
  });
const tablillas = [
  ...repartir(6, 0.068).map((corrido, i) =>
    caja(
      [0, 0.65 + corrido, respaldoEn(0.65 + corrido)],
      [1.6, i === 5 ? 0.065 : 0.055, 0.025],
      TABLILLA[i % 2] ?? HIERRO,
    ),
  ),
  ...repartir(5, 0.092).map((z, i) =>
    caja([0, 0.42 + Math.abs(z) * 0.08, z + 0.02], [1.6, 0.03, 0.07], TABLILLA[i % 2] ?? HIERRO),
  ),
];

const bancaDeHierro: Modelo = {
  piezas: [
    ...tablillas,
    ...[-0.72, 0.72].flatMap((x) => [
      tubo(
        x,
        [
          [0, -0.3],
          [0.12, -0.25],
          [0.26, -0.21],
          [0.4, -0.21],
          [0.5, -0.235],
          [0.62, -0.267],
          [0.74, -0.3],
          [0.85, -0.33],
          [0.88, -0.36],
        ],
        0.02,
        6,
      ),
      tubo(
        x,
        [
          [0.41, 0.2],
          [0.34, 0.23],
          [0.24, 0.21],
          [0.13, 0.22],
          [0.05, 0.26],
          [0, 0.3],
        ],
        0.02,
        6,
      ),
      // El brazo sale del espaldar y se enrolla adelante.
      tubo(
        x,
        [[0.62, -0.26], [0.65, -0.1], [0.65, 0.08], ...voluta([0.57, 0.17], 0.08, 2, -1.3, 10)],
        0.018,
        5,
      ),
      tubo(x, voluta([0.3, 0.02], 0.1, 1.5, 1.2, 8), 0.014, 5),
      tubo(
        x,
        [
          [0.4, -0.21],
          [0.4, 0.21],
        ],
        0.018,
        4,
      ),
    ]),
    {
      forma: 'tubo',
      puntos: [
        [[-0.72, 0.2, -0.22], 0.012],
        [[0.72, 0.2, -0.22], 0.012],
      ],
      lados: 6,
      color: HIERRO,
    },
  ],
  lejos: [
    {
      desde: 15,
      piezas: [
        caja([0, 0.43, 0.02], [1.6, 0.03, 0.44], 0x263a33),
        ...[0.53, 0.65, 0.77].map((y, i) =>
          caja([0, y, respaldoEn(y)], [1.6, 0.085, 0.025], TABLILLA[i % 2] ?? HIERRO),
        ),
        ...[-0.72, 0.72].flatMap((x) => [
          tubo(
            x,
            [
              [0, -0.3],
              [0.4, -0.21],
              [0.88, -0.34],
            ],
            0.025,
            3,
          ),
          tubo(
            x,
            [
              [0, 0.3],
              [0.24, 0.21],
              [0.48, 0.21],
              [0.64, 0.17],
              [0.64, -0.26],
            ],
            0.025,
            3,
          ),
        ]),
      ],
    },
    {
      desde: 60,
      piezas: [
        caja([0, 0.43, 0.02], [1.6, 0.04, 0.44], 0x263a33),
        caja([0, 0.66, -0.25], [1.6, 0.34, 0.04], 0x263a33),
      ],
    },
  ],
  solidos: [-0.5, 0.5].map((x) => ({ en: [x, 0], radio: 0.45 })),
  asientos: [-0.42, 0.42].map((x) => [x, 0.45, -0.09]),
};

type Perfil = readonly (readonly [radio: number, y: number])[];
const COLUMNA: Perfil = [
  [0.24, 0],
  [0.24, 0.1],
  [0.21, 0.14],
  [0.22, 0.45],
  [0.17, 0.62],
  [0.14, 0.66],
  [0.14, 0.86],
  [0.12, 0.9],
  [0.105, 1],
  [0.075, 3.42],
  [0.1, 3.46],
  [0.085, 3.52],
  [0.14, 3.68],
  [0.14, 3.74],
];
const BELLOTA: Perfil = [
  [0.1, 3.74],
  [0.17, 3.82],
  [0.21, 3.95],
  [0.22, 4.05],
  [0.2, 4.16],
  [0.14, 4.25],
  [0.07, 4.3],
  [0.03, 4.34],
  [0, 4.38],
];
const ESFERA: Perfil = Array.from({ length: 9 }, (_, i) => {
  const angulo = (i / 8 - 0.5) * Math.PI;
  return [0.21 * Math.cos(angulo), 3.94 + 0.21 * Math.sin(angulo)];
});

const farol = (globo: Perfil, centroDelGlobo: number): Modelo => {
  const torno = (perfil: Perfil, lados: number, color: number): Pieza => ({
    forma: 'torno',
    pie: [0, 0, 0],
    perfil,
    lados,
    color,
  });
  const partes = (columna: Perfil, bola: Perfil, lados: number) => [
    torno(columna, lados, 0x1f2a28),
    torno(bola, lados, 0xe8e8e2),
  ];
  const alternos = (perfil: Perfil) => perfil.filter((_, i) => i % 2 === 0);
  return {
    piezas: partes(COLUMNA, globo, 12),
    lejos: [
      {
        desde: 15,
        piezas: partes(
          COLUMNA.filter((_, i) => [0, 3, 5, 8, 9, 12].includes(i)),
          alternos(globo),
          8,
        ),
      },
      {
        desde: 60,
        piezas: partes(
          [
            [0.17, 0],
            [0.08, 3.74],
          ],
          globo.filter((_, i) => i % 4 === 0),
          5,
        ),
      },
    ],
    solidos: [{ en: [0, 0], radio: 0.24 }],
    focos: [
      {
        grupo: 'parque',
        radio: 22,
        fuerza: 0.8,
        lampara: { altura: centroDelGlobo, radio: 0.22 },
      },
    ],
  };
};

/**
 * La farola alta de la calle, según fotos del 29-dic-2026: poste gris delgado, brazo que baja un
 * poco y vuelve a subir, y cabeza aplanada. El frente es hacia donde va el brazo.
 */
const BRAZO = 1.55;
const POSTE = 0x5b5f62;
const CABEZA = 0x44484a;
/** Los puntos del brazo, del poste a la cabeza. */
const CURVA: readonly Medida[] = [
  [0, 8.42, 0],
  [0, 8.4, 0.4],
  [0, 8.5, 0.8],
  [0, 8.68, 1.15],
];
/** De lejos el brazo pierde curva, pero sigue pegado al poste. */
const sinPuntos = (...cuales: number[]) => CURVA.filter((_, i) => !cuales.includes(i));
const farolaDeCalle = (lados: number, curva: readonly Medida[], vidrio: boolean): Pieza[] => [
  {
    forma: 'torno',
    pie: [0, 0, 0],
    perfil: [
      [0.13, 0],
      [0.13, 0.12],
      [0.08, 0.16],
      [0.055, 8.5],
      [0, 8.5],
    ],
    lados,
    color: POSTE,
  },
  { forma: 'tubo', puntos: curva.map((en) => [en, 0.05]), lados: 4, color: CABEZA },
  {
    forma: 'torno',
    pie: [0, 8.6, BRAZO],
    perfil: [
      [0.4, 0],
      [0.4, 0.05],
      [0.26, 0.16],
      [0, 0.2],
    ],
    lados: lados * 2,
    color: CABEZA,
  },
  // El vidrio mira al piso: su perfil va de adentro hacia afuera.
  ...(vidrio
    ? [
        {
          forma: 'torno' as const,
          pie: [0, 8.6, BRAZO] as const,
          perfil: [
            [0, -0.04],
            [0.4, 0],
          ] as const,
          lados: lados * 2,
          color: 0xc9cdcb,
        },
      ]
    : []),
];

/**
 * Diez luces redondas entre las losas. Hay una fila en el andén y otra en la calzada, corridas medio
 * paso. Medidas en fotos del 29-dic-2026: 10 cm de ancho y una cada 0,9 m, con un margen de 10 %.
 */
const PASO_DE_LUZ = 0.9;
const LUCES_POR_FILA = 10;
const filaDeLuces = (lados: number): Pieza[] =>
  repartir(LUCES_POR_FILA, PASO_DE_LUZ).map((x) => ({
    forma: 'torno',
    pie: [x, 0, 0],
    // A un centímetro del piso, para que de lejos no se mezcle con él.
    perfil: [
      [0.05, 0.01],
      [0, 0.01],
    ],
    lados,
    color: 0xd6d8d4,
  }));

/** Cuerpo de plástico colgado de un poste, según dos fotos del 29-dic-2026. */
const canecaDePoste: readonly Pieza[] = [
  {
    forma: 'caja',
    centro: [0, 0.75, 0],
    medidas: [0.36, 0.8, 0.26],
    tapa: [0.43, 0.32],
    color: 0x3a3c3d,
  },
  {
    forma: 'caja',
    centro: [0, 1.18, 0],
    medidas: [0.43, 0.07, 0.32],
    tapa: [0.36, 0.2],
    color: 0x4a4d4e,
  },
];
const posteDeCaneca = (lados: number): Pieza => ({
  forma: 'torno',
  pie: [0, 0, 0],
  perfil: [
    [0.035, 0],
    [0.035, 0.36],
  ],
  lados,
  color: 0x9fa2a3,
});

/**
 * Cinco «U» de tubo al revés sobre un riel. Las medidas son de la ficha, que las vio en 2016; en las
 * fotos de 2026 las tapan las bicicletas.
 */
const TUBO = 0xb9bcbe;
const LUGARES = repartir(5, 0.75);
const arco = (x: number, lados: number): Pieza => ({
  forma: 'tubo',
  puntos: (
    [
      [0, -0.37],
      [0.62, -0.37],
      [0.8, -0.2],
      [0.8, 0.2],
      [0.62, 0.37],
      [0, 0.37],
    ] as const
  ).map(([y, z]) => [[x, y, z], 0.024]),
  lados,
  color: TUBO,
});
const bicicletero = (lados: number): Pieza[] => [
  ...LUGARES.map((x) => arco(x, lados)),
  ...[-1, 1].map((lado) => caja([0, 0.02, 0.37 * lado], [3.1, 0.04, 0.05], TUBO)),
];

export const mobiliario = {
  'banca-plaza': bancaDePlaza,
  'banca-hierro': bancaDeHierro,
  'farol-bellota': farol(BELLOTA, 4.05),
  'farol-esfera': farol(ESFERA, 3.94),
  'farola-calle': {
    piezas: farolaDeCalle(8, CURVA, true),
    lejos: [
      { desde: 20, piezas: farolaDeCalle(5, sinPuntos(1), true) },
      { desde: 60, piezas: farolaDeCalle(3, sinPuntos(1, 2), false) },
    ],
    solidos: [{ en: [0, 0], radio: 0.15 }],
    // La fuerza y el alcance son estimados.
    focos: [
      {
        grupo: 'calle',
        en: [0, BRAZO],
        radio: 26,
        fuerza: 0.85,
        lampara: { altura: 8.52, radio: 0.16 },
      },
    ],
  },
  caneca: {
    piezas: [
      ...canecaDePoste,
      // La boca, por los dos lados.
      ...[-1, 1].map((lado) => caja([0, 1.06, 0.155 * lado], [0.34, 0.09, 0.02], 0x0d0e0e)),
      posteDeCaneca(8),
    ],
    lejos: [{ desde: 15, piezas: [...canecaDePoste, posteDeCaneca(3)] }],
    solidos: [{ en: [0, 0], radio: 0.24 }],
  },
  bicicletero: {
    piezas: bicicletero(6),
    lejos: [{ desde: 15, piezas: bicicletero(3) }],
    solidos: LUGARES.map((x) => ({ en: [x, 0], radio: 0.4 })),
  },
  'luces-de-piso': {
    piezas: filaDeLuces(10),
    lejos: [{ desde: 12, piezas: filaDeLuces(4) }],
    // Estimado: una foto nocturna sin fecha muestra una prendida, en blanco frío. No se sabe si prenden todas.
    brillo: 0.35,
  },
} satisfies Record<string, Modelo>;
