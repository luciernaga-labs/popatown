import type { Coordenada, Detalle } from '@popatown/core';
import type { Receta } from './receta.ts';

// Medidas de la ficha 05, tomadas con personas en las fotos: ±0,8 m en las alturas. Lo que dice
// «estimado» no se pudo medir. Las matas están pendientes.

const MURO = 0xf0ede6;
const OCRE = 0xa87b2e;
const GRIS = 0x95959e;

/** La esquina de la carrera 6: 8,8 m sobre la calle 5 y 7 m de fondo, este último estimado. */
const ESQUINA: readonly Coordenada[] = [
  [-76.605983, 2.4412894],
  [-76.6059087, 2.4412627],
  [-76.60593, 2.4412035],
  [-76.6060044, 2.4412302],
];

/** Tres pisos. Los anchos y el lugar de los vanos son estimados. */
const cara = (
  arcos: readonly number[],
  balcon: number,
  nichos: readonly number[],
): readonly Detalle[] => [
  {
    tipo: 'vano',
    en: arcos,
    ancho: 1.8,
    base: 0,
    alto: 3.4,
    forma: 'rebajado',
    fondo: 0.5,
  },
  { tipo: 'relieve', base: 4.55, alto: 0.3, vuelo: 0.25 },
  { tipo: 'vano', en: [balcon], ancho: 1.1, base: 4.9, alto: 2.3, fondo: 0.3 },
  balcones([balcon], 4.9),
  { tipo: 'relieve', en: [balcon], ancho: 1.7, base: 7.35, alto: 0.12, vuelo: 0.15 },
  { tipo: 'relieve', base: 7.75, alto: 0.3, vuelo: 0.25 },
  // Ventanas pequeñas al fondo de un nicho blanco.
  {
    tipo: 'vano',
    en: nichos,
    ancho: 1.4,
    base: 8.3,
    alto: 1.8,
    forma: 'rebajado',
    fondo: 0.5,
    color: MURO,
    dentro: [{ tipo: 'vano', en: [0], ancho: 0.8, base: 8.5, alto: 1.1 }],
  },
];

/** Balcón de hierro. El ancho y el vuelo son los de la casa vecina, estimados. */
function balcones(en: readonly number[], base: number): Detalle {
  return { tipo: 'baranda', en, ancho: 1.7, base, alto: 1, material: 'hierro', vuelo: 0.4 };
}

/** Dos pisos: puertas abajo y puertas de balcón arriba. Los anchos y los vuelos son estimados. */
function ala(cantidad: number, cada: number): readonly Detalle[] {
  const ejes = Array.from({ length: cantidad }, (_, i) => (i - (cantidad - 1) / 2) * cada);
  return [
    { tipo: 'vano', en: ejes, ancho: 1.4, base: 0, alto: 2.7 },
    { tipo: 'vano', en: ejes, ancho: 1.1, base: 3.85, alto: 2.3 },
    balcones(ejes, 3.85),
  ];
}

export const torreon: Receta = {
  altura: 7.6,
  fachada: {
    techo: 'teja',
    colores: { muro: MURO, techo: 0x7a5440, carpinteria: 0x2a211b },
    frentes: [
      {
        mira: 'norte',
        pisos: [],
        detalles: [
          ...ala(7, 3.03),
          // Franja bajo los balcones. Su alto es estimado.
          { tipo: 'relieve', base: 3.3, alto: 0.35, vuelo: 0.06, color: OCRE },
          // Portal de piedra en la puerta junto al torreón. Su grosor es estimado.
          {
            tipo: 'relieve',
            en: [9.08],
            ancho: 2.4,
            base: 0,
            alto: 3.1,
            vuelo: 0.12,
            borde: 0.33,
            color: GRIS,
          },
        ],
      },
      {
        mira: 'occidente',
        pisos: [],
        detalles: ala(8, 3.1),
      },
    ],
    cuerpos: [
      {
        contorno: ESQUINA,
        altura: 10.8,
        techo: 'teja',
        colores: { muro: MURO, techo: 0x7a5440, carpinteria: 0x2a211b },
        frentes: [
          { mira: 'norte', pisos: [], detalles: cara([-2, 2], 1, [-2, 2]) },
          { mira: 'occidente', pisos: [], detalles: cara([0], -1, [-1.6, 1.6]) },
        ],
      },
    ],
  },
};
