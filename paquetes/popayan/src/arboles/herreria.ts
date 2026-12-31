import type { Arbol } from '@popatown/core';
import { enLaHerreria } from '../fachadas/herreria-planta.ts';

// Lo sembrado en el antejardín del Hotel La Herrería Colonial. El árbol grande de la esquina y las palmas de la carrera 5
// se ven en las fotos de su ficha de Booking.com, consultada el 31-12-2026; los puestos y los tamaños son estimados.

const [enLaEsquina, juntoAlArco, juntoAlTorreon] = enLaHerreria([
  [-2.5, 0.05],
  [-2.6, 5.6],
  [-2.7, 10.6],
]);

export const arbolesDeLaHerreria: readonly Arbol[] = [
  ...(enLaEsquina
    ? [
        {
          id: 'magnolio-de-la-herreria',
          especie: 'hoja-ancha-oscura',
          en: enLaEsquina,
          altura: 7.2,
          radioCopa: 2.1,
          alturaLibre: 3.1,
          radioTronco: 0.14,
        },
      ]
    : []),
  ...[juntoAlArco, juntoAlTorreon].flatMap((en, i) =>
    en
      ? [
          {
            id: `palma-de-la-herreria-${i + 1}`,
            especie: 'palma-baja',
            en,
            altura: 5.4 - i * 0.8,
            radioCopa: 1.6,
            alturaLibre: 3.7 - i * 0.8,
            radioTronco: 0.1,
          },
        ]
      : [],
  ),
];
