import type { Coordenada, Detalle, Medida, Pieza } from '@popatown/core';
import { bajantes } from './adornos.ts';
import { alNorte } from './casona.ts';
import { HIERRO } from './colores.ts';
import { asomar, portadaDeArco, relieve, sobreLaCalle } from './piezas.ts';
import type { Receta } from './receta.ts';

// Iglesia de San José. El frente se miró en fotos de Bernard Gagnon (20-01-2020) y Leon petrosyan (2019); la
// puerta de la carrera 8, en una de DavidSMSilva (27-12-2023), y el costado, en las de kaxtillo (24-06-2016).
// Las alturas se calcularon con las personas de las fotos: ±1 m. Lo demás va en proporción a ellas.

/** Metros desde la calle 5 hacia el norte, y metros hacia el oriente desde el eje de la carrera 8. */
const punto = sobreLaCalle([-76.6077864, 2.4419011], [-76.6074569, 2.4427639]);
const MURO = 3.62;
const lote = (puntos: readonly (readonly [number, number])[]): Coordenada[] =>
  puntos.map(([s, t]) => punto(s, t));

const BLANCO = 0xf5f3ee;
const CORNISA = 0xbd9670;
const PILASTRA = 0xdfc79f;
const PIEDRA = 0x8b7f72;
const PIEDRA_GRIS = 0x6f6a66;
const CEMENTO = 0x55504b;
const HUECO = 0x26211f;
const HOJA = 0x4a2a1f;
const TEJA = 0x6f5143;

const FRENTE = 9.6;
/** Hasta dónde llega hacia el norte el cuerpo alto que lleva las dos torres. */
const FIN_DEL_FRENTE = 15.8;
const FIN = 51.4;
const FONDO = -24.4;
const LARGO_DEL_FRENTE = -MURO - FONDO;
const ALTO_DEL_FRENTE = 13.5;
const ALTO_DEL_COSTADO = 8.5;

type Linea = readonly (readonly [x: number, y: number])[];
/** Cornisa que sigue una línea quebrada o curva: `grosor` es lo que mide de alto. */
const cinta = (linea: Linea, grosor: number, vuelo: number, color: number): Detalle => ({
  tipo: 'silueta',
  en: [0],
  base: 0,
  puntos: [...linea.map(([x, y]) => [x, y + grosor] as const), ...linea.toReversed()],
  vuelo,
  fondo: 0,
  color,
});
const arco = (radio: number, centro: number, pasos = 12): Linea =>
  Array.from({ length: pasos + 1 }, (_, i) => {
    const giro = Math.PI - (Math.PI * i) / pasos;
    return [radio * Math.cos(giro), centro + radio * Math.sin(giro)] as const;
  });

/** Hasta dónde sube la cornisa en el centro, a lado y lado. */
const MEDIO_CENTRO = 5.2;

/** Media cornisa recta a cada lado del centro. Dobla la esquina, y por eso no va como relieve. */
const cornisaDeLados = (base: number, alto: number, vuelo: number): Detalle => {
  const desde = MEDIO_CENTRO;
  const hasta = LARGO_DEL_FRENTE / 2 + vuelo;
  return {
    tipo: 'adorno',
    en: [0],
    base,
    piezas: [-1, 1].map(
      (lado): Pieza => ({
        forma: 'caja',
        centro: [(lado * (desde + hasta)) / 2, alto / 2, vuelo / 2],
        medidas: [hasta - desde, alto, vuelo],
        color: CORNISA,
      }),
    ),
  };
};
const pilastras = (en: readonly number[], ancho: number): readonly Detalle[] => [
  relieve(en, ancho, 0, 10.7, 0.18, PILASTRA),
  relieve(en, ancho + 0.3, 10.7, 0.4, 0.3, PIEDRA_GRIS),
];
const zocalo = (alto: number): Detalle => ({
  tipo: 'relieve',
  base: 0,
  alto,
  vuelo: 0.22,
  color: PIEDRA,
});
const aspillera = (en: readonly number[], base: number): Detalle => ({
  tipo: 'vano',
  en,
  ancho: 0.3,
  base,
  alto: 1.8,
  forma: 'arco',
  fondo: 0.15,
  color: HUECO,
  marco: { ancho: 0.17, color: CORNISA },
});

