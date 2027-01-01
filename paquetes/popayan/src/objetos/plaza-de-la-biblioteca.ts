import {
  crearAzar,
  crearProyeccion,
  type Medida,
  type Modelo,
  type Objeto,
  type Pieza,
  type Puesto,
} from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import {
  BORDE_DE_LA_BIBLIOTECA,
  type EnLinea,
  REJA_DEL_PATIO,
  TRAMO_DE_REJA,
} from '../suelo/plaza-de-la-biblioteca.ts';
import { caja, torno, vara } from './formas.ts';
import { mobiliario } from './mobiliario.ts';
import { barrotes, enFila } from './san-francisco.ts';

// Lo que hay en la plaza de la biblioteca, visto en fotos propias del proyecto, del 30 de diciembre de 2026. Las
// medidas son estimadas, por comparación con la gente. Los libros, las artesanías y quienes los venden son inventados.

const { aCoordenada } = crearProyeccion(ORIGEN);
const HIERRO = 0x1d1d1f;
const vuelta = (parte: number) => parte * Math.PI * 2;

// --- El farol de hierro ---

const PLINTO = 0.2;
const PIE_DE_LA_CAJA = 2.75;
/** Una voluta que sube desde abajo: abre hacia afuera, se enrosca y vuelve a la columna. */
const voluta = (giro: number, y: number, ancho: number, alto: number, pasos: number): Pieza => {
  const [c, s] = [Math.cos(giro), Math.sin(giro)];
  return vara(
    Array.from({ length: pasos + 1 }, (_, i): Medida => {
      const angulo = -Math.PI * 0.75 + (i / pasos) * Math.PI * 2.4;
      const radio = 1 - (i / pasos) * 0.55;
      const lejos = 0.1 + ancho * (0.5 + Math.cos(angulo) * 0.5 * radio);
      return [c * lejos, y + alto * (0.5 + Math.sin(angulo) * 0.5 * radio), s * lejos];
    }),
    0.014,
    HIERRO,
    3,
  );
};
const farol = (lados: number, varillas: number, pasos: number): Pieza[] => [
  caja([0, PLINTO / 2, 0], [0.52, PLINTO, 0.52], 0x85827b),
  torno(
    [0, PLINTO, 0],
    [
      [0.27, 0],
      [0.27, 0.06],
      [0.2, 0.1],
      [0.13, 0.24],
      [0, 0.24],
    ],
    4,
    0x35302d,
  ),
  // El fuste son varillas sueltas, amarradas con anillos.
  ...Array.from({ length: varillas }, (_, i) => {
    const giro = vuelta(i / varillas);
    return vara(
      [
        [Math.cos(giro) * 0.09, PLINTO + 0.2, Math.sin(giro) * 0.09],
        [Math.cos(giro) * 0.06, PIE_DE_LA_CAJA - 0.1, Math.sin(giro) * 0.06],
      ],
      0.016,
      HIERRO,
      3,
    );
  }),
  ...[1.15, 2.4].map((y) =>
    torno(
      [0, y, 0],
      [
        [0.08, 0],
        [0.11, 0.02],
        [0.11, 0.05],
        [0.08, 0.07],
      ],
      lados,
      HIERRO,
    ),
  ),
  ...(pasos > 0
    ? [0, 1, 2, 3].flatMap((i) => [
        voluta(vuelta(i / 4), 0.42, 0.2, 0.32, pasos),
        voluta(vuelta(i / 4), 0.76, 0.12, 0.26, pasos),
        voluta(vuelta(i / 4), 2.5, 0.13, 0.3, pasos),
      ])
    : []),
  // La caja: se abre hacia arriba, y la tapa sale más que ella.
  torno(
    [0, PIE_DE_LA_CAJA, 0],
    [
      [0.05, -0.12],
      [0.16, 0],
      [0.18, 0.06],
      [0, 0.06],
    ],
    6,
    HIERRO,
  ),
  ...Array.from({ length: 6 }, (_, i) => {
    const giro = vuelta(i / 6);
    return vara(
      [
        [Math.cos(giro) * 0.17, PIE_DE_LA_CAJA + 0.04, Math.sin(giro) * 0.17],
        [Math.cos(giro) * 0.27, PIE_DE_LA_CAJA + 0.58, Math.sin(giro) * 0.27],
      ],
      0.017,
      HIERRO,
      3,
    );
  }),
  torno(
    [0, PIE_DE_LA_CAJA + 0.56, 0],
    [
      [0, 0],
      [0.27, 0],
      [0.34, 0.05],
      [0.33, 0.1],
      [0.2, 0.2],
      [0.18, 0.25],
      [0.13, 0.33],
      [0.03, 0.38],
      [0.05, 0.44],
      [0.02, 0.5],
      [0, 0.6],
    ],
    6,
    HIERRO,
  ),
];

