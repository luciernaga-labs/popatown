import type { Medida, Modelo, Objeto, Pieza } from '@popatown/core';
import { HIERRO } from '../fachadas/colores.ts';
import { AZUL_NOCHE } from '../fachadas/convento-planta.ts';
import { enSanFrancisco } from '../fachadas/san-francisco-planta.ts';
import { caja, torno, vara } from './formas.ts';

// Lo que hay en la plazoleta de San Francisco y la reja del antiguo convento. Se vio en fotos de Wikimedia Commons:
// la plazoleta, en las de Natalia Egas (2012), Martinduquea (2012) y Aliman5040 (27-01-2014); la reja, en las de
// Bernard Gagnon (19-01-2020). Las medidas y el punto exacto de cada cosa son estimados.

/** Hacia dónde mira lo que da a la calle 4. */
const SUR = 198.8;
const NORTE = 18.8;

// --- Camilo Torres ---

const PEDESTAL = 0xb3aea2;
const PEDESTAL_OSCURO = 0x99938a;
const BRONCE = 0x545a4e;
const TONOS = { arriba: 0x7b8373, abajo: 0x3a4037 };
const SUELAS = 3.05;

const bronce = (...puntos: readonly (readonly [Medida, number])[]): Pieza => ({
  forma: 'tubo',
  puntos: puntos.map(([[x, y, z], radio]) => [[x, y + SUELAS, z], radio] as const),
  lados: 8,
  redondo: true,
  color: BRONCE,
  tonos: TONOS,
});
const corte = (y: number, ancho: number, fondo: number, z = 0): Medida[] =>
  Array.from({ length: 8 }, (_, i) => {
    const giro = (i / 8) * Math.PI * 2;
    return [Math.cos(giro) * ancho, SUELAS + y, z + Math.sin(giro) * fondo];
  });

/** De pie, con capa larga y los brazos cruzados. Sin rasgos. */
const camiloTorres: Modelo = {
  piezas: [
    caja([0, 0.35, 0], [3, 0.7, 3], PEDESTAL_OSCURO),
    caja([0, 0.86, 0], [2.1, 0.32, 2.1], PEDESTAL),
    {
      forma: 'caja',
      centro: [0, 1.12, 0],
      medidas: [1.9, 0.2, 1.9],
      tapa: [1.5, 1.5],
      color: PEDESTAL_OSCURO,
    },
    {
      forma: 'caja',
      centro: [0, 1.95, 0],
      medidas: [1.42, 1.46, 1.42],
      tapa: [1.26, 1.26],
      color: PEDESTAL,
    },
    {
      forma: 'caja',
      centro: [0, 2.77, 0],
      medidas: [1.32, 0.18, 1.32],
      tapa: [1.62, 1.62],
      color: PEDESTAL_OSCURO,
    },
    caja([0, 2.95, 0], [1.4, 0.2, 1.4], PEDESTAL),
    // El tablero de la dedicatoria, sin letras, y el escudo del costado que da a la carrera 9.
    caja([0, 1.98, 0.68], [0.95, 0.9, 0.06], PEDESTAL_OSCURO),
    caja([0.69, 2.05, 0], [0.06, 0.6, 0.5], PEDESTAL_OSCURO),
    {
      forma: 'casco',
      cortes: [
        corte(0, 0.55, 0.52, -0.05),
        corte(0.5, 0.46, 0.42, -0.03),
        corte(1.2, 0.38, 0.32),
        corte(1.7, 0.42, 0.3),
        corte(2.02, 0.3, 0.22),
        corte(2.1, 0.13, 0.13),
      ],
      color: BRONCE,
    },
    // El pie que asoma, los brazos, los pliegues de la capa y la cabeza.
    bronce([[0.16, 0.08, 0.5], 0.1], [[0.16, 0.08, 0.66], 0.08]),
    bronce([[-0.38, 1.78, 0.02], 0.13], [[-0.42, 1.42, 0.2], 0.11], [[0.12, 1.5, 0.4], 0.08]),
    bronce([[0.38, 1.78, 0.02], 0.13], [[0.42, 1.36, 0.2], 0.11], [[-0.1, 1.4, 0.42], 0.08]),
    bronce([[-0.3, 1.7, 0.18], 0.05], [[-0.24, 0.9, 0.28], 0.07], [[-0.34, 0.04, 0.33], 0.08]),
    bronce([[0.26, 1.2, 0.22], 0.05], [[0.36, 0.04, 0.3], 0.08]),
    bronce([[0, 2.1, 0.02], 0.1], [[0, 2.22, 0.04], 0.1]),
    bronce([[0, 2.32, 0.05], 0.155], [[0, 2.44, 0.05], 0.15]),
  ],
  solidos: [{ en: [0, 0], radio: 1.75 }],
};

