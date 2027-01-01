import type { Tiempo } from '@popatown/core';

export const SECO: Tiempo = { nublado: 0, lluvia: 0, viento: 0 };

const TIEMPOS = new Map<string, Tiempo>(
  Object.entries({
    seco: SECO,
    nublado: { nublado: 1, lluvia: 0, viento: 0.2 },
    llovizna: { nublado: 1, lluvia: 0.3, viento: 0.2 },
    lluvia: { nublado: 1, lluvia: 0.65, viento: 0.35 },
    aguacero: { nublado: 1, lluvia: 1, viento: 0.6 },
  }),
);

/** Lee uno o varios separados por comas, como `lluvia` o `seco,aguacero`. Los que no se entienden no cuentan. */
export function leerTiempos(texto: string | null): readonly Tiempo[] {
  const nombres = texto?.toLowerCase().split(',') ?? [];
  return nombres.flatMap((nombre) => TIEMPOS.get(nombre.trim()) ?? []);
}
