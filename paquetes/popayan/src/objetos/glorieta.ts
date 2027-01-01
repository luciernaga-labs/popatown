import {
  crearAzar,
  crearProyeccion,
  type Medida,
  type Modelo,
  type Objeto,
  type Pieza,
  type Punto,
  type Via,
} from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { GLORIETA } from '../suelo/avenida.ts';
import { type Copa, follaje, relleno } from './arboleda.ts';
import { caja, torno, vara } from './formas.ts';
import { flores } from './jardines.ts';
import { manojoDePalmas } from './loteria.ts';

// La isla de la glorieta y el costado de la gasolinera, vistos en un video propio desde un carro (1-ene-2027). En la
// isla no hay árboles altos: la cubren matas bajas y tupidas, con matas de cinta por el borde. Cuántas son, su sitio y
// sus medidas son estimados. En el centro va un monumento, «El Paso» en OpenStreetMap (2018), que en el video se ve de
// lejos y borroso: no se dibuja y se deja su sitio libre.

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);

// --- Las matas ---

const CINTA = [0x6f8a58, 0xa9b690, 0x8a9c70] as const;
/** Hojas largas de borde claro que salen de un mismo pie y caen alrededor. */
const cinta = (hojas: number, ancho: number): Pieza[] => {
  const azar = crearAzar(1, 'cinta', '');
  return Array.from({ length: hojas }, (_, i): Pieza => {
    const angulo = i * 2.4 + azar() * 0.5;
    const [x, z] = [Math.cos(angulo), Math.sin(angulo)];
    // Las de adentro van más paradas.
    const abre = 0.35 + (0.65 * i) / hojas;
    const [largo, alto] = [0.85 * abre, 1 - abre * 0.55];
    const fila = (lejos: number, y: number, medio: number): Medida[] =>
      [-medio, medio].map((lado) => [x * lejos - z * lado, y, z * lejos + x * lado]);
    return {
      forma: 'lamina',
      filas: [
        fila(0.05, 0, ancho * 0.6),
        fila(largo * 0.6, alto, ancho),
        fila(largo, alto * 0.4, 0.015),
      ],
      color: CINTA[i % CINTA.length] ?? CINTA[0],
    };
  });
};

const MACIZO: Copa = {
  alto: 1.25,
  bolas: [
    [0, 0.42, 0, 0.62],
    [0.78, 0.34, 0.12, 0.5],
    [-0.74, 0.36, -0.1, 0.54],
  ],
};
interface Tinte {
  readonly hojas: readonly number[];
  readonly adentro: number;
  readonly flor?: number;
}
const macizo = ({ hojas, adentro, flor }: Tinte): Modelo => {
  const armar = (lados: number, porBola: number, tamano: number, cuantasFlores: number) => [
    ...relleno(MACIZO, lados, adentro),
    ...follaje(MACIZO, porBola, tamano, hojas),
    ...(flor === undefined ? [] : flores(MACIZO, cuantasFlores, flor, 0.12)),
  ];
  return {
    piezas: armar(5, 20, 0.24, 14),
    lejos: [{ desde: 45, piezas: armar(4, 7, 0.4, 6) }],
    solidos: [-0.75, 0, 0.75].map((x) => ({ en: [x, 0], radio: 0.55 })),
  };
};
const APAGADO = { hojas: [0x4d5836, 0x5c5b3c, 0x66503f, 0x465231], adentro: 0x3b432b } as const;
const VERDE = { hojas: [0x56713a, 0x668245, 0x4b6434], adentro: 0x40552c } as const;
const AMARILLENTO = { hojas: [0x8f9a35, 0xa6a83c, 0x76863a], adentro: 0x5f6c2e } as const;

// --- El bordillo ---