// --- Bancas y faroles ---

const MADERA = 0x7c4f35;
const FIERRO = 0x2a2523;
const banca: Modelo = {
  piezas: [
    ...[-0.95, 0.95].flatMap((x) => [
      caja([x, 0.24, 0], [0.16, 0.48, 0.62], FIERRO),
      caja([x, 0.64, -0.27], [0.16, 0.46, 0.14], FIERRO),
    ]),
    ...[-0.17, 0, 0.17].map((z) => caja([0, 0.46, z], [2.3, 0.06, 0.14], MADERA)),
    ...[0.68, 0.84].map((y) => caja([0, y, -0.18], [2.3, 0.12, 0.05], MADERA)),
  ],
  solidos: [-0.75, 0, 0.75].map((x) => ({ en: [x, 0], radio: 0.4 })),
};

const BRAZO = 0.62;
const CAMPANA = 3.72;
const farol: Modelo = {
  piezas: [
    torno(
      [0, 0, 0],
      [
        [0.19, 0],
        [0.19, 0.3],
        [0.1, 0.42],
        [0.075, 1.1],
        [0.1, 1.18],
        [0.05, 1.3],
        [0.045, 3.95],
        [0.09, 4.05],
        [0, 4.3],
      ],
      7,
      HIERRO,
    ),
    ...[-1, 1].flatMap((lado) => [
      vara(
        [
          [0, 3.55, 0],
          [lado * 0.3, 4, 0],
          [lado * BRAZO, 4.12, 0],
          [lado * BRAZO, CAMPANA + 0.26, 0],
        ],
        0.03,
        HIERRO,
        4,
      ),
      torno(
        [lado * BRAZO, CAMPANA, 0],
        [
          [0.31, 0],
          [0.26, 0.08],
          [0.12, 0.22],
          [0.05, 0.36],
        ],
        8,
        HIERRO,
      ),
    ]),
  ],
  solidos: [{ en: [0, 0], radio: 0.22 }],
};
/** Va aparte porque es lo único que brilla de noche. */
const bombillos: Modelo = {
  piezas: [-1, 1].map((lado) =>
    torno(
      [lado * BRAZO, CAMPANA, 0],
      [
        [0, -0.12],
        [0.15, -0.08],
        [0.22, 0.01],
        [0, 0.02],
      ],
      6,
      0xe8e4d6,
    ),
  ),
  brillo: 0.9,
  focos: [-1, 1].map((lado) => ({
    grupo: 'calle',
    en: [lado * BRAZO, 0] as const,
    radio: 12,
    fuerza: 0.45,
    lampara: { altura: CAMPANA - 0.03, radio: 0.13 },
  })),
};

// --- La reja ---

const BLANCO = 0xe9e4d8;
const REMATE = 0x6b665c;
const TRAMO = 3.87;
const ALTO = 2;

