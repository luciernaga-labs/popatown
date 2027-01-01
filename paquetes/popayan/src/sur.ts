import type { Ciudad } from '@popatown/core';
import datos from '../datos/sur.json' with { type: 'json' };

// TypeScript lee las coordenadas del JSON como listas sin tamaño fijo; la prueba revisa que estén bien.
const { edificios, vias } = datos as unknown as Required<Pick<Ciudad, 'edificios' | 'vias'>>;

/** La calle 7 hasta la carrera 1, lo que la une con la calle 6, y el comienzo de la carrera 2 hacia el sur. */
const PUNTOS: Readonly<Record<string, number>> = {
  'via-1597058711': 4,
  'via-36979368': 4,
  'via-94967631': 3,
  'via-1012341037': 2,
};

/**
 * Lo que falta al sur, entre las carreras 3 y 2. Por estas vías no entran carros: el mapa se acaba a la cuadra
 * siguiente y no tendrían a dónde seguir.
 */
export const sur = {
  edificios,
  vias: vias.flatMap(({ transito: _, ...via }) => {
    const cuantos = PUNTOS[via.id];
    return cuantos ? [{ ...via, trazado: via.trazado.slice(0, cuantos) }] : [];
  }),
};
