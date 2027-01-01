import type { Ciudad } from '@popatown/core';
import datos from '../datos/nororiente.json' with { type: 'json' };
import { calle2k2 } from './oriente.ts';

// TypeScript lee las coordenadas del JSON como listas sin tamaño fijo; la prueba revisa que estén bien.
const { edificios, vias } = datos as unknown as Required<Pick<Ciudad, 'edificios' | 'vias'>>;

/** Lo que se ve desde donde se camina: las calles 1, 1A y 2, y la carrera 1B. */
const VIAS = new Set(['via-37055303', 'via-39649710', 'via-39649711', 'via-782489267']);
/** Termina en el cruce ya enderezado: el del mapa queda a 3 m, y la calle saldría partida. */
const CALLE_2 = 'via-782489267';
const CALLE_1 = 'via-37055303';
/** Sus puntos más cercanos a la carrera 2: llegan a 120 m, y de ahí en adelante no se ve. */
const DE_LA_CALLE_1 = 5;
/** Las casas del otro lado de la calle 1: las tapan las de adelante. */
const ATRAS = /^edificio-14131023(6[1-9])$/;

/**
 * El Museo de Historia Natural y las calles de su barrio, al oriente de la carrera 2. Por ellas no entran carros: el
 * mapa se acaba a la cuadra siguiente y no tendrían a dónde seguir.
 */
export const nororiente = {
  edificios: edificios.filter(({ id }) => !ATRAS.test(id)),
  vias: vias
    .filter(({ id }) => VIAS.has(id))
    .map(({ transito: _, ...via }) => {
      if (via.id === CALLE_2) return { ...via, trazado: [...via.trazado.slice(0, -1), calle2k2] };
      return via.id === CALLE_1 ? { ...via, trazado: via.trazado.slice(-DE_LA_CALLE_1) } : via;
    }),
};