/** Los de una reja de hierro, entre dos pilares. */
export const barrotes = (desde: number, hasta: number, cada: number, color = HIERRO): Pieza[] => {
  const cuantos = Math.round((hasta - desde) / cada);
  return [
    ...[0.25, ALTO - 0.2].map((y) =>
      caja([(desde + hasta) / 2, y, 0], [hasta - desde, 0.05, 0.04], color),
    ),
    ...Array.from({ length: cuantos }, (_, i) => {
      const x = desde + ((i + 0.5) * (hasta - desde)) / cuantos;
      return vara(
        [
          [x, 0.05, 0],
          [x, ALTO, 0],
        ],
        0.014,
        color,
        3,
      );
    }),
  ];
};
const pilarBajo = (x: number) =>
  torno(
    [x, 0, 0],
    [
      [0.32, 0],
      [0.32, 0.16],
      [0.24, 0.2],
      [0.22, 2.05],
      [0.3, 2.12],
      [0.3, 2.22],
      [0.1, 2.28],
      [0.2, 2.42],
      [0.16, 2.58],
      [0, 2.66],
    ],
    8,
    BLANCO,
  );
export const enFila = (desde: number, hasta: number) => {
  const tramos = Math.round((hasta - desde) / 0.55);
  return Array.from({ length: tramos + 1 }, (_, i) => ({
    en: [desde + (i * (hasta - desde)) / tramos, 0] as const,
    radio: 0.32,
  }));
};

const reja: Modelo = {
  piezas: [pilarBajo(0), ...barrotes(0.2, TRAMO, 0.17, AZUL_NOCHE)],
  lejos: [{ desde: 25, piezas: [pilarBajo(0), ...barrotes(0.2, TRAMO, 0.4, AZUL_NOCHE)] }],
  solidos: enFila(0, TRAMO),
};

/** Metros del centro a cada par de pilares grandes. */
const [ADENTRO, AFUERA] = [1.9, 4.1];
const PEGADO = 0.56;
const pilarGrande = (x: number): Pieza[] => [
  caja([x, 1.5, 0], [0.72, 3, 0.72], BLANCO),
  caja([x, 0.2, 0], [0.86, 0.4, 0.86], BLANCO),
  caja([x, 3.1, 0], [1, 0.22, 1], BLANCO),
  torno(
    [x, 3.2, 0],
    [
      [0.36, 0],
      [0.3, 0.15],
      [0.2, 0.25],
      [0.12, 1],
      [0, 1.1],
    ],
    6,
    REMATE,
  ),
];
const porton = (cada: number): Pieza[] => [
  ...[-AFUERA, -ADENTRO, ADENTRO, AFUERA].flatMap(pilarGrande),
  // Cada pilar grande lleva pegados uno o dos de los bajos.
  ...[ADENTRO + PEGADO, AFUERA - PEGADO, AFUERA + PEGADO].flatMap((x) => [
    pilarBajo(-x),
    pilarBajo(x),
  ]),
  ...barrotes(-AFUERA + PEGADO, -ADENTRO - PEGADO, cada, AZUL_NOCHE),
  ...barrotes(ADENTRO + PEGADO, AFUERA - PEGADO, cada, AZUL_NOCHE),
  // Las dos hojas, abiertas hacia adentro.
  ...[-1, 1].flatMap((lado): Pieza[] => [
    ...[0.15, 1.4, 2.7].map((y) =>
      caja([lado * (ADENTRO - 0.45), y, -1.4], [0.05, 0.06, 2.1], AZUL_NOCHE),
    ),
    ...Array.from({ length: Math.round(2 / cada) }, (_, i) =>
      caja([lado * (ADENTRO - 0.45), 1.4, -0.4 - i * cada], [0.03, 2.6, 0.03], AZUL_NOCHE),
    ),
  ]),
  // El arco de hierro, con sus rollos.
  vara(
    [
      [-ADENTRO + 0.3, 2.95, 0],
      [-1.5, 3.05, 0],
      [-0.7, 3.5, 0],
      [0, 3.72, 0],
      [0.7, 3.5, 0],
      [1.5, 3.05, 0],
      [ADENTRO - 0.3, 2.95, 0],
    ],
    0.04,
    AZUL_NOCHE,
    4,
  ),
  caja([0, 2.8, 0], [ADENTRO * 2 - 0.6, 0.07, 0.05], AZUL_NOCHE),
  ...[-1.9, -1.2, -0.5, 0.5, 1.2, 1.9].map((x) =>
    vara(
      [
        [x - 0.24, 2.82, 0],
        [x - 0.2, 3.02, 0],
        [x, 3.06 + (Math.abs(x) < 1 ? 0.35 : 0), 0],
        [x + 0.2, 3.02, 0],
        [x + 0.24, 2.82, 0],
      ],
      0.022,
      AZUL_NOCHE,
      3,
    ),
  ),
];
const portada: Modelo = {
  piezas: porton(0.17),
  lejos: [{ desde: 25, piezas: porton(0.4) }],
  solidos: [...enFila(-AFUERA, -ADENTRO), ...enFila(ADENTRO, AFUERA)],
};

