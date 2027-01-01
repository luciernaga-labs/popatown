import type { Arbol, Especie } from '@popatown/core';
import { enElMapa } from '../fachadas/lotes-del-molino.ts';
import { calle7, enLaCuadra } from '../suelo/calles-6-y-7.ts';

// Los árboles del patio del Ulloa, entre la reja de la calle 7 y el edificio. Se ven en la serie de kaxtillo del
// 21-05-2020 (Mapillary): son altos, de copa rala, y la echan sobre el andén. Son tres o cuatro: aquí van tres. Los puestos y las medidas son estimados.

export const especiesDelUlloa: Readonly<Record<string, Especie>> = {
  /** Ramas largas y pocas hojas: entre ellas se ve el cielo. */
  'copa-abierta': {
    porte: 'frondoso',
    densidad: 0.3,
    colores: { tronco: 0x6b5d4c, hojas: [0x343a1c, 0x7d7b42] },
  },
};

const DE_LA_3_A_LA_4 = 1;

/** Metros desde la carrera 3, y su altura. */
const PUESTOS = [
  [20, 8.5],
  [50, 9.5],
  [82, 9],
] as const;
/** Entre la reja y el muro, en metros desde el eje de la calle. */
const EN_EL_PATIO = 13.2;

export const arbolesDelUlloa: readonly Arbol[] = PUESTOS.flatMap(([desde, altura], i) => {
  const { x, z } = enLaCuadra(calle7, DE_LA_3_A_LA_4, desde, EN_EL_PATIO);
  return enElMapa([[x, z]]).map((en) => ({
    id: `arbol-del-ulloa-${i + 1}`,
    especie: 'copa-abierta',
    en,
    altura,
    radioCopa: 3.4,
    alturaLibre: 3.2,
    radioTronco: 0.18,
  }));
});
