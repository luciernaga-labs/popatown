import { type Arbol, crearProyeccion, type Especie, type Via } from '@popatown/core';
import { ORIGEN } from '../origen.ts';
import { enLaAceraOriental } from '../suelo/carrera-11.ts';

// Los guayacanes de la carrera 11, que recuerda Alejandro (31-dic-2026). En fotos de Mapillary de kaxtillo (2016 y
// 2017) hay un árbol grande en la esquina norte de la Casa de la Moneda y dos en una jardinera, contra el muro del
// parqueadero. Que esos sean los guayacanes es un supuesto: en ninguna foto están en flor. El amarillo sale del Plan de
// Manejo Ambiental del Tramo 9 (Movilidad Futura, 2018), que nombra guayacán amarillo en la avenida y guayacán de
// Manizales en la carrera 11; florecen por diciembre. Las medidas son estimadas.

const { aCoordenada } = crearProyeccion(ORIGEN);

export const especiesDeLaCarrera11: Readonly<Record<string, Especie>> = {
  /** En flor casi no le quedan hojas: la copa es toda amarilla y deja ver el cielo. */
  'guayacan-amarillo': {
    porte: 'frondoso',
    densidad: 0.8,
    torcido: 0.35,
    colores: { tronco: 0x75685a, hojas: [0xb58e26, 0xf4cc36] },
  },
};

/** Por `z`, a cuántos metros del bordillo oriental, y sus medidas. */
const GUAYACANES = [
  { z: -303.5, alMuro: 1.4, altura: 11.5, radioCopa: 5, alturaLibre: 2.6 },
  { z: -323.5, alMuro: 3.6, altura: 8.5, radioCopa: 3.4, alturaLibre: 2.4 },
  { z: -328.5, alMuro: 3.5, altura: 8, radioCopa: 3.2, alturaLibre: 2.2 },
] as const;

export const guayacanesDeLaCarrera11 = (vias: readonly Via[]): Arbol[] => {
  const en = enLaAceraOriental(vias);
  return GUAYACANES.map(({ z, alMuro, ...medidas }, i) => {
    const [x, zReal] = en(z, alMuro);
    return {
      id: `guayacan-carrera-11-${i + 1}`,
      especie: 'guayacan-amarillo',
      en: aCoordenada({ x, z: zReal }),
      radioTronco: medidas.altura * 0.022,
      ...medidas,
    };
  });
};