const redondo = (radioX: number, radioY: number, centro: number): Linea =>
  Array.from({ length: 14 }, (_, i) => {
    const giro = (-i * 2 * Math.PI) / 14;
    return [radioX * Math.cos(giro), centro + radioY * Math.sin(giro)] as const;
  });
const disco = (
  en: readonly number[],
  [radioX, radioY]: readonly [number, number],
  centro: number,
  vuelo: number,
  color: number,
): Detalle => ({
  tipo: 'silueta',
  en,
  base: 0,
  puntos: redondo(radioX, radioY, centro),
  vuelo,
  fondo: 0,
  color,
});

const APOTEMA = 2.25;
const RADIO_DE_TORRE = APOTEMA / Math.cos(Math.PI / 8);
/** Las dos torres: ocho lados, un arco en cada uno, cornisa y un cono de cemento con su cruz. */
const torres = (en: readonly number[]): Detalle => {
  const centro = -2.75;
  const torno = (perfil: Linea, color: number, lados = 8): Pieza => ({
    forma: 'torno',
    pie: [0, 0, centro],
    perfil,
    lados,
    color,
  });
  const arcos = Array.from({ length: 8 }, (_, i): Pieza => {
    const giro = (i * Math.PI) / 4;
    const [seno, coseno] = [Math.sin(giro), Math.cos(giro)];
    const sale = APOTEMA + 0.03;
    const en = (corrido: number, y: number): Medida => [
      sale * seno + corrido * coseno,
      y,
      centro + sale * coseno - corrido * seno,
    ];
    const filas = [
      [0.55, 1.1],
      [0.55, 2.75],
      [0.4, 3.12],
      [0.12, 3.28],
    ] as const;
    return {
      forma: 'lamina',
      filas: filas.map(([medio, y]) => [en(-medio, y), en(medio, y)]),
      color: HUECO,
    };
  });
  return {
    tipo: 'adorno',
    en,
    base: ALTO_DEL_FRENTE,
    piezas: [
      torno(
        [
          [RADIO_DE_TORRE + 0.35, -0.1],
          [RADIO_DE_TORRE + 0.35, 0.75],
          [RADIO_DE_TORRE, 0.8],
          [RADIO_DE_TORRE, 3.8],
        ],
        BLANCO,
      ),
      torno(
        [
          [RADIO_DE_TORRE + 0.4, 0.7],
          [RADIO_DE_TORRE + 0.4, 0.92],
          [RADIO_DE_TORRE, 0.94],
        ],
        PILASTRA,
      ),
      torno(
        [
          [RADIO_DE_TORRE, 3.6],
          [RADIO_DE_TORRE + 0.25, 3.8],
          [RADIO_DE_TORRE + 0.45, 4.25],
          [0.9, 4.5],
        ],
        CORNISA,
      ),
      torno(
        [
          [1.15, 4.35],
          [0.75, 5],
          [0.16, 6.4],
          [0.3, 6.55],
          [0.3, 6.75],
          [0, 6.95],
        ],
        CEMENTO,
      ),
      { forma: 'caja', centro: [0, 7.45, centro], medidas: [0.08, 1.1, 0.08], color: HIERRO },
      { forma: 'caja', centro: [0, 7.6, centro], medidas: [0.6, 0.08, 0.08], color: HIERRO },
      ...arcos,
    ],
  };
};

