import type { Arbol } from '@popatown/core';
import { enSanFrancisco } from '../fachadas/san-francisco-planta.ts';

/**
 * Las dos palmas de la plazoleta de San Francisco, frente a la Escuela Taller. Salen en fotos de 2012 (Natalia Egas
 * y Martinduquea) y 2014 (Minilleita); su alto y su puesto exacto son estimados.
 */
export const palmasDeSanFrancisco: readonly Arbol[] = [12.4, 16.6].map((sale, i) => ({
  id: `palma-san-francisco-${i + 1}`,
  especie: 'palma-real',
  en: enSanFrancisco(21.6, -sale),
  altura: 9 + i * 0.7,
  radioCopa: 2.7,
  alturaLibre: 7.2,
  radioTronco: 0.2,
}));
