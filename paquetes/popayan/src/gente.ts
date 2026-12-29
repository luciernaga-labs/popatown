import type { Gente } from '@popatown/core';

/** Todos los personajes comparten tonos: ninguno queda asociado a un solo grupo. */
const piel = [0xf0c9a4, 0xd9a47a, 0xb97f56, 0x8f5a3a, 0x5f3b28];
const pelo = [0x17120f, 0x2b1d15, 0x4a3324];
const canas = [0x8d8a86, 0xc9c6c1, 0x2b1d15];
const jean = [0x2f4668, 0x1f2f47, 0x5b7596, 0x26262a];

/**
 * Transeúntes con ropa común, como la que se ve en fotos de 2025. Las proporciones, las alturas, los
 * tonos y la cantidad son estimados.
 */
export const gente: Gente = {
  personajes: {
    'mujer-jean': {
      altura: 1.6,
      colores: {
        piel,
        pelo,
        arriba: [0xf2efe8, 0xb5483a, 0x3f7f78, 0xd9a93b, 0x2b2b2f],
        abajo: jean,
      },
      peso: 3,
    },
    'hombre-jean': {
      altura: 1.71,
      colores: {
        piel,
        pelo,
        arriba: [0xe9e6df, 0x35507a, 0x7a2f2b, 0x4c6047, 0x2b2b2f],
        abajo: jean,
      },
      peso: 3,
    },
    'mujer-falda': {
      altura: 1.59,
      colores: {
        piel,
        pelo,
        arriba: [0xf2efe8, 0x8c4a6b, 0x35507a],
        abajo: [0x26262a, 0x6b3b34, 0x4c5a6b],
      },
      falda: true,
      peso: 1,
    },
    estudiante: {
      altura: 1.64,
      colores: { piel, pelo, arriba: [0x9aa0a6, 0x35507a, 0xb5483a, 0x2b2b2f], abajo: jean },
      peso: 2,
    },
    mayor: {
      altura: 1.62,
      colores: {
        piel,
        pelo: canas,
        arriba: [0xe9e6df, 0xa9b8c4, 0x8a7a63],
        abajo: [0x4a453f, 0x2b2b2f, 0x6b6254],
      },
      peso: 1.5,
    },
  },
  densidad: 2,
  alcance: 75,
};
