import type { Edificio } from '@popatown/core';
import { alMuro, calle7, enLaCuadra } from '../suelo/calles-6-y-7.ts';
import { enElMapa } from './lotes-del-molino.ts';

// Lo que OpenStreetMap no trae de la calle 7, de la carrera 9 a la 10. Las casas y su orden se vieron en la serie de
// kaxtillo en Mapillary (21-05-2020). Los linderos del sur salen de la perspectiva de esas fotos, medida contra las casas
// de enfrente, que sí están en el mapa: ±1 m hacia la carrera 10 y ±3 m hacia la 9. Los fondos son estimados.

/** La cuadra de `calle7` que va de la carrera 9 a la 10. */
const CUADRA = 7;
const MURO = alMuro(calle7, CUADRA);

const lote = (id: string, desde: number, hasta: number, lado: 1 | -1, fondo: number): Edificio => {
  const esquinas = [
    [desde, MURO],
    [hasta, MURO],
    [hasta, MURO + fondo],
    [desde, MURO + fondo],
  ] as const;
  return {
    id,
    contorno: enElMapa(
      esquinas.map(([avance, hondo]) => {
        const { x, z } = enLaCuadra(calle7, CUADRA, avance, hondo * lado);
        return [x, z];
      }),
    ),
  };
};

/** Metros desde la carrera 9 hasta donde llega cada casa del sur, de oriente a occidente. */
const DEL_SUR = [
  ['calle-7-sur-k9-9', 25],
  ['calle-7-sur-k9-8', 36],
  ['calle-7-sur-k9-7', 44.5],
  ['calle-7-sur-k9-6', 52.5],
  ['calle-7-sur-k9-5', 61],
  ['calle-7-sur-k9-4', 69],
  ['calle-7-sur-k9-3', 79],
  ['calle-7-sur-k9-2', 87],
  ['calle-7-sur-k9-1', 97],
] as const;

export const lotesDeLaCalle7B: readonly Edificio[] = [
  ...DEL_SUR.map(([id, hasta], i) => lote(id, DEL_SUR[i - 1]?.[1] ?? 7, hasta, -1, 20)),
  // La entrada del parqueadero: solo el portón y el tejado que lo cubre. Detrás queda el patio.
  lote('calle-7-norte-k9-porton', 51.75, 56.8, 1, 2.5),
];
