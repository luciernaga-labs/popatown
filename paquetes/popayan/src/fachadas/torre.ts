import type { Detalle, Rumbo } from '@popatown/core';
import { faroles } from './adornos.ts';
import type { Receta } from './receta.ts';

// Medidas de la ficha 05: fotos de Bernard Gagnon (19-01-2020) y Gersonparra11 (2013), escaladas con
// el ancho, y una de Alejandro (29-12-2026), ya restaurada. Error esperado: 7 %. El techo se cayó en parte el
// 13-09-2024; en la foto de Alejandro está otra vez completo.

const REPISA = 0x8a6e54;
/** Más clara que en la foto, donde ya estaba a la sombra: el motor la vuelve a oscurecer. */
const CORNISA = 0x8c7a66;
const SIN_REVOQUE = 0x8a7c6b;
const JUNTA = 0x6a5f52;
const TABLERO = 0x252420;
const BARROTE = 0x4a4239;
/** Bronce con verdín. Color estimado. */
const BRONCE = 0x5b5f56;
const BRONCE_OSCURO = 0x3f3f3c;
const BOLA = 0x55534b;

type Punto = readonly [lado: number, alto: number];
/** Un vano del campanario, con lo que cuelga y lo que se cruza adentro. */
interface Arco {
  readonly en: number;
  readonly dentro?: readonly Detalle[];
}

const BASE_ARCO = 12.15;

/** La parte alta, igual en las cuatro caras. */
const campanario = (arcos: readonly [Arco, Arco]): readonly Detalle[] => [
  { tipo: 'relieve', base: 11.5, alto: 0.15, vuelo: 0.08, color: REPISA },
  { tipo: 'relieve', base: 11.65, alto: 0.2, vuelo: 0.18, color: REPISA },
  ...arcos.map(
    ({ en, dentro = [] }): Detalle => ({
      tipo: 'vano',
      en: [en],
      ancho: 1.3,
      base: BASE_ARCO,
      alto: 3,
      forma: 'arco',
      abierto: true,
      dentro,
    }),
  ),
  // Impostas a los lados de los arcos.
  {
    tipo: 'relieve',
    en: arcos.flatMap(({ en }) => [en - 0.9, en + 0.9]),
    ancho: 0.5,
    base: 14.5,
    alto: 0.08,
    vuelo: 0.09,
    color: REPISA,
  },
  // Pilastras: dos por esquina y un par en el centro. Su lugar exacto es estimado.
  {
    tipo: 'relieve',
    en: [-3.85, -3.1, -0.4, 0.5, 3.1, 3.85],
    ancho: 0.4,
    base: 11.85,
    alto: 4.55,
    vuelo: 0.07,
  },
  { tipo: 'relieve', base: 15.8, alto: 0.07, vuelo: 0.09, color: REPISA },
  // La cornisa sale en tres escalones.
  { tipo: 'relieve', base: 16.4, alto: 0.18, vuelo: 0.09, color: CORNISA },
  { tipo: 'relieve', base: 16.58, alto: 0.18, vuelo: 0.17, color: CORNISA },
  { tipo: 'relieve', base: 16.76, alto: 0.19, vuelo: 0.25, color: CORNISA },
];

const cara = (mira: Rumbo, arcos: readonly [Arco, Arco], ...propios: readonly Detalle[]) => ({
  mira,
  pisos: [],
  detalles: [...campanario(arcos), ...propios],
});

/** Arcos de los otros lados, a la misma distancia del centro. */
const LISOS = [{ en: -1.55 }, { en: 1.55 }] as const;
/**
 * Las campanas cuelgan de una viga a la altura de las impostas. Los puntales se midieron en la foto de
 * Bernard Gagnon; su grosor y cuánto se meten son estimados.
 */
