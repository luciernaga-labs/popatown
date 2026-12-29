import type { Detalle, Medida, Pieza } from '@popatown/core';
import { COLOMBIA, escudos, faroles } from './adornos.ts';
import { placaDeSudameris } from './letreros.ts';
import type { Receta } from './receta.ts';

// Medidas de la ficha 05: fotos de Hernan Vanegas (29-07-2022) y Bernard Gagnon (01-2020), escaladas
// con el ancho. Error esperado: 7 %. Las rejas de las ventanas están pendientes.

/** Los siete ejes, de occidente a oriente. */
const [EJE_1, EJE_2, EJE_3, EJE_4, EJE_5, EJE_6, EJE_7] = [10.9, 7.6, 4.2, 0.3, -3.7, -7, -10.3];
const BALCONES = [EJE_2, EJE_6];
/** Lo que se hunden puertas y ventanas. Estimado: es el de las casas del costado occidental. */
const FONDO = 0.3;

/** Metros desde el asta y los pliegues que ya trae sin viento. */
const ONDAS = [
  [0, 0],
  [0.4, 0.12],
  [0.8, 0.15],
  [1.4, -0.1],
  [1.75, 0.01],
  [2.1, 0.12],
] as const;

/** Asta detrás del antepecho, con la bandera extendida hacia el oriente. Lo que se mete en el techo es estimado. */
const BANDERA: Detalle = {
  tipo: 'adorno',
  en: [1.2],
  base: 9.5,
  piezas: [
    {
      forma: 'tubo',
      puntos: [
        [[0, 0, -1.2], 0.05],
        [[0, 7.1, -1.2], 0.03],
      ],
      lados: 3,
      color: 0x8a8d90,
    },
    // La franja amarilla ocupa la mitad.
    ...COLOMBIA.franjas.map((color, i): Pieza => {
      const orilla = (alto: number) =>
        ONDAS.map(([lejos, fuera]): Medida => [-lejos, 6.6 - alto - lejos * 0.22, fuera - 1.2]);
      const [arriba = 0, abajo = 0] =
        [
          [0, 0.8],
          [0.8, 1.2],
          [1.2, 1.6],
        ][i] ?? [];
      return { forma: 'lamina', filas: [orilla(arriba), orilla(abajo)], alViento: true, color };
    }),
  ],
};

const cornisas: readonly Detalle[] = [
  { tipo: 'relieve', base: 0, alto: 0.6, vuelo: 0.06 },
  // Franja de tres molduras entre los dos pisos.
  { tipo: 'relieve', base: 4.6, alto: 0.2, vuelo: 0.14 },
  { tipo: 'relieve', base: 4.8, alto: 0.3, vuelo: 0.08 },
  { tipo: 'relieve', base: 5.1, alto: 0.25, vuelo: 0.22 },
  { tipo: 'relieve', base: 9.2, alto: 0.35, vuelo: 0.35, denticulos: true },
  { tipo: 'relieve', base: 10.85, alto: 0.15, vuelo: 0.12 },
];

const frente: readonly Detalle[] = [
  ...cornisas,
  ...arco([EJE_1, EJE_5, EJE_6, EJE_7], 1.3, 0, 3.3),
  // Estos dos arcos son ventanas. Su alféizar es estimado.
  ...arco([EJE_2, EJE_3], 1.3, 0.7, 2.6),
  ...arco([EJE_4], 2, 0, 3.6),
  ...ventana([EJE_1, EJE_3, EJE_5, EJE_7]),
  // Balcones laterales, entre pilastras y bajo un frontón curvo.
  { tipo: 'vano', en: BALCONES, ancho: 1.1, base: 5.35, alto: 2.8, forma: 'arco', fondo: FONDO },
  {
    tipo: 'relieve',
    en: BALCONES.flatMap((eje) => [eje - 1.62, eje + 1.62]),
    ancho: 0.45,
    base: 5.35,
    alto: 2.95,
    vuelo: 0.15,
  },
  {
    tipo: 'silueta',
    en: BALCONES,
    base: 8.3,
    puntos: [
      [-2, 0],
      [-2, 0.15],
      [-1.4, 0.56],
      [-0.7, 0.82],
      [0, 0.9],
      [0.7, 0.82],
      [1.4, 0.56],
      [2, 0.15],
      [2, 0],
    ],
    vuelo: 0.25,
    fondo: 0,
  },
  // Balcón central: un arco entre dos huecos rectos.
  { tipo: 'vano', en: [EJE_4], ancho: 1.1, base: 5.35, alto: 2.8, forma: 'arco', fondo: FONDO },
  {
    tipo: 'vano',
    en: [EJE_4 - 1.05, EJE_4 + 1.05],
    ancho: 0.5,
    base: 5.35,
    alto: 2.2,
  },
  balcon(BALCONES, 2.4, 8),
  // Ancho estimado; la cantidad de balaustres sigue a los laterales.
  balcon([EJE_4], 2.8, 9),
  // Tres escudos, el del medio más alto. Tamaño y altura estimados.
  escudos([EJE_4 - 1.05, EJE_4 + 1.05], 8.05, 0.5, 0.65, 0xf0ece5),
  escudos([EJE_4], 8.38, 0.6, 0.6, 0xf0ece5),
  // Un farol a la izquierda de cada eje. Cantidad, lugar y tamaño estimados.
  faroles(
    [EJE_1, EJE_2, EJE_3, EJE_4, EJE_5, EJE_6, EJE_7].map((eje) => eje - 1.65),
    2.7,
  ),
  // Remates sobre el antepecho. El alto del central es estimado.
  remate(BALCONES, 2.3, 0.6, 0.9),
  remate([EJE_4], 1.6, 0.8, 1.2),
  BANDERA,
  ...placaDeSudameris(EJE_7),
];

