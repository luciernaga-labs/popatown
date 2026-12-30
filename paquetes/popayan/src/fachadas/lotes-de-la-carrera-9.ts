import type { Edificio } from '@popatown/core';
import { enElMapa } from './lotes-del-molino.ts';

// Dos frentes de la carrera 9 que se ven en las fotos y OpenStreetMap deja vacíos. Van de un vecino al otro; el
// fondo es solo el del muro, porque lo de atrás no se ve.
export const lotesDeLaCarrera9: readonly Edificio[] = [
  // Entre la Registraduría y el edificio de balcones.
  {
    id: 'carrera-9-muro',
    contorno: enElMapa([
      [-206.12, -166.76],
      [-200.3, -186.62],
      [-199.96, -186.52],
      [-205.78, -166.66],
    ]),
  },
  // El portón de un parqueadero, a mitad de la cuadra de la calle 4 a la 5.
  {
    id: 'carrera-9-parqueadero',
    contorno: enElMapa([
      [-245.86, -83.22],
      [-248.41, -76.01],
      [-248.74, -76.13],
      [-246.19, -83.34],
    ]),
  },
];
