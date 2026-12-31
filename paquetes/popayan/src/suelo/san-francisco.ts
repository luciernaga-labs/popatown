import type { Suelo } from '@popatown/core';
import { enSanFrancisco, lote, rectangulo } from '../fachadas/san-francisco-planta.ts';

// La plazoleta de San Francisco y el antejardín del convento. La losa y el ladrillo se vieron en fotos de Bernard
// Gagnon (19-01-2020) y Xemenendura (16-07-2025). Los bordes salen del mapa: entre ellos y la calle queda el andén.

export const plazoletaDeSanFrancisco: readonly Suelo[] = [
  {
    id: 'san-francisco-plazoleta',
    superficie: 'piedra',
    contorno: rectangulo([0.6, 24.5], [0, -29.6]),
    color: 0x9d988f,
    dibujo: { cual: 'losa', eje: [enSanFrancisco(12, 0), enSanFrancisco(12, -29)] },
  },
  {
    id: 'san-francisco-antejardin',
    superficie: 'piedra',
    // Se mete en el corredor del convento.
    contorno: lote([
      [0.4, 56.6],
      [4.8, 56.6],
      [4.8, 58.4],
      [7.8, 61.2],
      [14.4, 61.2],
      [14.4, 100.2],
      [0.4, 100.2],
    ]),
    color: 0x94796a,
    dibujo: {
      cual: 'ladrillito',
      eje: [enSanFrancisco(6, 61), enSanFrancisco(6, 100)],
    },
  },
  {
    id: 'san-francisco-entrada',
    superficie: 'piedra',
    contorno: rectangulo([0.4, 13.5], [79.2, 82.2]),
    color: 0xa39d92,
    dibujo: { cual: 'losa', eje: [enSanFrancisco(0, 80.7), enSanFrancisco(11, 80.7)] },
  },
];
