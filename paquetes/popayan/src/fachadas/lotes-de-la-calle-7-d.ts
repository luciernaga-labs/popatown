import type { Coordenada, Edificio } from '@popatown/core';
import { alMuro, calle7, enLaCuadra } from '../suelo/calles-6-y-7.ts';
import { enElMapa } from './lotes-del-molino.ts';

// Casas de la calle 7, de la carrera 4 a la 2, que OpenStreetMap no trae. Cuántas son en la acera sur, de la carrera 4 a
// la 3, y en qué orden van, se vio en la serie de kaxtillo del 21-05-2020. Los linderos (±2 m) y los fondos son estimados.
// De la carrera 3 a la 2 solo se ven las esquinas: lo del medio, sin receta, es estimado del todo.

const DE_LA_2_A_LA_3 = 0;
const DE_LA_3_A_LA_4 = 1;
type Cuadra = typeof DE_LA_2_A_LA_3 | typeof DE_LA_3_A_LA_4;

/** Desde la esquina oriental de la cuadra hacia el occidente, y desde el muro hacia el sur. Con menos de cero, se asoma. */
export const alSurDeLaCalle7 = (
  cuadra: Cuadra,
  [desde, hasta]: readonly [number, number],
  [frente, fondo]: readonly [number, number],
): readonly Coordenada[] => {
  const muro = alMuro(calle7, cuadra);
  return enElMapa(
    (
      [
        [desde, frente],
        [hasta, frente],
        [hasta, fondo],
        [desde, fondo],
      ] as const
    ).map(([avance, hondo]) => {
      const { x, z } = enLaCuadra(calle7, cuadra, avance, -muro - hondo);
      return [x, z];
    }),
  );
};

/** Del muro a los solares del centro de la manzana. */
const FONDO = { [DE_LA_2_A_LA_3]: 18, [DE_LA_3_A_LA_4]: 20 } as const;

const fila = (
  acera: string,
  cuadra: Cuadra,
  desde: number,
  casas: readonly (readonly [hasta: number, pisos?: number, fondo?: number])[],
): readonly Edificio[] =>
  casas.map(([hasta, pisos = 1, fondo = FONDO[cuadra]], i) => ({
    id: `${acera}-${i + 1}`,
    pisos,
    contorno: alSurDeLaCalle7(cuadra, [casas[i - 1]?.[0] ?? desde, hasta], [0, fondo]),
  }));

const NORTE = 4.6;

export const lotesDeLaCalle7D: readonly Edificio[] = [
  ...fila('calle-7-sur-k3', DE_LA_3_A_LA_4, 5, [
    [21],
    [32.5],
    [44],
    [53],
    [62],
    [76.5],
    [84],
    [89],
    [96, 2, 11],
  ]),
  // La vecina de la casa verde, por la carrera 4.
  {
    id: 'carrera-4-sur-k7',
    pisos: 2,
    contorno: alSurDeLaCalle7(DE_LA_3_A_LA_4, [89, 96], [11, 20]),
  },
  ...fila('calle-7-sur-k2', DE_LA_2_A_LA_3, 6, [
    [15],
    [24],
    [34],
    [43],
    [53],
    [66],
    [78],
    [88, 2],
    [99, 2, 11.5],
  ]),
  // La vecina de la casa de las vitrinas, por la carrera 3.
  {
    id: 'carrera-3-sur-k7',
    pisos: 2,
    contorno: alSurDeLaCalle7(DE_LA_2_A_LA_3, [88, 99], [11.5, 18]),
  },
  // Sigue a Kikos y a Atalaya, hasta la carrera 2A.
  {
    id: 'calle-7-norte-k2-1',
    pisos: 1,
    contorno: enElMapa(
      (
        [
          [44, NORTE],
          [53, NORTE],
          [53, NORTE + 14],
          [44, NORTE + 14],
        ] as const
      ).map(([avance, lado]) => {
        const { x, z } = enLaCuadra(calle7, DE_LA_2_A_LA_3, avance, lado);
        return [x, z];
      }),
    ),
  },
];