// --- Pedestal, estatua y caseta redonda ---

const MARMOL = 0xa9a9a4;
const OSCURA = 0x5c5650;
/** Está sin estatua, y así se deja. Limpio: sin los rayones que tiene hoy y sin copiar su inscripción. */
const pedestal: readonly Pieza[] = [
  caja([0, 0.12, 0], [0.98, 0.24, 0.98], OSCURA),
  {
    forma: 'caja',
    centro: [0, 0.32, 0],
    medidas: [0.92, 0.16, 0.92],
    tapa: [0.8, 0.8],
    color: OSCURA,
  },
  caja([0, 0.92, 0], [0.74, 1.04, 0.74], MARMOL),
  torno(
    [0, 1.44, 0],
    [
      [0.56, 0],
      [0.56, 0.05],
      [0.47, 0.09],
      [0.44, 0.17],
      [0.54, 0.24],
      [0.54, 0.27],
      [0, 0.27],
    ].map(([radio = 0, y = 0]) => [radio, y] as const),
    4,
    OSCURA,
  ),
  caja([0, 1.84, 0], [0.7, 0.26, 0.7], 0x74857b),
];

const BRONCE = 0x33352f;
/** La que se alcanza a ver tras la reja del museo. De lejos no se distingue de quién es: va de pie y sin rasgos. */
const estatua: readonly Pieza[] = [
  caja([0, 0.6, 0], [0.8, 1.2, 0.8], 0xd8d2c2),
  torno(
    [0, 1.2, 0],
    [
      [0.24, 0],
      [0.2, 0.5],
      [0.19, 0.95],
      [0.26, 1.35],
      [0.22, 1.5],
      [0.07, 1.56],
      [0.07, 1.62],
      [0.11, 1.7],
      [0.1, 1.82],
      [0, 1.88],
    ],
    7,
    BRONCE,
  ),
  vara(
    [
      [-0.24, 2.6, 0],
      [-0.33, 2.25, 0.05],
      [-0.12, 2.12, 0.22],
    ],
    0.06,
    BRONCE,
    5,
  ),
  vara(
    [
      [0.24, 2.6, 0],
      [0.32, 2.25, 0],
      [0.3, 1.95, 0.08],
    ],
    0.06,
    BRONCE,
    5,
  ),
];

const casetaRedonda = (lados: number): Pieza[] => [
  torno(
    [0, 0, 0],
    [
      [0.95, 0],
      [0.95, 2.15],
    ],
    lados,
    0xe9e7e1,
  ),
  torno(
    [0, 2.15, 0],
    [
      [1.12, 0],
      [1.12, 0.32],
      [0.8, 0.5],
      [0.3, 0.62],
      [0.1, 0.8],
      [0, 0.82],
    ],
    lados,
    0x2c4f94,
  ),
];

// --- Los puestos ---

const LONA = 0xf1efe9;
const TUBO = 0xe2e2df;
/** Metros que patas y manteles bajan de más: el empedrado es inclinado, y ninguno queda en el aire. */
const BAJO_EL_PISO = 0.14;
const patas = (ancho: number, fondo: number, alto: number, color: number) =>
  [-1, 1].flatMap((x) =>
    [-1, 1].map((z) =>
      caja(
        [(x * ancho) / 2, (alto - BAJO_EL_PISO) / 2, (z * fondo) / 2],
        [0.045, alto + BAJO_EL_PISO, 0.045],
        color,
      ),
    ),
  );
const PAPELES = [0x6e514b, 0xc9c1af, 0x545d69, 0xd8d4c9, 0x626759, 0x978868, 0x4a494c, 0xa2a6a6];

