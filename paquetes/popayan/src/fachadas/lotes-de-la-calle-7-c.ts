import type { Edificio } from '@popatown/core';
import { alMuro, calle7, enLaCuadra } from '../suelo/calles-6-y-7.ts';
import { enElMapa } from './lotes-del-molino.ts';

// Casas de la calle 7, de la carrera 6 a la 4, que OpenStreetMap no trae. Cuántas son y en qué orden van se vio en la serie
// de kaxtillo en Mapillary (21-05-2020). Los linderos son estimados sobre la perspectiva (±2 m) y los fondos también.

interface Tramo {
  /** La cuadra de `calle7`: la 2 va de la carrera 4 a la 5, y la 3, de la 5 a la 6. */
  readonly cuadra: number;
  readonly acera: 'norte' | 'sur';
  /** Metros desde la esquina oriental donde empieza la primera. */
  readonly desde: number;
  /** Hasta dónde llega cada una, de oriente a occidente. */
  readonly casas: readonly (readonly [id: string, hasta: number])[];
  readonly fondo: number;
  /** Lo que el frente va detrás del andén. */
  readonly retiro?: number;
}

const TRAMOS: readonly Tramo[] = [
  {
    cuadra: 3,
    acera: 'sur',
    desde: 5,
    casas: [
      ['calle-7-sur-k5-7', 24],
      ['calle-7-sur-k5-6', 31],
      ['calle-7-sur-k5-5', 45],
      ['calle-7-sur-k5-4', 55],
      ['calle-7-sur-k5-3', 63],
      ['calle-7-sur-k5-2', 71],
      ['calle-7-sur-k5-1', 93],
    ],
    fondo: 20,
  },
  {
    cuadra: 2,
    acera: 'sur',
    desde: 5,
    casas: [
      ['calle-7-sur-k4-8', 16],
      ['calle-7-sur-k4-7', 27],
      ['calle-7-sur-k4-6', 37],
      ['calle-7-sur-k4-5', 43],
      ['calle-7-sur-k4-4', 62],
      ['calle-7-sur-k4-3', 77],
      ['calle-7-sur-k4-2', 88],
      ['calle-7-sur-k4-1', 101],
    ],
    fondo: 20,
  },
  // Los locales van detrás de una plazoleta. El retiro es estimado.
  {
    cuadra: 3,
    acera: 'norte',
    desde: 5,
    casas: [['calle-7-norte-k5-1', 23]],
    fondo: 13,
    retiro: 5,
  },
];

/** Las cuadras se cuentan hacia el occidente: el norte queda a la derecha. */
const LADO = { norte: 1, sur: -1 } as const;

export const lotesDeLaCalle7C: readonly Edificio[] = TRAMOS.flatMap(
  ({ cuadra, acera, desde, casas, fondo, retiro = 0 }) => {
    const muro = alMuro(calle7, cuadra) + retiro;
    return casas.map(([id, hasta], i): Edificio => {
      const empieza = casas[i - 1]?.[1] ?? desde;
      const esquinas = [
        [empieza, muro],
        [hasta, muro],
        [hasta, muro + fondo],
        [empieza, muro + fondo],
      ] as const;
      return {
        id,
        contorno: enElMapa(
          esquinas.map(([avance, hondo]) => {
            const { x, z } = enLaCuadra(calle7, cuadra, avance, hondo * LADO[acera]);
            return [x, z];
          }),
        ),
      };
    });
  },
);