export const modelosDeSanFrancisco: Readonly<Record<string, Modelo>> = {
  'estatua-de-camilo-torres': camiloTorres,
  'banca-san-francisco': banca,
  'farol-san-francisco': farol,
  'bombillos-san-francisco': bombillos,
  'reja-del-convento': reja,
  'portada-del-convento': portada,
};

type Sitio = readonly [norte: number, haciaLaPlazoleta: number];
/** En fila junto a la calle 4, y dos al pie de las palmas. */
const BANCAS: readonly Sitio[] = [
  [4.6, 6],
  [4.6, 10.5],
  [4.6, 15],
  [4.6, 20.5],
  [21.4, 9.4],
  [21.4, 20.6],
];
const FAROLES: readonly Sitio[] = [
  [3.4, 8.2],
  [3.4, 17.8],
  [17.6, 27.4],
  [22.3, 7],
  [22.3, 18.4],
];
const PUERTA = 80.7;
/** El borde de la reja, en línea con el muro de la iglesia. */
const LINEA = 0.75;

export const objetosDeSanFrancisco: readonly Objeto[] = [
  {
    id: 'estatua-de-camilo-torres',
    modelo: 'estatua-de-camilo-torres',
    en: [-76.608347, 2.443228],
    giro: SUR,
  },
  ...BANCAS.map(
    ([norte, sale], i): Objeto => ({
      id: `banca-san-francisco-${i + 1}`,
      modelo: 'banca-san-francisco',
      en: enSanFrancisco(norte, -sale),
      giro: norte > 12 ? SUR : NORTE,
    }),
  ),
  ...['farol', 'bombillos'].flatMap((cual) =>
    FAROLES.map(
      ([norte, sale], i): Objeto => ({
        id: `${cual}-san-francisco-${i + 1}`,
        modelo: `${cual}-san-francisco`,
        en: enSanFrancisco(norte, -sale),
        giro: SUR,
      }),
    ),
  ),
  {
    id: 'portada-del-convento',
    modelo: 'portada-del-convento',
    en: enSanFrancisco(LINEA, PUERTA),
    giro: SUR,
  },
  // De cada pilar sale un tramo hacia la puerta.
  ...[0, 1, 2, 3, 4].map(
    (i): Objeto => ({
      id: `reja-del-convento-oriente-${i + 1}`,
      modelo: 'reja-del-convento',
      en: enSanFrancisco(LINEA, PUERTA - AFUERA - TRAMO * (i + 1)),
      giro: NORTE,
    }),
  ),
  ...[0, 1, 2, 3].map(
    (i): Objeto => ({
      id: `reja-del-convento-occidente-${i + 1}`,
      modelo: 'reja-del-convento',
      en: enSanFrancisco(LINEA, PUERTA + AFUERA + TRAMO * (i + 1)),
      giro: SUR,
    }),
  ),
];
