import type { Coordenada, Cuerpo, Detalle, Pieza } from '@popatown/core';
import { asomar, sobreLaCalle } from './calle-4.ts';
import type { Receta } from './receta.ts';

// Teatro Municipal Guillermo León Valencia, en la calle 3 con carrera 7. Se miró en siete fotos de Bernard Gagnon
// (19-01-2020) y en las de alejo1595 (8-08-2016) y kaxtillo (23-09-2016). La cantidad y el orden de los vanos se
// contaron. Las alturas salen de una baranda de 1 m, con ±10 %; los anchos van en proporción al contorno del mapa.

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
/** De la calle 3, contados hacia el oriente, y de la carrera 7, hacia el sur. */
const AL_NORTE = [
  [5.9, 10.1],
  [21.7, 25.9],
] as const;
const AL_OCCIDENTE = [
  [6.2, 13],
  [32.8, 39.6],
] as const;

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
  ...ESQUINA,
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

/** Barrotillos blancos: uno a lo alto y uno a lo ancho. */
const cruceta = (base: number, ancho: number, alto: number): Detalle => {
  const barra = (ladoX: number, desde: number, hasta: number): Pieza => ({
    forma: 'lamina',
    filas: [desde, hasta].map((y) => [
      [-ladoX, y, 0],
      [ladoX, y, 0],
    ]),
    color: YESO,
  });
  return {
    tipo: 'adorno',
    en: [0],
    base,
    separacion: 0.03,
    piezas: [barra(0.04, 0, alto), barra(ancho / 2, alto * 0.66, alto * 0.66 + 0.08)],
  };
};

/** Arco de la calle, con marco verde ancho y reja negra. */
const arcos = (en: readonly number[], ancho = 1.45): Detalle => ({
  tipo: 'vano',
  en,
  ancho,
  base: 0,
  alto: 3.45,
  forma: 'arco',
  fondo: 0.3,
  marco: { ancho: 0.3, color: VERDE },
  color: REJA,
});

const enElPisoAlto = (
  en: readonly number[],
  ancho: number,
  alto: number,
  forma: 'arco' | 'recto',
): Detalle => ({
  tipo: 'vano',
  en,
  ancho,
  base: PISO_ALTO + 0.15,
  alto,
  forma,
  fondo: 0.25,
  marco: { ancho: 0.22, color: VERDE },
  color: VIDRIO,
  dentro: [cruceta(PISO_ALTO + 0.15, ancho, alto)],
});

const baranda = (en: readonly number[], ancho: number): Detalle => ({
  tipo: 'baranda',
  en,
  ancho,
  base: PISO_ALTO + 0.15,
  alto: 0.95,
  material: 'hierro',
  vuelo: 0,
  cantidad: Math.round(ancho / 0.35),
});

/** Ventana recta con su cornisita. Las que llevan ojo tienen un óvalo encima. */
const rectas = (en: readonly number[]): readonly Detalle[] => [
  enElPisoAlto(en, 1.15, 2.5, 'recto'),
  {
    tipo: 'relieve',
    en,
    ancho: 1.95,
    base: PISO_ALTO + 2.9,
    alto: 0.14,
    vuelo: 0.22,
    color: VERDE,
  },
  baranda(en, 1.5),
];
const ovalo = (radio: number, puntas: number) =>
  Array.from({ length: puntas }, (_, i) => {
    const giro = (-(i + 0.5) * Math.PI * 2) / puntas;
    return [radio * 1.15 * Math.cos(giro), radio * Math.sin(giro)] as const;
  });
const ojos = (en: readonly number[]): readonly Detalle[] => {
  const base = PISO_ALTO + 3.75;
  return [
    { tipo: 'silueta', en, base, puntos: ovalo(0.48, 8), vuelo: 0.1, fondo: 0, color: VERDE },
    { tipo: 'silueta', en, base, puntos: ovalo(0.31, 6), vuelo: 0.12, color: REJA },
  ];
};

/** Un arco entre dos huecos rectos, con un balcón largo. */
const triple = (en: number): readonly Detalle[] => [
  enElPisoAlto([en], 1.35, 3.35, 'arco'),
  enElPisoAlto([en - 1.5, en + 1.5], 0.8, 2.55, 'recto'),
  { ...baranda([en], 4.6), vuelo: 0.3 } as Detalle,
];

const pilastras = (en: readonly number[], ancho = 0.5): Detalle => ({
  tipo: 'relieve',
  en,
  ancho,
  base: PISO_ALTO,
  alto: CORNISA - PISO_ALTO,
  vuelo: 0.12,
  color: VERDE,
});

/** Columna corintia pegada al pabellón, sin las estrías ni las hojas. */
const columnas = (en: readonly number[]): Detalle => ({
  tipo: 'adorno',
  en,
  base: PISO_ALTO,
  separacion: 0.12,
  piezas: [
    {
      forma: 'torno',
      pie: [0, 0, 0],
      perfil: [
        [0.4, 0],
        [0.4, 0.3],
        [0.27, 0.42],
        [0.23, 4],
        [0.42, 4.65],
      ],
      lados: 6,
      color: VERDE,
    },
  ],
});

