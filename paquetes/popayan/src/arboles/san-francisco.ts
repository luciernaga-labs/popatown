import type { Arbol } from '@popatown/core';
import { enSanFrancisco } from '../fachadas/san-francisco-planta.ts';

/**
 * La palma real de la plazoleta de San Francisco, junto a la esquina de la Escuela Taller, en un video de Alejandro
 * (31-12-2026). Las dos de las fotos de 2012 y 2014 ya no están: de una queda el tronco, que va en los objetos. El alto
 * y el puesto son estimados.
 */
export const palmasDeSanFrancisco: readonly Arbol[] = [
  {
    id: 'palma-san-francisco',
    especie: 'palma-real',
    en: enSanFrancisco(20.6, -24.4),
    altura: 10.4,
    radioCopa: 3,
    alturaLibre: 8,
    radioTronco: 0.24,
  },
];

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
