import type { Medida, Modelo, Pieza, Tonos } from '@popatown/core';

/**
 * Monumento a Caldas como estaba en julio de 2025, sin cadenas. Las medidas salen de una foto con la
 * escala supuesta de dos personas: el margen es de 8 % para todo a la vez. Faltan las letras.
 * La isla de abajo la dibuja el trazado del parque.
 */
const ROJO = 0xb04a36;
const VERDE = 0x5d6f44;
const GRIS = 0x918a7a;
const DORADO = 0xb87340;
const HIERRO = 0x1d1d1f;
/** Más claro que en la foto: aquí casi siempre queda a la sombra de las araucarias. */
const BRONCE = 0x5a6e69;
const PATINA: Tonos = { arriba: 0xa3b5b2, abajo: 0x2c363b };
/** Donde pisa la figura. */
const SUELAS = 3.14;

/** Un bloque cuadrado: cada paso es un ancho a una altura. */
const bloque = (
  color: number,
  ...pasos: readonly (readonly [ancho: number, y: number])[]
): Pieza => ({
  forma: 'torno',
  pie: [0, 0, 0],
  perfil: pasos.map(([ancho, y]) => [ancho / Math.SQRT2, y]),
  lados: 4,
  color,
});
const caja = (centro: Medida, medidas: Medida, color: number): Pieza => ({
  forma: 'caja',
  centro,
  medidas,
  color,
});

const pedestal: readonly Pieza[] = [
  bloque(0xb89250, [3.15, 0], [3.15, 0.6]),
  bloque(0xbead94, [3.15, 0.6], [2, 0.6]),
  bloque(ROJO, [2.08, 0.6], [2.08, 0.8]),
  bloque(VERDE, [2.04, 0.8], [2.12, 0.83], [2.12, 0.91], [2.04, 0.94], [1.9, 0.94]),
  bloque(ROJO, [1.98, 0.94], [1.87, 0.98], [1.8, 1.04], [1.78, 1.1]),
  bloque(GRIS, [1.7, 1.1], [1.81, 1.1], [1.81, 2.24], [1.5, 2.24]),
  bloque(ROJO, [1.58, 2.24], [1.58, 2.34]),
  bloque(VERDE, [1.58, 2.34], [1.7, 2.37], [1.72, 2.43], [1.7, 2.49], [1.64, 2.52], [1.3, 2.52]),
  bloque(ROJO, [1.42, 2.52], [1.24, 2.56], [1.12, 2.62], [1.06, 2.69], [1.06, 3.02], [0.8, 3.02]),
  bloque(0x5a6662, [0.9, 3.02], [0.9, SUELAS], [0, SUELAS]),
];

/** Al frente y atrás: ménsulas, panel, moño con dos ramas y bloque de fechas. */
const adornos = [1, -1].flatMap((lado): Pieza[] => {
  const rama = (hacia: 1 | -1): Pieza => ({
    forma: 'tubo',
    puntos: [
      [[0.03 * hacia, 2.46, 0.9 * lado], 0.05],
      [[0.18 * hacia, 2.53, 0.92 * lado], 0.06],
      [[0.34 * hacia, 2.46, 0.92 * lado], 0.055],
      [[0.47 * hacia, 2.3, 0.89 * lado], 0.02],
    ],
    lados: 6,
    redondo: true,
    color: DORADO,
  });
  return [
    ...[-0.62, 0.62].flatMap((x) =>
      [-0.1, 0, 0.1].map((corrido) =>
        caja([x + corrido, 1.03, 0.93 * lado], [0.07, 0.14, 0.1], VERDE),
      ),
    ),
    caja([0, 1.66, 0.905 * lado], [1.48, 0.8, 0.05], 0xc39357),
    caja([0, 1.66, 0.92 * lado], [1.22, 0.6, 0.05], 0xa18865),
    rama(1),
    rama(-1),
    {
      forma: 'tubo',
      puntos: [
        [[0, 2.36, 0.91 * lado], 0.07],
        [[0, 2.52, 0.91 * lado], 0.07],
      ],
      lados: 6,
      redondo: true,
      color: DORADO,
    },
    caja([0, 2.855, 0.53 * lado], [0.83, 0.33, 0.06], VERDE),
    caja([0, 2.855, 0.54 * lado], [0.73, 0.23, 0.06], 0xbead94),
  ];
});

/** Rama de laurel en forma de C, en los costados norte y sur. */
const laureles = [1, -1].map(
  (lado): Pieza => ({
    forma: 'tubo',
    puntos: Array.from({ length: 9 }, (_, i) => {
      const angulo = ((50 + i * 32.5) * Math.PI) / 180;
      const grueso = 0.02 + 0.035 * Math.sin((i / 8) * Math.PI);
      return [
        [0.91 * lado, 1.67 + Math.sin(angulo) * 0.3, Math.cos(angulo) * 0.3],
        grueso,
      ] as const;
    }),
    lados: 5,
    redondo: true,
    color: DORADO,
  }),
);