export const LADO_DEL_TOLDO = 3.3;
const ALTO_DE_MESA = 0.8;
/** De cuatro aguas, con su faldón. */
const lona = (lado: number, alero: number, punta: number): Pieza => {
  const medio = lado / 2;
  const fila = (radio: number, y: number): Medida[] =>
    [
      [-radio, -radio],
      [radio, -radio],
      [radio, radio],
      [-radio, radio],
      [-radio, -radio],
    ].map(([x = 0, z = 0]) => [x, y, z]);
  return {
    forma: 'lamina',
    filas: [
      fila(medio, alero - 0.22),
      fila(medio, alero),
      // La tela se vence un poco entre el borde y la punta.
      fila(medio * 0.45, alero + (punta - alero) * 0.5),
      fila(0.03, punta),
    ],
    color: LONA,
  };
};
const mesaConMantel = (x: number, z: number, largo: number, fondo: number): Pieza =>
  caja(
    [x, (ALTO_DE_MESA - BAJO_EL_PISO) / 2, z],
    [largo, ALTO_DE_MESA + BAJO_EL_PISO, fondo],
    0xe7e5df,
  );
/** Parados en fila sobre la mesa, unos más altos que otros. */
const libros = (cuantos: number, filas: readonly number[], largo: number): Pieza[] => {
  const azar = crearAzar(1, 'libros', '');
  const ancho = largo / cuantos;
  return filas.flatMap((z) =>
    Array.from({ length: cuantos }, (_, i) => {
      const alto = 0.13 + azar() * 0.12;
      return caja(
        [(i + 0.5) * ancho - largo / 2, ALTO_DE_MESA + alto / 2, z],
        [ancho * (0.75 + azar() * 0.22), alto, 0.2],
        PAPELES[Math.floor(azar() * PAPELES.length)] ?? LONA,
      );
    }),
  );
};
const toldo: readonly Pieza[] = [
  ...patas(LADO_DEL_TOLDO - 0.1, LADO_DEL_TOLDO - 0.1, 2.1, TUBO),
  lona(LADO_DEL_TOLDO, 2.1, 3),
  mesaConMantel(0, 0.95, 3.1, 0.8),
  mesaConMantel(0, -1.2, 3.1, 0.55),
];

export const FRENTE_DE_CASETA = 2.5;
const FONDO_DE_CASETA = 2.3;
const SOMBRA = 0x3a3633;
const TEJIDOS = [0x6b4a44, 0x8f7c5a, 0x596668, 0xa89f8c, 0x5c5059, 0x5c5e4f, 0x7a6252, 0xbdb8ab];
const ATRAS = -FONDO_DE_CASETA / 2;
/** Oscura por dentro y de dos aguas. */
const armarCaseta = (): Pieza[] => {
  const [medio, adelante] = [FRENTE_DE_CASETA / 2, FONDO_DE_CASETA / 2];
  const agua = (lado: 1 | -1, baja: number, color: number): Pieza => ({
    forma: 'lamina',
    filas: [ATRAS - 0.1, adelante + 0.35].map((z): Medida[] => [
      [0, 2.75 - baja, z],
      [lado * (medio + 0.02), 2.2 - baja, z],
    ]),
    color,
  });
  return [
    ...patas(FRENTE_DE_CASETA - 0.08, FONDO_DE_CASETA, 2.2, TUBO),
    agua(1, 0, 0xc9cac7),
    agua(-1, 0, 0xc9cac7),
    agua(1, 0.03, SOMBRA),
    agua(-1, 0.03, SOMBRA),
    caja(
      [0, 1.1 - BAJO_EL_PISO / 2, ATRAS],
      [FRENTE_DE_CASETA - 0.1, 2.2 + BAJO_EL_PISO, 0.03],
      SOMBRA,
    ),
    ...[-1, 1].map((lado) =>
      caja(
        [lado * (medio - 0.05), 1.1 - BAJO_EL_PISO / 2, -0.2],
        [0.03, 2.2 + BAJO_EL_PISO, FONDO_DE_CASETA - 0.4],
        SOMBRA,
      ),
    ),
    caja([0, 0.39 - BAJO_EL_PISO / 2, 0.65], [2.1, 0.78 + BAJO_EL_PISO, 0.6], 0xdedbd2),
  ];
};
/** Colgadas al fondo y puestas sobre la mesa. */
const artesanias = (cuelgan: number): Pieza[] => {
  const azar = crearAzar(1, 'artesanias', '');
  return [
    ...Array.from({ length: cuelgan }, (_, i) => {
      const columna = i % 8;
      const alto = 0.2 + azar() * 0.22;
      return caja(
        [(columna - 3.5) * 0.29, 1.98 - Math.floor(i / 8) * 0.46 - alto / 2, ATRAS + 0.08],
        [0.14 + azar() * 0.12, alto, 0.06],
        TEJIDOS[Math.floor(azar() * TEJIDOS.length)] ?? LONA,
      );
    }),
    ...Array.from({ length: Math.ceil(cuelgan / 2) }, (_, i) =>
      caja(
        [((i + 0.5) / Math.ceil(cuelgan / 2) - 0.5) * 1.95, 0.83, 0.6 + azar() * 0.2],
        [0.14, 0.1 + azar() * 0.1, 0.18],
        TEJIDOS[Math.floor(azar() * TEJIDOS.length)] ?? LONA,
      ),
    ),
  ];
};

