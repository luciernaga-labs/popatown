import type { Arbol, Especie } from '@popatown/core';
import datos from '../../datos/arboles.json' with { type: 'json' };

/**
 * Las 47 plantas grandes del Parque Caldas como estaban antes de la tala de 2026. Los sitios salen de
 * fotos de 2012 y 2016, con un margen de 3 a 9 m. Las medidas, los colores y varias especies son
 * estimados. Un video del 31-12-2026 muestra musgo en casi todos los de hoja ancha, y el árbol claro
 * y retorcido y el oscuro uno a cada lado de la entrada noroccidental.
 */
const MUSGO = 0xa3a48f;
const VERDE_OSCURO = [0x1f2f17, 0x54702f] as const;
const VERDE_PALMA = [0x2c401c, 0x5a7030] as const;

const HOJA_ANCHA: Especie = {
  porte: 'frondoso',
  colores: { tronco: 0x5a4c3f, hojas: VERDE_OSCURO },
};
const COPA_RALA: Especie = {
  porte: 'frondoso',
  densidad: 0.75,
  colores: { tronco: 0x6b5d4c, hojas: [0x343a1c, 0x7d7b42] },
};

export const especies: Readonly<Record<string, Especie>> = {
  'araucaria-columnar': {
    porte: 'columnar',
    colores: { tronco: 0x54463a, hojas: [0x1b2a1a, 0x4c6136] },
  },
  'araucaria-bunya': {
    porte: 'domo',
    colores: { tronco: 0x463a30, hojas: [0x16240f, 0x47602a] },
  },
  'araucaria-parana': {
    porte: 'candelabro',
    colores: { tronco: 0x4a3f35, hojas: [0x1c2c17, 0x4d6a35] },
  },
  'palma-real': { porte: 'palma', colores: { tronco: 0xaaa69b, hojas: VERDE_PALMA } },
  'palma-payanesa': { porte: 'palma', colores: { tronco: 0x8f8b82, hojas: VERDE_PALMA } },
  'palma-baja': { porte: 'palma', colores: { tronco: 0x6b5d4c, hojas: VERDE_PALMA } },
  'hoja-ancha-oscura': HOJA_ANCHA,
  'hoja-ancha-con-musgo': { ...HOJA_ANCHA, musgo: MUSGO },
  'copa-rala-oliva': COPA_RALA,
  'copa-rala-con-musgo': { ...COPA_RALA, musgo: MUSGO },
  'corteza-palida': {
    porte: 'frondoso',
    densidad: 0.65,
    colores: { tronco: 0xb3a892, hojas: [0x343a1c, 0x6d7544] },
  },
  retorcido: {
    porte: 'frondoso',
    torcido: 1,
    musgo: MUSGO,
    colores: { tronco: 0xb5a590, hojas: VERDE_OSCURO },
  },
  arbolito: { porte: 'frondoso', colores: { tronco: 0x5a4c3f, hojas: VERDE_OSCURO } },
  topiaria: { porte: 'frondoso', colores: { tronco: 0x5a4c3f, hojas: VERDE_OSCURO } },
};

// TypeScript lee las coordenadas del JSON como listas sin tamaño fijo; la prueba revisa que estén bien.
export const arboles = datos as unknown as readonly Arbol[];