/** Hojas doradas en las esquinas de la cornisa y una roseta por lado en la base. */
const remates: readonly Pieza[] = [
  ...[1, -1].flatMap((x) =>
    [1, -1].map(
      (z): Pieza => ({
        forma: 'tubo',
        puntos: [
          [[0.85 * x, 2.33, 0.85 * z], 0.03],
          [[0.87 * x, 2.43, 0.87 * z], 0.07],
          [[0.8 * x, 2.54, 0.8 * z], 0.02],
        ],
        lados: 5,
        redondo: true,
        color: DORADO,
      }),
    ),
  ),
  ...[1, -1].flatMap((lado): Pieza[] => [
    caja([0, 0.87, 1.06 * lado], [0.13, 0.13, 0.05], DORADO),
    caja([1.06 * lado, 0.87, 0], [0.05, 0.13, 0.13], DORADO),
  ]),
];

type Parte = readonly [desde: Medida, hasta: Medida, radio: number, radioFinal?: number];

/** Medidas desde las suelas. +x es la izquierda de Caldas, que es la derecha de quien lo mira. */
const CUERPO: readonly Parte[] = [
  [[0, 2.38, 0.1], [0, 2.42, 0.05], 0.135],
  [[0, 2.3, 0.15], [0, 2.36, 0.09], 0.09, 0.12],
  [[0, 2.08, 0.02], [0, 2.28, 0.07], 0.1, 0.085],
  [[-0.13, 2.1, -0.02], [0.13, 2.1, -0.02], 0.12],
  [[-0.24, 1.97, 0], [0.24, 1.95, 0], 0.14],
  [[0, 1.9, 0.02], [0, 1.52, 0.02], 0.24, 0.2],
  // Brazo derecho, con la mano en el mentón.
  [[-0.33, 1.96, 0.02], [-0.31, 1.74, 0.2], 0.105, 0.09],
  [[-0.31, 1.74, 0.2], [-0.02, 2.05, 0.27], 0.085, 0.065],
  [[-0.02, 2.07, 0.27], [0.04, 2.18, 0.24], 0.06, 0.05],
  // Brazo izquierdo, caído.
  [[0.32, 1.93, 0], [0.42, 1.55, -0.03], 0.1, 0.085],
  [[0.42, 1.55, -0.03], [0.57, 1.27, 0.05], 0.08, 0.065],
  [[0.57, 1.27, 0.05], [0.62, 1.19, 0.08], 0.08, 0.055],
  [[-0.09, 1.42, 0.02], [0.1, 1.42, 0.03], 0.17],
  // Pierna izquierda, adelantada.
  [[0.1, 1.36, 0.05], [0.1, 0.82, 0.2], 0.135, 0.1],
  [[0.1, 0.82, 0.2], [0.14, 0.14, 0.25], 0.1, 0.075],
  [[0.14, 0.07, 0.24], [0.16, 0.05, 0.46], 0.07, 0.05],
  [[-0.1, 1.36, 0], [-0.16, 0.8, -0.02], 0.135, 0.1],
  [[-0.16, 0.8, -0.02], [-0.17, 0.14, -0.08], 0.1, 0.075],
  [[-0.17, 0.07, -0.08], [-0.24, 0.05, 0.14], 0.07, 0.05],
];
const GLOBO: readonly Parte[] = [
  [[0.22, 0.42, -0.3], [0.22, 0.42, -0.3], 0.25],
  [[0.22, 0.03, -0.3], [0.22, 0.16, -0.3], 0.13, 0.09],
];
const BASTON: Parte = [[0.9, 1.36, 0.45], [0.32, 0.82, -0.65], 0.018];
/** Culata y cañón. Lo propio de Popayán: las copias de Bogotá y Manizales no lo tienen. */
const FUSIL: readonly Parte[] = [
  [[-0.66, -0.05, 0.36], [-0.38, 0.06, 0.3], 0.075, 0.04],
  [[-0.38, 0.06, 0.3], [0.8, 0.2, 0.02], 0.028, 0.015],
];

const subir = ([x, y, z]: Medida): Medida => [x, y + SUELAS, z];
const fundir =
  (lados: number) =>
  ([desde, hasta, radio, radioFinal = radio]: Parte): Pieza => ({
    forma: 'tubo',
    puntos: [
      [subir(desde), radio],
      [subir(hasta), radioFinal],
    ],
    lados,
    redondo: true,
    color: BRONCE,
    tonos: PATINA,
  });

