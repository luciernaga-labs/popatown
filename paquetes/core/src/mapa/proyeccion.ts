import type { Coordenada } from '../ciudad/contrato.ts';

/** Posición en metros: x crece hacia el este y z hacia el sur. */
export interface Punto {
  readonly x: number;
  readonly z: number;
}

export interface Proyeccion {
  aMetros(coordenada: Coordenada): Punto;
  aCoordenada(punto: Punto): Coordenada;
}

const RADIO_TIERRA = 6_378_137;
const METROS_POR_GRADO = (RADIO_TIERRA * Math.PI) / 180;

/** Aplana el mapa alrededor de un origen. A escala de ciudad el error es despreciable. */
export function crearProyeccion([longitud0, latitud0]: Coordenada): Proyeccion {
  const metrosPorLongitud = METROS_POR_GRADO * Math.cos((latitud0 * Math.PI) / 180);
  return {
    aMetros: ([longitud, latitud]) => ({
      x: (longitud - longitud0) * metrosPorLongitud,
      z: (latitud0 - latitud) * METROS_POR_GRADO,
    }),
    aCoordenada: ({ x, z }) => [longitud0 + x / metrosPorLongitud, latitud0 - z / METROS_POR_GRADO],
  };
}