/** Lo que asoma hacia el atrio, 4,5 m, está en la punta norte de un muro que sigue pegado a la Catedral. */
const RINCON = { en: 29.82 / 2 - 2.25, ancho: 4.5 };
const costado: readonly Detalle[] = [
  ...cornisas.map((cornisa) => ({ ...cornisa, en: [RINCON.en], ancho: RINCON.ancho })),
  ...arco([RINCON.en], 1.3, 0, 3.3),
  ...ventana([RINCON.en]),
];

export const palacio: Receta = {
  // Le cede 1,1 m a la Torre y pierde el saliente del centro, que en OpenStreetMap mide 1,2 m. En las
  // fotos sale 0,2 o 0,3 m: está pendiente.
  contorno: [
    [-76.6068111, 2.4414901],
    [-76.6065997, 2.4414187],
    [-76.6066128, 2.4413804],
    [-76.6066866, 2.4411653],
    [-76.6069027, 2.4412392],
    [-76.6068869, 2.4412855],
    [-76.6069522, 2.4413078],
    [-76.6069037, 2.44145],
    [-76.6068331, 2.4414256],
  ],
  altura: 9.55,
  fachada: {
    techo: 'teja',
    antepecho: 1.45,
    colores: { muro: 0xf0ece5, piedra: 0xf0ece5, carpinteria: 0x201d16 },
    frentes: [
      { mira: 'norte', pisos: [], detalles: frente },
      { mira: 'oriente', pisos: [], detalles: costado },
    ],
  },
};

/** Balcón de mampostería sobre ménsulas. El vuelo es estimado. */
function balcon(en: readonly number[], ancho: number, cantidad: number): Detalle {
  return {
    tipo: 'baranda',
    en,
    ancho,
    base: 5.35,
    alto: 0.8,
    material: 'balaustres',
    vuelo: 0.6,
    cantidad,
    mensula: true,
  };
}

function arco(en: readonly number[], ancho: number, base: number, alto: number): Detalle[] {
  return [
    { tipo: 'vano', en, ancho, base, alto, forma: 'arco', marco: { ancho: 0.3 }, fondo: FONDO },
  ];
}

/** Ventana del segundo piso, con su frontón partido y el medallón. */
function ventana(en: readonly number[]): Detalle[] {
  return [
    { tipo: 'vano', en, ancho: 1.08, base: 6.2, alto: 1.6, marco: { ancho: 0.2 }, fondo: FONDO },
    {
      tipo: 'silueta',
      en,
      base: 8,
      puntos: [
        [-1, 0],
        [-1, 0.12],
        [-0.4, 0.55],
        [-0.28, 0.3],
        [-0.22, 0.6],
        [0, 0.75],
        [0.22, 0.6],
        [0.28, 0.3],
        [0.4, 0.55],
        [1, 0.12],
        [1, 0],
      ],
      vuelo: 0.18,
      fondo: 0,
    },
  ];
}

/** Sube sobre el antepecho con el borde en un pico muy bajo. */
function remate(en: readonly number[], mitad: number, orilla: number, centro: number): Detalle {
  return {
    tipo: 'silueta',
    en,
    base: 11,
    puntos: [
      [-mitad, 0],
      [-mitad, orilla],
      [0, centro],
      [mitad, orilla],
      [mitad, 0],
    ],
    vuelo: 0.1,
  };
}