/** Metros de cada pedazo: medio amarillo y medio negro. */
const PEDAZO = 1.9;
const [AMARILLO, GASTADO, NEGRO] = [0xa18a45, 0x6a634c, 0x2c2c2e];
/** La calzada va 15 cm abajo. La pintura queda apenas por fuera del cemento. */
const [PIE, TAPA, CARA] = [-0.16, 0.012, 0.012];
const ANCHO_DEL_BORDILLO = 0.15;
const ADENTRO_DEL_BORDE = ANCHO_DEL_BORDILLO / 2;
const pintado = (
  [desde, hasta]: readonly [number, number],
  color: number,
  adentro = ANCHO_DEL_BORDILLO,
): Pieza => {
  const fila = (y: number, z: number): Medida[] =>
    [desde, hasta].map((x) => [x * PEDAZO, y, z + ADENTRO_DEL_BORDE]);
  return {
    forma: 'lamina',
    filas: [fila(PIE, CARA), fila(TAPA, CARA), fila(TAPA, -adentro)],
    color,
    desde: [((desde + hasta) / 2) * PEDAZO, -0.3, -0.3],
  };
};
const bordillo: Modelo = {
  piezas: [
    pintado([-0.48, -0.3], GASTADO),
    pintado([-0.3, -0.08], AMARILLO),
    pintado([-0.08, 0], GASTADO, 0.05),
    pintado([0, 0.44], NEGRO),
  ],
  lejos: [{ desde: 60, piezas: [pintado([-0.48, 0], AMARILLO), pintado([0, 0.44], NEGRO)] }],
};

/** El borde de la isla: el eje de la vía, corrido media calzada hacia adentro. */
function bordeDeLaIsla(vias: readonly Via[]) {
  const via = vias.find(({ id }) => id === GLORIETA);
  if (!via) throw new Error('Falta la glorieta');
  // El último punto repite el primero.
  const eje = via.trazado.slice(1).map(aMetros);
  const centro = {
    x: eje.reduce((suma, { x }) => suma + x, 0) / eje.length,
    z: eje.reduce((suma, { z }) => suma + z, 0) / eje.length,
  };
  const lados = eje.map((a, i) => {
    const b = eje[(i + 1) % eje.length] ?? a;
    const largo = Math.hypot(b.x - a.x, b.z - a.z);
    const [nx, nz] = [(b.z - a.z) / largo, (a.x - b.x) / largo];
    const sale = Math.sign(nx * (a.x - centro.x) + nz * (a.z - centro.z));
    const fuera: Punto = { x: nx * sale, z: nz * sale };
    return { fuera, lejos: fuera.x * a.x + fuera.z * a.z - via.ancho / 2 };
  });
  /** Donde se encuentran dos lados seguidos. */
  const punta = (i: number): Punto => {
    const [p, q] = [lados.at(i - 1), lados[i]];
    if (!p || !q) return centro;
    const cruz = p.fuera.x * q.fuera.z - p.fuera.z * q.fuera.x;
    return {
      x: (p.lejos * q.fuera.z - q.lejos * p.fuera.z) / cruz,
      z: (q.lejos * p.fuera.x - p.lejos * q.fuera.x) / cruz,
    };
  };
  return {
    centro,
    lados: lados.map(({ fuera }, i) => ({
      fuera,
      desde: punta(i),
      hasta: punta((i + 1) % lados.length),
    })),
  };
}

const bordillos = ({ lados }: ReturnType<typeof bordeDeLaIsla>): Objeto[] =>
  lados.flatMap(({ fuera, desde, hasta }, lado) => {
    const largo = Math.hypot(hasta.x - desde.x, hasta.z - desde.z);
    const cuantos = Math.floor(largo / PEDAZO);
    return Array.from({ length: cuantos }, (_, i): Objeto => {
      const t = (i + 0.5) / cuantos;
      return {
        id: `bordillo-de-la-glorieta-${lado + 1}-${i + 1}`,
        modelo: 'bordillo-de-la-glorieta',
        en: aCoordenada({
          x: desde.x + (hasta.x - desde.x) * t - fuera.x * ADENTRO_DEL_BORDE,
          z: desde.z + (hasta.z - desde.z) * t - fuera.z * ADENTRO_DEL_BORDE,
        }),
        giro: ((Math.atan2(fuera.x, -fuera.z) * 180) / Math.PI + 360) % 360,
      };
    });
  });