/** Sillares que se turnan, uno largo y uno corto. */
const sillares = (en: number, hacia: 1 | -1, largo: number): readonly Detalle[] =>
  [0, 1, 2, 3].map((i) => {
    const ancho = largo * (i % 2 === 0 ? 1 : 0.65);
    return {
      tipo: 'relieve',
      en: [en + (hacia * ancho) / 2],
      ancho,
      base: 0.98 + i * 0.86,
      alto: 0.8,
      vuelo: 0.07,
      color: VERDE,
    };
  });

const ZOCALO: Detalle = { tipo: 'relieve', base: 0, alto: 0.95, vuelo: 0.08, color: VERDE };

/** Antepecho de balaustres sobre el borde del muro, con un pedestal en cada punta. */
const balaustrada = (desde: number, hasta: number): readonly Detalle[] => {
  const [medio, ancho] = [(desde + hasta) / 2, Math.abs(hasta - desde)];
  return [
    {
      tipo: 'baranda',
      en: [medio],
      ancho,
      base: TECHO,
      alto: 0.85,
      material: 'balaustres',
      vuelo: 0,
      cantidad: Math.round(ancho / 0.55),
    },
  ];
};
const pedestales = (en: readonly number[]): Detalle => ({
  tipo: 'adorno',
  en,
  base: TECHO,
  separacion: -0.25,
  piezas: [
    { forma: 'caja', centro: [0, 0.48, 0], medidas: [0.75, 0.96, 0.6], color: CREMA },
    { forma: 'caja', centro: [0, 1, 0], medidas: [0.9, 0.12, 0.72], color: VERDE },
  ],
});

type Musa = 'de pie' | 'sentada' | 'bailando';
/** Musa de túnica, sin rasgos. `brazo` es el que lleva en alto. */
const musa = (en: number, pose: Musa, brazo: 1 | -1): Detalle => {
  const sentada = pose === 'sentada';
  const alza = sentada ? -0.55 : 0;
  const inclina = pose === 'bailando' ? brazo * -0.25 : 0;
  return {
    tipo: 'adorno',
    en: [en],
    base: TECHO + 1.06,
    separacion: -0.25,
    piezas: [
      {
        forma: 'tubo',
        puntos: [
          [[inclina, 0, 0], 0.33],
          [[inclina / 2, 0.85 + alza, 0], 0.24],
          [[0, 1.35 + alza, 0], 0.27],
          [[0, 1.55 + alza, 0], 0.08],
          [[0, 1.72 + alza, 0], 0.14],
          [[0, 1.9 + alza, 0], 0.05],
        ],
        lados: 5,
        color: YESO,
      },
      {
        forma: 'tubo',
        puntos: [
          [[brazo * 0.2, 1.42 + alza, 0], 0.09],
          [[brazo * 0.55, 1.5 + alza, 0.1], 0.07],
          [[brazo * 0.72, 1.9 + alza, 0.05], 0.04],
        ],
        lados: 3,
        color: YESO,
      },
      ...(sentada
        ? [
            {
              forma: 'caja',
              centro: [0, 0.32, 0.2],
              medidas: [0.62, 0.64, 0.75],
              tapa: [0.55, 0.6],
              color: YESO,
            } satisfies Pieza,
          ]
        : []),
    ],
  };
};