// --- Banca, caneca y reja ---

const TABLAS = [0x64302b, 0x703831] as const;
/** La banca de hierro del parque, con las tablas pintadas de rojo. */
const deRojo = (piezas: readonly Pieza[]): Pieza[] =>
  piezas.map((pieza, i) =>
    pieza.forma === 'caja' ? { ...pieza, color: TABLAS[i % 2] ?? TABLAS[0] } : pieza,
  );
const { piezas: deHierro, lejos: deLejos = [], ...comoLaDelParque } = mobiliario['banca-hierro'];
const bancaRoja: Modelo = {
  ...comoLaDelParque,
  piezas: deRojo(deHierro),
  lejos: deLejos.map(({ desde, piezas }) => ({ desde, piezas: deRojo(piezas) })),
};

const ACERO = 0xa9adae;
const canecaDeAcero = (lados: number): Pieza[] => [
  torno(
    [0, 0.18, 0],
    [
      [0, 0],
      [0.19, 0],
      [0.21, 0.72],
      [0.17, 0.72],
      [0, 0.4],
    ],
    lados,
    ACERO,
  ),
  ...[-1, 1].map((lado) => caja([lado * 0.25, 0.45, 0], [0.04, 0.9, 0.04], 0x7f8384)),
  caja([0, 0.62, 0], [0.5, 0.03, 0.03], 0x7f8384),
];

const CREMA = 0xe6dcbb;
/** Pilar cuadrado con su farol encima, y la reja hasta el siguiente. */
const rejaDelPatio = (cada: number, lados: number): Pieza[] => [
  caja([0, 0.2, 0], [0.72, 0.4, 0.72], CREMA),
  caja([0, 1.35, 0], [0.58, 2.1, 0.58], CREMA),
  caja([0, 2.42, 0], [0.74, 0.14, 0.74], CREMA),
  {
    forma: 'caja',
    centro: [0, 2.58, 0],
    medidas: [0.6, 0.18, 0.6],
    tapa: [0.3, 0.3],
    color: CREMA,
  },
  torno(
    [0, 2.67, 0],
    [
      [0.05, 0],
      [0.09, 0.05],
      [0.15, 0.38],
      [0.19, 0.41],
      [0.06, 0.54],
      [0, 0.62],
    ],
    lados,
    HIERRO,
  ),
  ...barrotes(0.29, TRAMO_DE_REJA - 0.29, cada),
];

const TRAMO_NEGRO = 2.4;
const rejaNegra = (barrotes: number): Pieza[] => [
  ...[0.12, 1.5].map((y) => caja([0, y, 0], [TRAMO_NEGRO, 0.05, 0.035], HIERRO)),
  ...Array.from({ length: barrotes }, (_, i) =>
    vara(
      [
        [((i + 0.5) / barrotes - 0.5) * TRAMO_NEGRO, 0, 0],
        [((i + 0.5) / barrotes - 0.5) * TRAMO_NEGRO, 1.75, 0],
      ],
      0.013,
      HIERRO,
      3,
    ),
  ),
];

