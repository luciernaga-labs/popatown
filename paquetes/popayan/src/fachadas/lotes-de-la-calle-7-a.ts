import type { Coordenada, Edificio } from '@popatown/core';
import { alMuro, calle7, enLaCuadra } from '../suelo/calles-6-y-7.ts';
import { enElMapa } from './lotes-del-molino.ts';

// Casas de la acera sur de la calle 7, de la carrera 11 a la 10, que OpenStreetMap no trae. Cuántas son, en qué orden van
// y cuántos pisos tienen se vio en la serie de kaxtillo del 21-05-2020. Los linderos (±2 m) y los fondos son estimados.

/** Las cuadras se cuentan desde la carrera 2. */
export const DE_LA_10_A_LA_10A = 8;
export const DE_LA_10A_A_LA_11 = 9;
type Cuadra = typeof DE_LA_10_A_LA_10A | typeof DE_LA_10A_A_LA_11;

const LADO = { norte: 1, sur: -1 } as const;

/** Cada punto: metros desde la esquina oriental de la cuadra hacia el occidente, y desde el muro hacia adentro. */
export const enLaCalle7 = (
  cuadra: Cuadra,
  acera: keyof typeof LADO,
  puntos: readonly (readonly [avance: number, hondo: number])[],
): readonly Coordenada[] => {
  const muro = alMuro(calle7, cuadra);
  return enElMapa(
    puntos.map(([avance, hondo]) => {
      const { x, z } = enLaCuadra(calle7, cuadra, avance, LADO[acera] * (muro + hondo));
      return [x, z];
    }),
  );
};

/** Del muro a los solares del centro de la manzana. */
export const FONDO = 20;

const fila = (
  acera: string,
  cuadra: Cuadra,
  desde: number,
  casas: readonly (readonly [hasta: number, pisos?: number])[],
): readonly Edificio[] =>
  casas.map(([hasta, pisos = 1], i) => {
    const empieza = casas[i - 1]?.[0] ?? desde;
    return {
      id: `${acera}-${i + 1}`,
      pisos,
      contorno: enLaCalle7(cuadra, 'sur', [
        [empieza, 0],
        [hasta, 0],
        [hasta, FONDO],
        [empieza, FONDO],
      ]),
    };
  });

export const lotesDeLaCalle7A: readonly Edificio[] = [
  ...fila('calle-7-sur-k10', DE_LA_10_A_LA_10A, 5, [
    [27.9],
    [33.5],
    [40],
    [47.8],
    [55.1],
    [63.4],
    [71.6, 2],
    [80.5, 2],
    [84.4, 2],
    [91],
  ]),
  ...fila('calle-7-sur-k10a', DE_LA_10A_A_LA_11, 5, [
    [11.4],
    [18, 2],
    [23.3],
    [28.4, 2],
    [40.4, 2],
    [56],
  ]),
];