const CON_CAMPANAS = [
  {
    en: -1.5,
    dentro: [
      viga(),
      campana(0.45, 0.55, 13.9, BRONCE),
      puntal([-0.63, 0.53], [0.4, 1.45]),
      puntal([-0.26, 0], [0.25, 1.1]),
    ],
  },
  {
    en: 1.6,
    dentro: [
      viga(),
      campana(0.7, 0.7, 13.6, BRONCE_OSCURO),
      puntal([-0.63, 1.35], [0.6, 0.2]),
      puntal([-0.6, 0.92], [-0.12, 0]),
    ],
  },
] as const;

/** Metros del muro norte al centro de la torre. */
const AL_CENTRO = 4.2;
/** La bola, la cruz y la veleta de la cúspide. */
const REMATE: readonly Detalle[] = [
  {
    tipo: 'torneado',
    en: [0],
    base: 19.05,
    separacion: -AL_CENTRO,
    perfil: [
      [0.18, 0],
      [0.3, 0.2],
      [0.3, 0.55],
      [0.18, 0.78],
      [0, 0.85],
    ],
    color: BOLA,
  },
  enLaCuspide(cruz(0.3, 1.02, 1.35, 0.03)),
  // Los tres brazos de la cruz terminan en flor; aquí, en un rombo.
  ...(
    [
      [-0.3, 1.02],
      [0.3, 1.02],
      [0, 1.35],
    ] as const
  ).map(([x, y]) =>
    enLaCuspide([
      [x - 0.08, y],
      [x, y + 0.08],
      [x + 0.08, y],
      [x, y - 0.08],
    ]),
  ),
  // La veleta: una figura a un lado y una flecha al otro. En la foto no se distingue qué es la figura.
  enLaCuspide([
    [-0.26, 0.22],
    [-0.28, 0.5],
    [-0.16, 0.58],
    [-0.03, 0.44],
    [0.2, 0.52],
    [0.18, 0.62],
    [0.32, 0.56],
    [0.24, 0.44],
    [-0.03, 0.36],
    [-0.12, 0.3],
  ]),
];

export const torre: Receta = {
  // OpenStreetMap le da 7,2 m de frente. En las fotos mide 8,3 m, casi cuadrada.
  contorno: [
    [-76.6068791, 2.4415218],
    [-76.6068086, 2.4414974],
    [-76.6068331, 2.4414256],
    [-76.6069037, 2.44145],
  ],
  // El borde del alero queda a 17 m y la cúspide a 19,2 m.
  altura: 17.38,
  fachada: {
    techo: 'teja',
    colores: { muro: 0xf1eee8, techo: 0x8c725b, carpinteria: TABLERO },
    frentes: [
      cara(
        'norte',
        CON_CAMPANAS,
        {
          tipo: 'vano',
          en: [-1.2, 1.2],
          ancho: 0.6,
          base: 7.3,
          alto: 1.2,
          fondo: 0.3,
          dentro: [7.5, 7.72, 7.94, 8.16, 8.38].map(barrote),
        },
        {
          tipo: 'relieve',
          en: [0],
          ancho: 1.53,
          base: 12.335,
          alto: 1.53,
          vuelo: 0.1,
          color: TABLERO,
        },
        // Una sola aguja, con una media luna en la cola: en siete fotos, de 2005 a 2026, la punta y la cola van
        // siempre en línea recta. Solo se ve reloj en este lado.
        { tipo: 'reloj', en: [0], base: 13.1, radio: 0.675, agujas: 1 },
        // Farol sobre el tablero.
        faroles([0], 13.88, 0.45),
        ...REMATE,
        // Ventana al muro: el revoque se quitó a propósito y se ven las hiladas. El lado izquierdo es
        // estimado: en la foto lo tapa una persona.
        {
          tipo: 'silueta',
          en: [0.65],
          base: 0.55,
          puntos: [
            [-0.6, 0],
            [-0.6, 0.5],
            [-0.35, 1.05],
            [-0.15, 1.15],
            [0.6, 0.8],
            [0.6, 0],
          ],
          vuelo: 0.01,
          fondo: 0,
          color: SIN_REVOQUE,
        },
        ...[0.72, 0.92, 1.12, 1.32].map(
          (base): Detalle => ({
            tipo: 'relieve',
            en: [0.65],
            ancho: base > 1.1 ? 1 : 1.18,
            base,
            alto: 0.025,
            vuelo: 0.018,
            color: JUNTA,
          }),
        ),
        {
          tipo: 'relieve',
          en: [0.35],
          ancho: 0.18,
          base: 1.95,
          alto: 0.18,
          vuelo: 0.02,
          color: 0xc9c2b4,
        },
      ),
      cara(
        'occidente',
        LISOS,
        { tipo: 'vano', en: [0], ancho: 0.25, base: 9.85, alto: 0.9, fondo: 0.3 },
        // Puerta baja hacia el sur. Medida y lugar estimados.
        { tipo: 'vano', en: [3], ancho: 1, base: 0, alto: 2, fondo: 0.3 },
        // Farol y placa junto a la esquina del parque, en la foto de Alejandro.
        faroles([-3.5], 2.75, 0.55),
        {
          tipo: 'relieve',
          en: [-3.95],
          ancho: 0.22,
          base: 2.9,
          alto: 0.32,
          vuelo: 0.03,
          color: TABLERO,
        },
      ),
      cara('oriente', LISOS),
      // No hay foto de este lado: se repiten los arcos.
      cara('sur', LISOS),
    ],
  },
};