// --- Las matas ---

/** Hojas que salen de un punto, suben y se doblan. `sube` y `cae` van en partes del largo. */
interface Penacho {
  readonly en: Medida;
  readonly hojas: number;
  readonly largo: number;
  readonly ancho: number;
  readonly sube: number;
  readonly cae: number;
  readonly giro: number;
  readonly colores: readonly number[];
}
const penacho = ({ en, hojas, largo, ancho, sube, cae, giro, colores }: Penacho): Pieza[] =>
  Array.from({ length: hojas }, (_, i): Pieza => {
    const angulo = giro + vuelta(i / hojas);
    const [c, s] = [Math.cos(angulo), Math.sin(angulo)];
    const fila = (lejos: number, y: number, medio: number): Medida[] =>
      [-medio, medio].map((lado) => [
        en[0] + c * lejos - s * lado,
        en[1] + y,
        en[2] + s * lejos + c * lado,
      ]);
    return {
      forma: 'lamina',
      filas: [
        fila(0.02, 0, ancho * 0.3),
        fila(largo * 0.5, largo * sube, ancho),
        fila(largo * 0.95, largo * (sube - cae), ancho * 0.15),
      ],
      color: colores[i % colores.length] ?? 0,
    };
  });

/** Los tallos: cada uno con su pie, su punta y su giro. */
type Tallo = readonly [pie: readonly [number, number], punta: Medida];
const DRACENAS: readonly Tallo[] = [
  [
    [-0.15, 0],
    [-0.45, 3.5, 0.1],
  ],
  [
    [0.15, 0.1],
    [0.4, 3.1, 0.3],
  ],
  [
    [0.05, -0.15],
    [0.25, 2.5, -0.5],
  ],
];
/** Troncos claros y, desde la mitad, una columna tupida de hojas anchas que cuelgan. */
const dracena = (pisos: number, hojas: number): Pieza[] =>
  DRACENAS.flatMap(([[x0, z0], [x1, y1, z1]], tallo) => {
    const en = (parte: number): Medida => [
      x0 + (x1 - x0) * parte,
      y1 * parte,
      z0 + (z1 - z0) * parte,
    ];
    return [
      vara([en(0), en(1)], 0.075, 0xa3947a, 5),
      ...Array.from({ length: pisos }, (_, i) => {
        const parte = i / (pisos - 1);
        return penacho({
          en: en(0.56 + parte * 0.44),
          hojas,
          largo: 0.85 - parte * 0.2,
          ancho: 0.4 / hojas + 0.03,
          sube: 0.25 + parte * 0.5,
          cae: 0.95,
          giro: i * 0.7 + tallo,
          colores: [0x3f5a2a, 0x54702f, 0x34491f],
        });
      }).flat(),
    ];
  });

const PALMAS: readonly Tallo[] = [
  [
    [-0.2, 0],
    [-1.1, 4.4, 0.3],
  ],
  [
    [0, 0.15],
    [-0.2, 5.1, 0.5],
  ],
  [
    [0.2, 0],
    [0.9, 4.6, -0.1],
  ],
  [
    [0.05, -0.2],
    [0.4, 3.6, -0.7],
  ],
];
const palmas = (hojas: number, tallos: number): Pieza[] =>
  PALMAS.slice(0, tallos).flatMap(([[x, z], punta], i) => [
    vara(
      [[x, 0, z], [(x + punta[0]) / 2 - x * 0.4, punta[1] * 0.55, (z + punta[2]) / 2], punta],
      0.06,
      0x9a9079,
      5,
    ),
    ...penacho({
      en: punta,
      hojas,
      largo: 1.7,
      ancho: 0.13,
      sube: 0.42,
      cae: 0.5,
      giro: i,
      colores: [0x55702f, 0x6d8338, 0x48612a],
    }),
    ...penacho({
      en: punta,
      hojas: Math.ceil(hojas / 2),
      largo: 1.5,
      ancho: 0.11,
      sube: 0.75,
      cae: 0.45,
      giro: i + 0.5,
      colores: [0x7a8f40, 0x5f7a33],
    }),
  ]);

