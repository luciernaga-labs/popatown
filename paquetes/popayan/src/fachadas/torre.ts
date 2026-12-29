import type { Detalle, Rumbo } from '@popatown/core';
import type { Receta } from './receta.ts';

// Medidas de la ficha 05: fotos de Bernard Gagnon (19-01-2020) y Gersonparra11 (2013), escaladas con
// el ancho. Error esperado: 7 %. Se dibuja completa, como estaba antes de la caída de teja de 2024.

const REPISA = 0x8a6e54;
const CORNISA = 0x5a4735;
const TABLERO = 0x252420;

/** La parte alta, igual en las cuatro caras. */
const campanario = (arcos: readonly [number, number]): readonly Detalle[] => [
  { tipo: 'relieve', base: 11.5, alto: 0.35, vuelo: 0.15, color: REPISA },
  // Faltan el hueco real, las campanas y los puntales.
  { tipo: 'vano', en: arcos, ancho: 1.3, base: 12.15, alto: 3, forma: 'arco' },
  // Impostas a los lados de los arcos.
  {
    tipo: 'relieve',
    en: [arcos[0] - 0.9, arcos[1] + 0.9],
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

const cara = (mira: Rumbo, arcos: readonly [number, number], ...propios: readonly Detalle[]) => ({
  mira,
  pisos: [],
  detalles: [...campanario(arcos), ...propios],
});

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
        [-1.5, 1.6],
        { tipo: 'vano', en: [-1.2, 1.2], ancho: 0.6, base: 7.3, alto: 1.2 },
        {
          tipo: 'relieve',
          en: [0],
          ancho: 1.53,
          base: 12.335,
          alto: 1.53,
          vuelo: 0.1,
          color: TABLERO,
        },
        { tipo: 'reloj', en: [0], base: 13.1, radio: 0.675 },
      ),
      cara(
        'occidente',
        [-1.55, 1.55],
        { tipo: 'vano', en: [0], ancho: 0.25, base: 9.85, alto: 0.9 },
        // Puerta baja hacia el sur. Medida y lugar estimados.
        { tipo: 'vano', en: [3], ancho: 1, base: 0, alto: 2 },
      ),
      cara('oriente', [-1.55, 1.55]),
      // No hay foto de este lado: se repiten los arcos.
      cara('sur', [-1.55, 1.55]),
    ],
  },
};
