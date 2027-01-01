import type { Coordenada, Edificio } from '@popatown/core';
import { enElMapa } from './lotes-del-molino.ts';

// Casas que se ven en las fotos de la calle 7 y de la carrera 9, y OpenStreetMap no trae. En la acera sur de la calle 7
// solo está una. Los linderos son estimados sobre las fotos (±2 m), y los fondos también: lo de atrás no se ve.

/** Metros desde la carrera 7 hacia el occidente, por el eje de la calle 7, y metros al sur de ese eje. */
const enLaCalle7 = (
  puntos: readonly (readonly [alOccidente: number, alSur: number])[],
): readonly Coordenada[] =>
  enElMapa(
    puntos.map(([s, d]) => [-133 - s * 0.95203 - d * 0.30601, 209 - s * 0.30601 + d * 0.95203]),
  );

/** Hasta dónde llega el muro de la primera cuadra, al sur del eje. */
const MURO = 6.9;
/** En la segunda, la calle se acerca a su eje. */
const muroDesdeLa8 = (s: number) => 7.2 - (s - 108.6) * 0.0117;

/** El mapa pone esta casa 2 m más atrás que la calle. En las fotos todas siguen la misma línea. */
export const CASA_DE_LAS_DOS_PERSIANAS = enLaCalle7([
  [35.1, MURO],
  [49.3, MURO],
  [50, 26.6],
  [36, 27.3],
]);

const entreLa8YLa9 = (desde: number, hasta: number, fondo = 21): readonly Coordenada[] =>
  enLaCalle7([
    [desde, muroDesdeLa8(desde)],
    [hasta, muroDesdeLa8(hasta)],
    [hasta, fondo],
    [desde, fondo],
  ]);

export const lotesDeLaCalle7: readonly Edificio[] = [
  {
    id: 'calle-7-sur-1',
    contorno: enLaCalle7([
      [5.7, MURO],
      [15.2, MURO],
      [15.2, 18],
      [5.7, 18],
    ]),
  },
  {
    id: 'calle-7-sur-2',
    contorno: enLaCalle7([
      [15.2, MURO],
      [35.1, MURO],
      [35.1, 16.8],
      [15.2, 16.8],
    ]),
  },
  {
    id: 'calle-7-sur-3',
    contorno: enLaCalle7([
      [49.3, MURO],
      [74, MURO],
      [74, 21],
      [49.8, 21],
    ]),
  },
  // La esquina de la carrera 8, cortada en chaflán.
  {
    id: 'calle-7-sur-4',
    contorno: enLaCalle7([
      [74, MURO],
      [96, MURO],
      [98.2, 9.1],
      [98.2, 21],
      [74, 21],
    ]),
  },
  { id: 'calle-7-sur-5', contorno: entreLa8YLa9(108.6, 123) },
  { id: 'calle-7-sur-6', contorno: entreLa8YLa9(123, 137) },
  { id: 'calle-7-sur-7', contorno: entreLa8YLa9(137, 148) },
  { id: 'calle-7-sur-8', contorno: entreLa8YLa9(148, 166) },
  { id: 'calle-7-sur-9', contorno: entreLa8YLa9(166, 182) },
  { id: 'calle-7-sur-10', contorno: entreLa8YLa9(182, 200) },
  // En la carrera 9 el muro sigue derecho delante de dos casas que el mapa deja al fondo.
  {
    id: 'carrera-9-locales',
    contorno: enElMapa([
      [-313.81, 97.89],
      [-307.55, 80.83],
      [-311.7, 79.34],
      [-315.47, 90.68],
      [-317.56, 96.48],
    ]),
  },
];