const VINO = [0x43282c, 0x54343a, 0x362125, 0x68474c] as const;
/** Con menos ramas, las hojas son más grandes: así llena lo mismo. */
const mataVino = (ramas: number, hojas: number, largo: number): Pieza[] => {
  const azar = crearAzar(1, 'mata-vino', '');
  return Array.from({ length: ramas }, (_, i) => {
    const giro = vuelta(i * 0.382);
    const lejos = Math.sqrt(i / ramas) * 0.55;
    return penacho({
      en: [Math.cos(giro) * lejos, 0.72 - lejos * 0.7 + azar() * 0.12, Math.sin(giro) * lejos],
      hojas,
      largo,
      ancho: largo * 0.3,
      sube: 0.25,
      cae: 0.6,
      giro: azar() * 6,
      colores: VINO,
    });
  }).flat();
};

const cipres = (lados: number): Pieza[] => [
  torno(
    [0, 0, 0],
    [
      [0.14, 0],
      [0.12, 0.5],
    ],
    5,
    0x5a4c3f,
  ),
  torno(
    [0, 0.4, 0],
    [
      [0, 0],
      [0.62, 0.5],
      [0.8, 1.8],
      [0.74, 3.2],
      [0.78, 4.4],
      [0.62, 6],
      [0.42, 7.4],
      [0.2, 8.4],
      [0, 8.9],
    ],
    lados,
    0x2d4023,
  ),
];

export const modelosDeLaPlaza: Readonly<Record<string, Modelo>> = {
  'farol-de-volutas': {
    piezas: farol(8, 6, 9),
    lejos: [
      { desde: 14, piezas: farol(5, 4, 4) },
      { desde: 45, piezas: farol(4, 3, 0) },
    ],
    solidos: [{ en: [0, 0], radio: 0.3 }],
    focos: [
      {
        grupo: 'calle',
        radio: 16,
        fuerza: 0.8,
        lampara: { altura: PIE_DE_LA_CAJA + 0.32, radio: 0.2 },
      },
    ],
  },
  'pedestal-vacio': { piezas: pedestal, solidos: [{ en: [0, 0], radio: 0.62 }] },
  'estatua-del-patio': { piezas: estatua, solidos: [{ en: [0, 0], radio: 0.55 }] },
  'caseta-redonda': {
    piezas: casetaRedonda(14),
    lejos: [{ desde: 30, piezas: casetaRedonda(8) }],
    solidos: [{ en: [0, 0], radio: 1.05 }],
  },
  libros: {
    piezas: libros(22, [1.18, 0.9, 0.68, -1.2], 2.95),
    lejos: [
      { desde: 16, piezas: libros(9, [1.1, -1.2], 2.95) },
      { desde: 50, piezas: libros(3, [0.95], 2.95) },
    ],
  },
  'toldo-de-libros': {
    piezas: toldo,
    solidos: [-1.3, -0.65, 0, 0.65, 1.3].flatMap((x) => [
      { en: [x, 0.95] as const, radio: 0.45 },
      { en: [x, -1.2] as const, radio: 0.4 },
    ]),
  },
  artesanias: {
    piezas: artesanias(24),
    lejos: [
      { desde: 16, piezas: artesanias(16) },
      { desde: 50, piezas: artesanias(4) },
    ],
  },
  'caseta-de-artesanias': {
    piezas: armarCaseta(),
    solidos: [-0.85, 0, 0.85].flatMap((x) =>
      [0.6, -0.5].map((z) => ({ en: [x, z] as const, radio: 0.5 })),
    ),
  },
  'banca-roja': bancaRoja,
  'caneca-de-acero': {
    piezas: canecaDeAcero(12),
    lejos: [{ desde: 15, piezas: canecaDeAcero(6) }],
    solidos: [{ en: [0, 0], radio: 0.28 }],
  },
  'reja-del-patio': {
    piezas: rejaDelPatio(0.17, 6),
    lejos: [{ desde: 25, piezas: rejaDelPatio(0.4, 4) }],
    solidos: enFila(0, TRAMO_DE_REJA),
    // Que prendan los de los pilares es supuesto: falta una foto de noche.
    focos: [{ grupo: 'calle', radio: 11, fuerza: 0.4, lampara: { altura: 2.92, radio: 0.13 } }],
  },
  'reja-negra': {
    piezas: rejaNegra(16),
    lejos: [{ desde: 22, piezas: rejaNegra(8) }],
    solidos: [-0.96, -0.48, 0, 0.48, 0.96].map((x) => ({ en: [x, 0], radio: 0.28 })),
  },
  'dracena-tupida': {
    piezas: dracena(8, 9),
    lejos: [{ desde: 22, piezas: dracena(5, 6) }],
    solidos: [{ en: [0, 0], radio: 0.35 }],
  },
  'palmas-del-jardin': {
    piezas: palmas(14, 4),
    lejos: [{ desde: 28, piezas: palmas(9, 3) }],
    solidos: [{ en: [0, 0], radio: 0.4 }],
  },
  'mata-vino': {
    piezas: mataVino(34, 6, 0.21),
    lejos: [{ desde: 9, piezas: mataVino(12, 5, 0.32) }],
    solidos: [{ en: [0, 0], radio: 0.45 }],
  },
  cipres: {
    piezas: cipres(9),
    lejos: [{ desde: 40, piezas: cipres(5) }],
    solidos: [{ en: [0, 0], radio: 0.6 }],
  },
};

