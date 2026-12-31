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

/** La del antejardín del hotel, vista en una foto de Bernard Gagnon (19-01-2020). Alto y puesto son estimados. */
export const palmaDelHotel: Arbol = {
  id: 'palma-del-hotel',
  especie: 'palma-payanesa',
  en: enSanFrancisco(6.6, 63.8),
  altura: 7,
  radioCopa: 2,
  alturaLibre: 5.4,
  radioTronco: 0.17,
};
