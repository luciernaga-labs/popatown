import type { Gente } from '@popatown/core';
import { puestos } from './puestos.ts';

/** Todos los personajes comparten tonos: ninguno queda asociado a un solo grupo. */
const piel = [0xf0c9a4, 0xd9a47a, 0xb97f56, 0x8f5a3a, 0x5f3b28];
const pelo = [0x17120f, 0x2b1d15, 0x4a3324];
const canas = [0x8d8a86, 0xc9c6c1, 0x2b1d15];
const jean = [0x3e5f8a, 0x6f8fb3, 0x2b3442, 0x55585e];

/**
 * Transeúntes con ropa común, como la que se ve en fotos de 2016 a 2025. Las proporciones, las
 * alturas, los tonos y la cantidad son estimados.
 */
export const gente: Gente = {
  personajes: {
    'mujer-jean': {
      altura: 1.6,
      peloLargo: true,
      colores: {
        piel,
        pelo,
        arriba: [0xf0efea, 0xe07a86, 0x3f9aa0, 0xe3d36b, 0x4a4d54],
        abajo: jean,
      },
      peso: 3,
    },
    'hombre-jean': {
      altura: 1.71,
      colores: {
        piel,
        pelo,
        arriba: [0xf0efea, 0x5b7aa6, 0xb8323a, 0x7d9170, 0x4a4d54],
        abajo: jean,
      },
      peso: 3,
    },
    'mujer-falda': {
      altura: 1.59,
      colores: {
        piel,
        pelo,
        arriba: [0xf0efea, 0xb06a8c, 0x5b7aa6],
        abajo: [0x4a4d54, 0x8a5a50, 0x6b7a8c],
      },
      falda: true,
      peloLargo: true,
      peso: 1,
    },
    estudiante: {
      altura: 1.64,
      colores: { piel, pelo, arriba: [0x9aa0a6, 0x5b7aa6, 0xb8323a, 0x3f9aa0], abajo: jean },
      peso: 2,
    },
    mayor: {
      altura: 1.62,
      colores: {
        piel,
        pelo: canas,
        arriba: [0xf0efea, 0xa9b8c4, 0xb3a387],
        abajo: [0x4a4038, 0x6b6458, 0x8a7b62],
      },
      peso: 1.5,
    },
    // Quienes siguen solo salen en su puesto.
    raspadero: {
      altura: 1.69,
      colores: { piel, pelo, arriba: [0xe3d36b, 0xf0efea], abajo: jean },
      peso: 0,
    },
    lustrabotas: {
      altura: 1.66,
      colores: { piel, pelo, arriba: [0x5b7aa6, 0x7d9170], abajo: [0x2b3442, 0x4a4038] },
      peso: 0,
    },
    vendedora: {
      altura: 1.57,
      peloLargo: true,
      sombrero: 0xd8c79a,
      colores: { piel, pelo, arriba: [0xe07a86, 0x3f9aa0], abajo: [0x4a4d54, 0x2b3442] },
      peso: 0,
    },
  },
  densidad: 2,
  alcance: 75,
  semilla: 14,
  puestos,
  ocupacion: 0.09,
};
