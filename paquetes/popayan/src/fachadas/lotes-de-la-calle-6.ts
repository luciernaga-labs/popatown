import type { Edificio } from '@popatown/core';
import { enElMapa } from './lotes-del-molino.ts';

// Casas de la calle 6 que se ven en las fotos y OpenStreetMap no trae. El sitio de cada una sale de las fotos y de
// los lotes vecinos; el fondo es estimado.

/** De metros por la calle 6, desde la carrera 6 al oriente, y metros al sur de su eje, a metros desde el parque. */
const enLaCalle6 = (
  puntos: readonly (readonly [alOriente: number, alSur: number])[],
): Edificio['contorno'] =>
  enElMapa(
    puntos.map(([s, d]) => [-3.5 + s * 0.95389 - d * 0.30017, 159.7 + s * 0.30017 + d * 0.95389]),
  );

export const lotesDeLaCalle6: readonly Edificio[] = [
  // El almacén de persianas, entre dos casas que el mapa deja separadas.
  {
    id: 'calle-6-almacen',
    contorno: enLaCalle6([
      [39.66, -4.15],
      [39.86, -10.2],
      [42.78, -10.1],
      [43.28, -22.7],
      [51.1, -22.4],
      [50.52, -6.15],
    ]),
  },
  // El centro comercial de la plazoleta. Su frente está retirado de la calle.
  {
    id: 'calle-6-centro-comercial',
    contorno: enLaCalle6([
      [62, 14],
      [61.5, 27],
      [90.5, 28.2],
      [91, 15.2],
    ]),
  },
  // La casa de la esquina nororiental de la carrera 3.
  {
    id: 'calle-6-esquina-carrera-3',
    contorno: enLaCalle6([
      [313.4, -8.6],
      [336, -9.5],
      [336.6, -24.4],
      [314, -23.5],
    ]),
  },
  // La reja del Ulloa: un murete en L, por la carrera 3 y por la calle 7.
  {
    id: 'ulloa-reja',
    contorno: enLaCalle6([
      [299.6, 60],
      [297.6, 100.4],
      [216, 97],
      [216, 96.7],
      [297.3, 100.1],
      [299.3, 60],
    ]),
  },
];
