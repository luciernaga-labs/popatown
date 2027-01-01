import type { Edificio } from '@popatown/core';
import { alMuro, calle6, calle7, enLaCuadra } from '../suelo/calles-6-y-7.ts';
import { enElMapa } from './lotes-del-molino.ts';

// Casas de las calles 6 y 7 que OpenStreetMap no trae. En las fotos de Mapillary de kaxtillo (21-05-2020) las aceras de
// la calle 7 van llenas de casas blancas de uno y dos pisos; dónde empieza cada una, sus pisos y su fondo son estimados.
// Son para que no se vea un potrero: cada una espera su fachada.

interface Acera {
  readonly calle: typeof calle6;
  /** Cuenta desde la carrera 2: la 0 va de la 2 a la 3. */
  readonly cuadra: number;
  readonly acera: 'norte' | 'sur';
  /** Metros desde la esquina oriental donde empieza la primera. */
  readonly desde: number;
  /** Hasta dónde llega cada una y cuántos pisos tiene. */
  readonly casas: readonly (readonly [hasta: number, pisos: 1 | 2])[];
  readonly fondo: number;
}

export const aceras: Readonly<Record<string, Acera>> = {
  // La esquina nororiental de la carrera 3 ya está en `lotes-de-la-calle-6.ts`.
  'calle-6-norte-k2': {
    calle: calle6,
    cuadra: 0,
    acera: 'norte',
    desde: 5,
    casas: [
      [20, 1],
      [34, 1],
    ],
    fondo: 18,
  },
  'calle-7-sur-k2': {
    calle: calle7,
    cuadra: 0,
    acera: 'sur',
    desde: 6,
    casas: [
      [23, 1],
      [41, 2],
      [60, 1],
      [78, 1],
      [99, 2],
    ],
    fondo: 18,
  },
  // Sigue a Kikos y a Atalaya, hasta la carrera 2A.
  'calle-7-norte-k2': {
    calle: calle7,
    cuadra: 0,
    acera: 'norte',
    desde: 44,
    casas: [[53, 1]],
    fondo: 14,
  },
  'calle-7-sur-k3': {
    calle: calle7,
    cuadra: 1,
    acera: 'sur',
    desde: 5,
    casas: [
      [22, 2],
      [40, 1],
      [58, 1],
      [77, 1],
      [96, 2],
    ],
    fondo: 20,
  },
  'calle-7-sur-k9': {
    calle: calle7,
    cuadra: 7,
    acera: 'sur',
    desde: 7,
    casas: [
      [22, 1],
      [41, 1],
      [60, 1],
      [78, 1],
      [97, 1],
    ],
    fondo: 20,
  },
  'calle-7-sur-k10': {
    calle: calle7,
    cuadra: 8,
    acera: 'sur',
    desde: 5,
    casas: [
      [23, 1],
      [42, 1],
      [60, 2],
      [76, 1],
      [91, 1],
    ],
    fondo: 20,
  },
  'calle-7-sur-k10a': {
    calle: calle7,
    cuadra: 9,
    acera: 'sur',
    desde: 5,
    casas: [
      [21, 1],
      [39, 1],
      [56, 1],
    ],
    fondo: 20,
  },
};

/** Las cuadras se cuentan hacia el occidente: el norte queda a la derecha. */
const LADO = { norte: 1, sur: -1 } as const;

export const lotesSinMapa: readonly Edificio[] = Object.entries(aceras).flatMap(
  ([acera, { calle, cuadra, acera: cual, desde, casas, fondo }]) => {
    const muro = alMuro(calle, cuadra);
    return casas.map(([hasta, pisos], i): Edificio => {
      const empieza = casas[i - 1]?.[0] ?? desde;
      const esquinas = [
        [empieza, muro],
        [hasta, muro],
        [hasta, muro + fondo],
        [empieza, muro + fondo],
      ] as const;
      return {
        id: `${acera}-${i + 1}`,
        pisos,
        contorno: enElMapa(
          esquinas.map(([avance, hondo]) => {
            const { x, z } = enLaCuadra(calle, cuadra, avance, hondo * LADO[cual]);
            return [x, z];
          }),
        ),
      };
    });
  },
);