function barrote(base: number): Detalle {
  return { tipo: 'relieve', en: [0], ancho: 0.6, base, alto: 0.05, vuelo: 0.12, color: BARROTE };
}

function campana(ancho: number, alto: number, base: number, color: number): Detalle {
  const radio = ancho / 2;
  return {
    tipo: 'torneado',
    en: [0],
    base,
    separacion: 0,
    perfil: [
      [0, 0],
      [radio, 0],
      [radio * 0.72, alto * 0.25],
      [radio * 0.6, alto * 0.7],
      [radio * 0.4, alto * 0.95],
      [0, alto],
    ],
    color,
  };
}

function viga(): Detalle {
  return {
    tipo: 'silueta',
    en: [0],
    base: 14.5,
    puntos: [
      [-0.65, 0],
      [-0.65, 0.1],
      [0.65, 0.1],
      [0.65, 0],
    ],
    vuelo: 0.05,
    fondo: 0.05,
    color: TABLERO,
  };
}

/** Una barra inclinada detrás de la campana, con las puntas cortadas a plomo. */
function puntal([x0, y0]: Punto, [x1, y1]: Punto): Detalle {
  const GROSOR = 0.12;
  const alto = (GROSOR * Math.hypot(x1 - x0, y1 - y0)) / (x1 - x0);
  return {
    tipo: 'silueta',
    en: [0],
    base: BASE_ARCO,
    puntos: [
      [x0, y0],
      [x0, y0 + alto],
      [x1, y1 + alto],
      [x1, y1],
    ],
    vuelo: -0.6,
    fondo: 0.72,
    color: TABLERO,
  };
}

/** Una lámina de hierro de pie sobre la bola, en el centro de la torre. */
function enLaCuspide(puntos: readonly Punto[]): Detalle {
  return {
    tipo: 'silueta',
    en: [0],
    base: 19.85,
    puntos,
    vuelo: 0.03 - AL_CENTRO,
    fondo: AL_CENTRO + 0.03,
    color: TABLERO,
  };
}

function cruz(brazo: number, cruce: number, alto: number, mitad: number): readonly Punto[] {
  return [
    [-mitad, 0],
    [-mitad, cruce - mitad],
    [-brazo, cruce - mitad],
    [-brazo, cruce + mitad],
    [-mitad, cruce + mitad],
    [-mitad, alto],
    [mitad, alto],
    [mitad, cruce + mitad],
    [brazo, cruce + mitad],
    [brazo, cruce - mitad],
    [mitad, cruce - mitad],
    [mitad, 0],
  ];
}
