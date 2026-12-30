import type { ReglasDeFachada } from '@popatown/core';
import { TOPE } from './cuadras.ts';

/**
 * Cómo se adivinan las fachadas que nadie ha visto. Son estimadas: para reemplazar una, se le hace su receta.
 *
 * Los números salen de contar las 195 casas con receta del 30 de diciembre de 2026: 260 frentes, 5.640 m de
 * muro y 2.055 vanos. Cada rango va de la cuarta parte más baja a la más alta, y cada parte es qué tantos
 * frentes lo tienen.
 */
export const fachadasEstimadas: ReglasDeFachada = {
  semilla: 1537,
  retiro: 8,
  porCasa: 21,
  paso: [3, 4.3],
  porPuerta: 9.7,
  puerta: { ancho: [1.1, 1.4], alto: [2.65, 2.8] },
  porton: { parte: 0.12, ancho: 1.8, alto: 3.05 },
  ventana: { ancho: [1, 1.2], base: [0.9, 1.15], alto: [1.95, 2.2], conReja: 0.5 },
  arriba: {
    ancho: [1, 1.05],
    base: 0.75,
    alto: 2.4,
    ventana: 1.5,
    conBalcon: 0.75,
    balcones: 0.88,
  },
  marco: { parte: 0.46, ancho: 0.12, colores: [0xf8f7f3, 0xf8f7f3, 0x8e8a8b, 0x4a3226] },
  zocalo: {
    parte: 0.2,
    alto: [0.8, 1],
    colores: [0x5f5a53, 0x79756d, 0x8b7f72, 0xa58f74, 0x86655a],
  },
  franja: { parte: 0.47, color: 0xf8f7f3 },
  canal: { parte: 0.5, color: 0x1e1c1c },
  muros: [0xf3f1ec, 0xf4f2ec, 0xf8f6f1, 0xf6f5f1, 0xf6f4ef, 0xf5f4f0, 0xf0ede6],
  carpinteria: [0x2a211d, 0x2a211d, 0x33261f, 0x4a2b20, 0x4a2a1c, 0x5e2f22],
  // Lo mismo que una casa con receta.
  triangulos: TOPE,
};
