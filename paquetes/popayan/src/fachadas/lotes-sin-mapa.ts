import type { Edificio } from '@popatown/core';
import { alMuro, calle6, enLaCuadra } from '../suelo/calles-6-y-7.ts';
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