const PICO = 1.9;
const frenteDeLaCalle5: readonly Detalle[] = [
  zocalo(1.1),
  ...pilastras([-9.45, 9.45], 1.6),
  ...pilastras([-4.95, 4.95], 1.35),
  // El arco grande que enmarca la portada.
  {
    tipo: 'silueta',
    en: [0],
    base: 0,
    puntos: [...arco(4.25, 6.9), ...arco(3.5, 6.9).toReversed()],
    vuelo: 0.16,
    fondo: 0,
    color: PILASTRA,
  },
  // Dos cornisas que suben en el centro: la de abajo en curva y la de arriba en pico.
  cornisaDeLados(11.1, 0.45, 0.4),
  cinta(
    Array.from({ length: 11 }, (_, i) => {
      const parte = i / 5 - 1;
      return [parte * MEDIO_CENTRO, 11.1 + 0.5 * (1 + Math.cos(Math.PI * parte))] as const;
    }),
    0.45,
    0.4,
    CORNISA,
  ),
  cornisaDeLados(12.6, 0.9, 0.6),
  cinta(
    [
      [-MEDIO_CENTRO, 12.6],
      [0, 12.6 + PICO],
      [MEDIO_CENTRO, 12.6],
    ],
    0.9,
    0.6,
    CORNISA,
  ),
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
    vuelo: 0.02,
    fondo: 0.5,
  },
  disco([0], [0.75, 0.75], 13.35, 0.1, CORNISA),
  disco([0], [0.55, 0.55], 13.35, 0.12, BLANCO),
  disco([0], [0.22, 0.22], 13.35, 0.14, HUECO),
  // Portada de piedra y, encima, un segundo cuerpo con el sol y la ventana del coro.
  ...portadaDeArco(0, {
    ancho: 2.2,
    alto: 3.9,
    marco: 0.3,
    pilastra: 0.8,
    friso: 0.8,
    piedra: PIEDRA,
    hoja: HOJA,
  }),
  {
    tipo: 'silueta',
    en: [0],
    base: 5.16,
    puntos: [
      [-1.9, 0],
      [-1.9, 0.35],
      [-1.35, 0.7],
      [-1.05, 1.7],
      [1.05, 1.7],
      [1.35, 0.7],
      [1.9, 0.35],
      [1.9, 0],
    ],
    vuelo: 0.15,
    fondo: 0,
    color: PIEDRA,
  },
  disco([0], [0.42, 0.42], 6, 0.2, 0xa89c8c),
  {
    tipo: 'vano',
    en: [0],
    ancho: 1.1,
    base: 7,
    alto: 1.8,
    forma: 'arco',
    fondo: 0.3,
    color: HUECO,
    marco: { ancho: 0.42, color: PIEDRA },
  },
  // Las esquinas de piedra entre el arco de la ventana y su dintel.
  ...([-1, 1] as const).map(
    (lado): Detalle => ({
      tipo: 'silueta',
      en: [0],
      base: 8.25,
      puntos: [
        [lado * 0.95, 0],
        [lado * 0.98, 0],
        [lado * 0.98, 0.98],
        [0, 0.98],
        [lado * 0.68, 0.68],
      ],
      vuelo: 0.098,
      fondo: 0,
      color: PIEDRA,
    }),
  ),
  relieve([0], 2.15, 9.2, 0.25, 0.25, PIEDRA),
  // Los nichos con sus santos blancos, sin rasgos.
  {
    tipo: 'vano',
    en: [-3.15, 3.15],
    ancho: 0.8,
    base: 1.7,
    alto: 2.3,
    forma: 'arco',
    fondo: 0.28,
    color: 0x9d948a,
    marco: { ancho: 0.2, color: PIEDRA },
  },
  {
    tipo: 'torneado',
    en: [-3.15, 3.15],
    base: 1.75,
    separacion: 0,
    perfil: [
      [0.26, 0],
      [0.2, 0.9],
      [0.24, 1.3],
      [0.09, 1.45],
      [0.14, 1.62],
      [0, 1.8],
    ],
    color: 0xf1efea,
  },
  aspillera([-7.25, 7.25], 5.3),
  torres([-7.6, 7.6]),
];