// --- Dónde va cada cosa ---

type Sitio = readonly [x: number, z: number, giro?: number];
const poner = (modelo: string, sitios: readonly Sitio[]): Objeto[] =>
  sitios.map(([x, z, giro = 0], i) => ({
    id: `plaza-${modelo}-${i + 1}`,
    modelo,
    en: aCoordenada({ x, z }),
    giro: (giro + 360) % 360,
  }));
const { en: juntoALaBiblioteca, rumbo } = BORDE_DE_LA_BIBLIOTECA;
/** De espaldas a la biblioteca. */
const A_LA_PLAZA = rumbo + 90;
const alFrente = (en: EnLinea, avance: number, lejos: number, giro: number): Sitio => [
  ...en(avance, lejos),
  giro,
];

const TOLDOS = [5.4, 8.8, 12.2].map((avance) =>
  alFrente(juntoALaBiblioteca, avance, 5.5, A_LA_PLAZA),
);
/** Metros de la reja del patio al centro de una caseta. */
const DE_LA_REJA = 1.8;
const CASETAS = REJA_DEL_PATIO.flatMap(
  ({ en, rumbo: va }, i) =>
    [
      [10.2, 12.8, 15.4],
      [1.7, 4.3, 6.9, 9.5],
    ][i]?.map((avance) => alFrente(en, avance, -DE_LA_REJA, va - 90)) ?? [],
);
const TODAS_LAS_CASETAS = [...CASETAS, alFrente(juntoALaBiblioteca, 2.2, 5.6, A_LA_PLAZA)];
/** De frente a la plaza, junto al jardín del norte. */
const AL_SUR = 196;

const NEGOCIO = 'libros-y-artesanias';
/** Los puestos están todo el año, según contó Alejandro (30-12-2026). El horario es estimado. */
export const horariosDeLaPlaza = {
  [NEGOCIO]: { abre: 9, cierra: 19, domingos: { abre: 10, cierra: 17 } },
} as const;
const mientrasAbre = (objetos: readonly Objeto[]): Objeto[] =>
  objetos.map((objeto) => ({ ...objeto, negocio: NEGOCIO }));

