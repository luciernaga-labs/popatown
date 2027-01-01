import type { Edificio } from '@popatown/core';
import { enElMapa } from './lotes-del-molino.ts';

/** Metros por la carrera 6 desde la calle 6 hacia el sur, y metros desde su eje hacia el oriente. */
const enLaCarrera6 = (
  puntos: readonly (readonly [alSur: number, alOriente: number])[],
): Edificio['contorno'] =>
  enElMapa(
    puntos.map(([s, d]) => [-3.5 - s * 0.34943 + d * 0.93696, 159.7 + s * 0.93696 + d * 0.34943]),
  );

// El edificio comercial de la acera oriental, entre las calles 6 y 7. Se ve en las fotos y OpenStreetMap no lo trae. Las
// dos puntas salen de las fotos, ±3 m; el fondo es estimado. Va en dos lotes para que baje con la calle en un escalón.
export const lotesDeLaCarrera6: readonly Edificio[] = [
  {
    id: 'carrera-6-edificio-comercial',
    contorno: enLaCarrera6([
      [17, 5.6],
      [49.5, 5.6],
      [49.5, 22],
      [17, 22],
    ]),
  },
  {
    id: 'carrera-6-edificio-comercial-sur',
    contorno: enLaCarrera6([
      [49.5, 5.6],
      [82, 5.6],
      [82, 22],
      [49.5, 22],
    ]),
  },
];