const costadoDelFrente: readonly Detalle[] = [
  zocalo(1.1),
  ...pilastras([-2.3, 2.3], 1.3),
  relieve([0], FIN_DEL_FRENTE - FRENTE - 0.02, 11.1, 0.45, 0.4, CORNISA),
  relieve([0], FIN_DEL_FRENTE - FRENTE - 0.02, 12.6, 0.9, 0.6, CORNISA),
  aspillera([0], 8.4),
  { tipo: 'vano', en: [0], ancho: 0.45, base: 3, alto: 1.3, fondo: 0.2, color: HUECO },
];

const enElCostado = alNorte(FIN_DEL_FRENTE, FIN);
const OJOS = enElCostado([31.5, 45.6]);
const [PUERTA = 0] = enElCostado([21]);
/** Muro liso sobre la carrera 8. Los ojos ovalados son dos; el puesto del primero es estimado. */
const costadoDeLaCarrera8: readonly Detalle[] = [
  // El zócalo se corta en la portada.
  ...(
    [
      [FIN_DEL_FRENTE, 19.1],
      [22.9, FIN],
    ] as const
  ).map(([desde, hasta]) =>
    relieve(enElCostado([(desde + hasta) / 2]), hasta - desde - 0.1, 0, 0.9, 0.1, PIEDRA),
  ),
  relieve(
    enElCostado([(FIN_DEL_FRENTE + FIN) / 2]),
    FIN - FIN_DEL_FRENTE - 0.1,
    7.3,
    0.35,
    0.3,
    CORNISA,
  ),
  relieve(
    enElCostado([(FIN_DEL_FRENTE + FIN) / 2]),
    FIN - FIN_DEL_FRENTE - 0.1,
    7.65,
    0.45,
    0.6,
    CORNISA,
  ),
  ...portadaDeArco(PUERTA, {
    ancho: 1.9,
    alto: 3.1,
    marco: 0.35,
    pilastra: 0.65,
    friso: 0.7,
    piedra: PIEDRA,
    hoja: HOJA,
  }),
  // El hueco se abre hacia afuera: por eso la sombra y el fondo no tienen el mismo centro.
  disco(OJOS, [0.95, 0.75], 4.6, 0.02, 0xc9c5bd),
  disco(OJOS, [0.45, 0.42], 4.6, 0.03, HUECO),
  {
    tipo: 'vano',
    en: enElCostado([26, 38.5, 48.6]),
    ancho: 0.7,
    base: 6,
    alto: 0.9,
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

/** Media naranja verdosa sobre el crucero. Desde la calle casi no se ve: su tamaño es estimado. */
const cupula: Detalle = {
  tipo: 'adorno',
  en: [0],
  base: 11.2,
  piezas: (
    [
      [
        [
          [4.6, 0],
          [4.6, 1.5],
          [4.9, 1.6],
          [4.9, 1.9],
          [4.2, 1.9],
        ],
        BLANCO,
      ],
      [
        [
          [4.2, 1.9],
          [3.9, 3.1],
          [3.1, 4.2],
          [1.9, 4.95],
          [0.8, 5.2],
        ],
        0x5d6655,
      ],
      [
        [
          [0.8, 5.1],
          [0.8, 6.5],
          [1.1, 6.6],
          [0.1, 7.5],
          [0, 7.5],
        ],
        BLANCO,
      ],
    ] as const
  ).map(
    ([perfil, color]): Pieza => ({
      forma: 'torno',
      pie: [0, 0, -8.8],
      perfil,
      lados: 14,
      color,
    }),
  ),
};

export const sanJose: Receta = {
  altura: ALTO_DEL_COSTADO,
  contorno: lote([
    [FRENTE, -MURO],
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
            [FRENTE, -MURO],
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