// --- La siembra ---

const MACIZOS = [
  'macizo',
  'macizo-florido',
  'macizo',
  'macizo-verde',
  'macizo-amarillo',
  'macizo',
  'macizo-de-flor-amarilla',
] as const;
/** De afuera hacia adentro. Más acá del último queda el sitio del monumento. */
const ANILLOS = [
  { radio: 12.6, cuantas: 30, modelos: ['cinta'] },
  { radio: 10.3, cuantas: 20, modelos: MACIZOS },
  { radio: 6.6, cuantas: 7, modelos: MACIZOS.toReversed() },
] as const;
const siembra = ({ x, z }: Punto): Objeto[] =>
  ANILLOS.flatMap(({ radio, cuantas, modelos }, anillo) => {
    const azar = crearAzar(1, 'isla-de-la-glorieta', String(anillo));
    return Array.from({ length: cuantas }, (_, i): Objeto => {
      const vuelta = ((i + (azar() - 0.5) * 0.5) / cuantas) * Math.PI * 2;
      const lejos = radio + (azar() - 0.5) * 0.7;
      return {
        id: `isla-de-la-glorieta-${anillo + 1}-${i + 1}`,
        modelo: modelos[i % modelos.length] ?? modelos[0],
        en: aCoordenada({ x: x + Math.cos(vuelta) * lejos, z: z + Math.sin(vuelta) * lejos }),
        // A lo largo del borde, para que se toquen.
        giro: ((vuelta * 180) / Math.PI + 90 + (azar() - 0.5) * 24 + 360) % 360,
      };
    });
  });

// --- El costado de la gasolinera ---

const ACERO = 0x2f3236;
const LATA = 0x555a5e;
/** Metros del techo de estructura: a lo largo de la calle 1 y hacia atrás. Caído hacia la carrera 8. */
const [LARGO, FONDO] = [6.2, 6];
const [ALTO_ADELANTE, ALTO_ATRAS] = [6.1, 5.5];
const altoEn = (z: number) => ALTO_ATRAS + ((z + FONDO / 2) / FONDO) * (ALTO_ADELANTE - ALTO_ATRAS);
const PATAS = [-2.3, 2.3].flatMap((x) => [-2.1, 2.1].map((z) => [x, z] as const));
const techo = (viguetas: number, lados: number): Pieza[] => [
  {
    forma: 'casco',
    cortes: [0, 0.14].map((sube) =>
      (
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ] as const
      ).map(([a, b]): Medida => [(a * LARGO) / 2, altoEn((b * FONDO) / 2) + sube, (b * FONDO) / 2]),
    ),
    color: LATA,
  },
  ...Array.from({ length: viguetas }, (_, i): Pieza => {
    const z = ((i + 0.5) / viguetas - 0.5) * (FONDO - 0.3);
    return caja([0, altoEn(z) - 0.09, z], [LARGO - 0.2, 0.14, 0.09], ACERO);
  }),
  ...PATAS.map(([x, z]) => caja([x, altoEn(z) / 2, z], [0.24, altoEn(z), 0.24], ACERO)),
  // Las riostras que abren de cada pata hacia afuera.
  ...PATAS.map(([x, z]) =>
    vara(
      [
        [x, 4, z],
        [x * 1.3, altoEn(z) - 0.1, z],
      ],
      0.07,
      ACERO,
      lados,
    ),
  ),
];
/** El cuarto oscuro de abajo, con su techito, y un tablero rojo y blanco sin letras. */
const cuarto: readonly Pieza[] = [
  caja([0.4, 1.1, -0.9], [3.4, 2.2, 2.2], 0x3a3d40),
  caja([0.4, 2.35, -0.7], [4.2, 0.12, 3], 0x26292c),
  caja([2.3, 3.2, 2.32], [1, 1.5, 0.08], 0xb02f3c),
  caja([2.3, 3.2, 2.37], [0.7, 0.9, 0.04], 0xdcd9d2),
];
const techoDeEstructura: Modelo = {
  piezas: [...techo(6, 4), ...cuarto],
  lejos: [{ desde: 50, piezas: [...techo(0, 3), ...cuarto.slice(0, 2)] }],
  solidos: [
    ...PATAS.map((en) => ({ en, radio: 0.2 })),
    ...[-0.5, 1.3].map((x) => ({ en: [x, -0.9] as const, radio: 1.2 })),
  ],
};
const TALLOS = [
  [0, 0, 5.4],
  [0.7, 0.3, 4.6],
  [-0.6, 0.4, 4.9],
  [0.3, -0.6, 3.6],
  [-0.9, -0.3, 3],
] as const;
const bolardo: Modelo = {
  piezas: [
    torno(
      [0, 0, 0],
      [
        [0.07, 0],
        [0.07, 0.85],
        [0, 0.9],
      ],
      6,
      0xc9a63c,
    ),
  ],
  solidos: [{ en: [0, 0], radio: 0.1 }],
};