export const objetosDeLaPlaza: readonly Objeto[] = [
  ...poner('toldo-de-libros', TOLDOS),
  ...poner('caseta-de-artesanias', TODAS_LAS_CASETAS),
  // De noche quedan los toldos y las casetas vacíos. Que no los desarmen es estimado.
  ...mientrasAbre([
    ...poner('libros', TOLDOS),
    ...poner('artesanias', TODAS_LAS_CASETAS),
    ...poner('puesto-rojo', [[125.2, -209.6, 205]]),
  ]),
  ...poner('pedestal-vacio', [[112.8, -203, 19]]),
  ...poner('estatua-del-patio', [[137.5, -189.5, 295]]),
  ...poner('caseta-redonda', [[125.6, -215.2]]),
  ...poner('farol-de-volutas', [[108.3, -204.7]]),
  ...poner('banca-roja', [
    [111.9, -208.1, AL_SUR],
    [115.4, -209.1, AL_SUR],
    [121.6, -210.8, AL_SUR],
    alFrente(juntoALaBiblioteca, 15.6, 4.1, A_LA_PLAZA),
    [106.1, -204.6, 178],
  ]),
  ...poner('caneca-de-acero', [
    [109.9, -204.9, 10],
    [120, -210.3, 16],
  ]),
  ...poner(
    'reja-negra',
    Array.from({ length: 6 }, (_, i) =>
      alFrente(juntoALaBiblioteca, 3 + TRAMO_NEGRO * (i + 0.5), 0, A_LA_PLAZA),
    ),
  ),
  ...REJA_DEL_PATIO.flatMap(({ en, largo, rumbo: va }, linea) =>
    Array.from({ length: Math.round(largo / TRAMO_DE_REJA) }, (_, i): Objeto => {
      const [x, z] = en(i * TRAMO_DE_REJA, 0.2);
      return {
        id: `plaza-reja-del-patio-${linea + 1}-${i + 1}`,
        modelo: 'reja-del-patio',
        en: aCoordenada({ x, z }),
        giro: (va + 90) % 360,
      };
    }),
  ),
  ...poner('dracena-tupida', [
    [106.6, -207.4, 20],
    [108.1, -208.6, 150],
    [114.4, -212.6, 80],
  ]),
  ...poner('palmas-del-jardin', [
    ...[8.4, 11.2, 13.9, 16.6].map((avance, i) =>
      alFrente(juntoALaBiblioteca, avance, 1.7, i * 97),
    ),
    // Las que asoman por encima del muro alto.
    [90.4, -199.4, 40],
    [93.2, -203.8, 200],
  ]),
  ...poner('mata-vino', [
    [105.4, -206.6],
    [108.6, -206.6, 70],
    [107.2, -206.4, 200],
    [105.5, -209.6, 130],
    [110.6, -210.4, 40],
    [112.8, -211, 100],
    [117.8, -212.4, 10],
    [123.2, -214, 220],
  ]),
  ...poner('cipres', [
    [143.5, -197.5],
    [138.8, -181.5, 40],
    [131.6, -178.6, 90],
  ]),
];

// --- Quienes venden y quienes miran ---

const VENDEN = ['vendedor', 'vendedora'] as const;
const MIRAN = ['estudiante', 'mayor', 'mujer-jean', 'hombre-jean', 'mujer-falda'] as const;
/** Metros desde el centro del puesto hacia su frente. */
const enPuesto = (
  id: string,
  [x, z, giro = 0]: Sitio,
  personaje: string,
  lado: number,
  adelante: number,
  mira: number,
): Puesto => {
  const angulo = (giro * Math.PI) / 180;
  const [fx, fz] = [Math.sin(angulo), -Math.cos(angulo)];
  return {
    id,
    personaje,
    en: aCoordenada({ x: x + fx * adelante + fz * lado, z: z + fz * adelante - fx * lado }),
    giro: (giro + mira + 720) % 360,
    negocio: NEGOCIO,
  };
};
export const genteDeLaPlaza: readonly Puesto[] = [
  ...TOLDOS.map((sitio, i) => ({
    ...enPuesto(
      `vende-libros-${i + 1}`,
      sitio,
      VENDEN[i % 2] ?? 'vendedor',
      0.4 - i * 0.4,
      -0.1,
      0,
    ),
    atiende: true as const,
  })),
  ...TOLDOS.map((sitio, i) =>
    enPuesto(`mira-libros-${i + 1}`, sitio, MIRAN[i] ?? 'mayor', i * 0.5 - 0.7, 1.95, 180),
  ),
  ...CASETAS.filter((_, i) => i % 2 === 0).map((sitio, i) =>
    enPuesto(`mira-artesanias-${i + 1}`, sitio, MIRAN[i + 1] ?? 'mayor', 0.3, 1.7, 180),
  ),
  ...CASETAS.filter((_, i) => i % 3 === 1).map((sitio, i) => ({
    ...enPuesto(
      `vende-artesanias-${i + 1}`,
      sitio,
      VENDEN[(i + 1) % 2] ?? 'vendedora',
      -1.0,
      1.65,
      20,
    ),
    atiende: true as const,
  })),
];