/** Frontón de medio punto rebajado, con la bóveda que sigue detrás, un escudo y su remate. */
const fronton = (en: number, medio: number): readonly Detalle[] => {
  const alto = 2.35;
  const curva = (radioX: number, radioY: number) =>
    Array.from({ length: 11 }, (_, i) => {
      const giro = Math.PI - (Math.PI * i) / 10;
      return [radioX * Math.cos(giro), radioY * Math.sin(giro)] as const;
    });
  return [
    {
      tipo: 'silueta',
      en: [en],
      base: TECHO,
      puntos: curva(medio, alto),
      vuelo: 0.06,
      fondo: 3.5,
    },
    {
      tipo: 'silueta',
      en: [en],
      base: TECHO,
      puntos: [...curva(medio + 0.15, alto + 0.15), ...curva(medio - 0.3, alto - 0.3).toReversed()],
      vuelo: 0.3,
      fondo: 0,
      color: VERDE,
    },
    {
      tipo: 'silueta',
      en: [en],
      base: TECHO + 0.35,
      puntos: [
        [-1.7, 0],
        [-0.85, 0.75],
        [-0.45, 1.35],
        [0.45, 1.35],
        [0.85, 0.75],
        [1.7, 0],
      ],
      vuelo: 0.16,
      fondo: 0,
      color: YESO,
    },
    {
      tipo: 'torneado',
      en: [en],
      base: TECHO + alto,
      separacion: 0,
      perfil: [
        [0.4, 0],
        [0.2, 0.5],
        [0.3, 0.8],
        [0, 1.15],
      ],
      color: YESO,
    },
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

const calle3: readonly Detalle[] = [
  ZOCALO,
  arcos([NORTE_ORIENTE, EJE_NORTE - 3.6, EJE_NORTE, EJE_NORTE + 3.6, NORTE_ESQUINA]),
  ...rectas([NORTE_ORIENTE, EJE_NORTE - 4.35, EJE_NORTE + 4.35, NORTE_ESQUINA]),
  ...ojos([NORTE_ORIENTE, NORTE_ESQUINA]),
  ...triple(EJE_NORTE),
  pilastras([EJE_NORTE - 2.95, EJE_NORTE + 2.95]),
  ...sillares(-(LARGO - (ESQUINA[0]?.[0] ?? 0)) / 2, 1, 0.95),
  ...sillares((LARGO - (ESQUINA[0]?.[0] ?? 0)) / 2, -1, 0.4),
  ...fronton(EJE_NORTE, 3.1),
  ...balaustrada(...pareja(alNorte(10.1, 12.8))),
  ...balaustrada(...pareja(alNorte(19, 21.7))),
  ...balaustrada(...pareja(alNorte(25.9, LARGO))),
  ...balaustrada(...pareja(alNorte(3.3, 5.9))),
];

const carrera7: readonly Detalle[] = [
  ZOCALO,
  arcos([
    OCCIDENTE_ESQUINA,
    ...[-7.95, -4.77, -1.59, 1.59, 4.77, 7.95].map((puesto) => EJE_OCCIDENTE + puesto),
    OCCIDENTE_SUR,
  ]),
  ...rectas([
    OCCIDENTE_ESQUINA,
    ...[-8.1, -4.3, 4.3, 8.1].map((puesto) => EJE_OCCIDENTE + puesto),
    OCCIDENTE_SUR,
  ]),
  ...ojos([OCCIDENTE_ESQUINA, EJE_OCCIDENTE - 8.1, EJE_OCCIDENTE + 8.1]),
  ...triple(EJE_OCCIDENTE),
  pilastras([EJE_OCCIDENTE - 6.2, EJE_OCCIDENTE + 6.2]),
  ...sillares(-(HONDO - (ESQUINA[3]?.[1] ?? 0)) / 2, 1, 0.4),
  ...sillares((HONDO - (ESQUINA[3]?.[1] ?? 0)) / 2, -1, 0.95),
  ...fronton(EJE_OCCIDENTE, 3.6),
  ...balaustrada(...pareja(alOccidente(3.3, 6.2))),
  ...balaustrada(...pareja(alOccidente(13, 19.3))),
  ...balaustrada(...pareja(alOccidente(26.5, 32.8))),
  ...balaustrada(...pareja(alOccidente(39.6, HONDO))),
];

const COLORES = { muro: CREMA, piedra: CREMA, carpinteria: VIDRIO, hierro: REJA } as const;

/** Pabellón saliente: columnas a los lados, uno o dos ejes de arcos y dos musas arriba. */
const pabellon = (
  contorno: Planta,
  mira: 'norte' | 'occidente',
  ancho: number,
  ejes: readonly number[],
  musas: readonly [readonly [Musa, 1 | -1], readonly [Musa, 1 | -1]],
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
          enElPisoAlto(ejes, 1.25, 3.35, 'arco'),
          baranda(ejes, 1.6),
          columnas([-orilla, orilla]),
          ...balaustrada(-orilla, orilla),
          pedestales([-orilla, orilla]),
          ...musas.map(([pose, brazo], i) => musa(i === 0 ? -orilla : orilla, pose, brazo)),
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
      detalles: [arcos([0], 1.6), ...rectas([0]), ...ojos([0]), ...balaustrada(-1.15, 1.15)],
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
    altura: 14.6,
    techo: 'plano',
    colores: COLORES,
    frentes: [],
  },
  {
    contorno: asomar(lote(CAJA), 0.3),
    desde: 14.15,
    altura: 14.55,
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
      pabellon(
        haciaLaCalle3(NORTE_1),
        'norte',
        4.2,
        [0],
        [
          ['bailando', 1],
          ['sentada', -1],
        ],
      ),
      pabellon(
        haciaLaCalle3(NORTE_2),
        'norte',
        4.2,
        [0],
        [
          ['de pie', -1],
          ['sentada', 1],
        ],
      ),
      pabellon(
        haciaLaCarrera7(OCCIDENTE_1),
        'occidente',
        6.8,
        [-1.45, 1.45],
        [
          ['de pie', -1],
          ['de pie', 1],
        ],
      ),
      pabellon(
        haciaLaCarrera7(OCCIDENTE_2),
        'occidente',
        6.8,
        [-1.45, 1.45],
        [
          ['de pie', -1],
          ['de pie', 1],
        ],
      ),
      moldura(PISO_ALTO - 0.4, PISO_ALTO - 0.2, 0.12),
      moldura(PISO_ALTO - 0.2, PISO_ALTO, 0.28),
      moldura(CORNISA - 0.75, CORNISA - 0.6, 0.12),
      moldura(CORNISA, TECHO - 0.05, 0.5),
      ...cajaEscenica,
    ],
  },
};

function pareja([a = 0, b = 0]: readonly number[]): readonly [number, number] {
  return [Math.min(a, b), Math.max(a, b)];
}