/** El faldón: rodea la espalda, deja 70° abiertos al frente y hace pliegues hacia el ruedo. */
function abrigo(filas: number, columnas: number): Pieza {
  const LARGO = 0.8;
  return {
    forma: 'lamina',
    color: BRONCE,
    tonos: PATINA,
    filas: Array.from({ length: filas }, (_, j) => {
      const t = j / (filas - 1);
      return Array.from({ length: columnas }, (_, i): Medida => {
        const angulo = ((125 + (290 * i) / (columnas - 1)) * Math.PI) / 180;
        const pliegue = 1 + 0.07 * t * Math.sin(angulo * 9);
        const [ancho, fondo] = [(0.21 + 0.19 * t) * pliegue, (0.17 + 0.13 * t) * pliegue];
        return subir([
          -0.05 * t + Math.cos(angulo) * ancho,
          1.5 - LARGO * t,
          -0.08 * t + Math.sin(angulo) * fondo,
        ]);
      });
    }),
  };
}

/** Hojas dobladas que cuelgan de la mano izquierda, con el borde irregular. */
const papeles: Pieza = {
  forma: 'lamina',
  color: 0x354242,
  tonos: PATINA,
  filas: [
    [-0.12, -0.05, 0.03, 0.12].map((x, i) => subir([0.6 + x, 1.2 - i * 0.01, 0.07 - x * 0.5])),
    [-0.17, -0.06, 0.05, 0.17].map((x, i) => subir([0.59 + x, 1, (i % 2) * 0.07 - x * 0.5])),
    [-0.16, -0.07, 0.06, 0.18].map((x, i) =>
      subir([0.58 + x, 0.8 + (i % 2) * 0.07, (i % 2) * 0.05 - x * 0.5]),
    ),
  ],
};

/** Tres por lado largo. Los de atrás no salen en las fotos: se suponen por simetría. */
const bolardos = (perfil: readonly (readonly [number, number])[], lados: number) =>
  [-2, 0, 2].flatMap((a) =>
    [-3.04, 3.04].flatMap((b): Pieza[] =>
      (
        [
          [a, 0, b],
          [b, 0, a],
        ] as const
      ).map((pie) => ({
        forma: 'torno',
        pie,
        perfil,
        lados,
        color: HIERRO,
      })),
    ),
  );

const deLejos: readonly Pieza[] = [
  bloque(0xb89250, [3.15, 0], [3.15, 0.6]),
  bloque(0xbead94, [3.15, 0.6], [1.9, 0.6]),
  bloque(ROJO, [2.08, 0.6], [2.08, 0.8]),
  bloque(VERDE, [2.12, 0.8], [2.12, 0.94]),
  bloque(ROJO, [1.98, 0.94], [1.78, 1.1]),
  bloque(GRIS, [1.81, 1.1], [1.81, 2.24], [1.5, 2.24]),
  bloque(VERDE, [1.72, 2.34], [1.72, 2.52], [1.3, 2.52]),
  bloque(ROJO, [1.42, 2.52], [1.06, 2.69], [1.06, 3.02], [0.8, 3.02]),
];
const PARTES_DE_LEJOS = [0, 5, 6, 7, 9, 10, 13, 14, 16, 17];

export const monumento: Modelo = {
  piezas: [
    ...pedestal,
    ...adornos,
    ...laureles,
    ...remates,
    ...[...CUERPO, ...GLOBO].map(fundir(12)),
    ...[BASTON, ...FUSIL].map(fundir(6)),
    abrigo(6, 25),
    papeles,
    ...bolardos(
      [
        [0.065, 0],
        [0.065, 0.3],
        [0.08, 0.32],
        [0.08, 0.36],
        [0.06, 0.38],
        [0.06, 0.52],
        [0.08, 0.54],
        [0.08, 0.6],
        [0.055, 0.655],
        [0, 0.68],
      ],
      8,
    ),
  ],
  lejos: [
    {
      desde: 25,
      piezas: [
        ...pedestal,
        ...adornos.filter(({ forma }) => forma === 'caja'),
        ...[...CUERPO, ...GLOBO, ...FUSIL].map(fundir(5)),
        fundir(3)(BASTON),
        abrigo(3, 13),
        papeles,
        ...bolardos(
          [
            [0.075, 0],
            [0.075, 0.6],
            [0, 0.68],
          ],
          4,
        ),
      ],
    },
    {
      desde: 100,
      piezas: [
        ...deLejos,
        ...[...CUERPO.filter((_, i) => PARTES_DE_LEJOS.includes(i)), ...GLOBO, ...FUSIL].map(
          fundir(3),
        ),
        abrigo(2, 5),
      ],
    },
  ],
  solidos: [{ en: [0, 0], radio: 3.3 }],
};
