import type { Coordenada, Detalle } from '@popatown/core';
import { barandas } from './casona.ts';
import type { Receta } from './receta.ts';

// Medidas de la ficha 05, tomadas con personas en las fotos: ±0,8 m en las alturas. Lo que dice
// «estimado» no se pudo medir.

const MURO = 0xf0ede6;
/** El de la casa vecina, igual que el vuelo: los dos son estimados. */
const ANCHO_DE_BALCON = 1.7;

/** La esquina de la carrera 6: 8,8 m sobre la calle 5 y 7 m de fondo, este último estimado. */
const ESQUINA: readonly Coordenada[] = [
  [-76.605993, 2.441262],
  [-76.6059166, 2.4412376],
  [-76.6059358, 2.4411777],
  [-76.6060144, 2.4412028],
];

/** El frente de la calle 5 va en la línea de la calle ya abierta, 3 m más atrás que en OpenStreetMap. */
const CONTORNO: readonly Coordenada[] = [
  [-76.605993, 2.441262],
  [-76.6059166, 2.4412376],
  [-76.6059389, 2.4411681],
  [-76.6057632, 2.4411049],
  [-76.605828, 2.4409246],
  [-76.6060819, 2.441016],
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
  barandas([balcon], ANCHO_DE_BALCON, 4.9, 1, 0.4),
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

export const ejesDe = (cantidad: number, cada: number) =>
  Array.from({ length: cantidad }, (_, i) => (i - (cantidad - 1) / 2) * cada);

/** Dos pisos: puertas abajo y puertas de balcón arriba. Los anchos y los vuelos son estimados. */
export function ala(cantidad: number, cada: number): readonly Detalle[] {
  const ejes = ejesDe(cantidad, cada);
  return [
    { tipo: 'vano', en: ejes, ancho: 1.4, base: 0, alto: 2.7 },
    { tipo: 'vano', en: ejes, ancho: 1.1, base: 3.85, alto: 2.3 },
    barandas(ejes, ANCHO_DE_BALCON, 3.85, 1, 0.4),
  ];
}

export const torreon: Receta = {
  contorno: CONTORNO,
  altura: 7.6,
  fachada: {
    techo: 'teja',
    colores: { muro: MURO, techo: 0x7a5440, carpinteria: 0x2a211b },
    frentes: [
      {
        mira: 'occidente',
        pisos: [],
        detalles: ala(7, 3.1),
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