/** El rumbo de la calle 1 en ese costado: el frente mira a la calle. */
const HACIA_LA_CALLE = 352;
const JUNTO_A_LA_GASOLINERA: readonly (readonly [
  modelo: string,
  x: number,
  z: number,
  giro: number,
])[] = [
  ['techo-de-estructura', -7.2, -439.2, HACIA_LA_CALLE],
  ['palmas-de-la-gasolinera', -1.6, -438.6, 20],
  ['palmas-de-la-gasolinera', 1.8, -439.6, 150],
  ['macizo-verde', -0.6, -440.1, 352],
  ['macizo', 3.9, -439.7, 350],
  ['macizo-verde', 0.6, -437.8, 30],
  ['cinta', 6.2, -439.8, 0],
  ['cinta', 2, -441, 0],
  ['bolardo', -21.6, -443.2, 0],
  ['bolardo', -11, -443, 0],
];

export const modelosDeLaGlorieta: Readonly<Record<string, Modelo>> = {
  cinta: {
    piezas: cinta(20, 0.05),
    lejos: [{ desde: 30, piezas: cinta(10, 0.09) }],
  },
  macizo: macizo(APAGADO),
  'macizo-florido': macizo({ ...APAGADO, flor: 0x9c3f78 }),
  'macizo-verde': macizo(VERDE),
  'macizo-de-flor-amarilla': macizo({ ...VERDE, flor: 0xd9bf3a }),
  'macizo-amarillo': macizo(AMARILLENTO),
  'bordillo-de-la-glorieta': bordillo,
  'techo-de-estructura': techoDeEstructura,
  'palmas-de-la-gasolinera': {
    piezas: manojoDePalmas(TALLOS, 9, 0.4),
    lejos: [{ desde: 50, piezas: manojoDePalmas(TALLOS.slice(0, 3), 6, 0.6) }],
    solidos: [{ en: [0, 0], radio: 0.9 }],
  },
  bolardo,
};

export const objetosDeLaGlorieta = (vias: readonly Via[]): Objeto[] => {
  const borde = bordeDeLaIsla(vias);
  return [
    ...bordillos(borde),
    ...siembra(borde.centro),
    ...JUNTO_A_LA_GASOLINERA.map(([modelo, x, z, giro], i) => ({
      id: `junto-a-la-gasolinera-${i + 1}`,
      modelo,
      en: aCoordenada({ x, z }),
      giro,
    })),
  ];
};
