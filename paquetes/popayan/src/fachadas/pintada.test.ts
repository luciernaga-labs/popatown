import type { Detalle } from '@popatown/core';
import { expect, test } from 'vitest';
import { puertas, ventanas } from './casona.ts';
import { pintada } from './piezas.ts';

const pedazos = (detalles: readonly Detalle[]) =>
  detalles.flatMap((detalle) =>
    detalle.tipo === 'relieve'
      ? (detalle.en ?? []).map((en) => ({ ...detalle, en, ancho: detalle.ancho ?? 0 }))
      : [],
  );

test('la pintura deja libres las puertas y las ventanas', () => {
  // Una puerta con una ventana encima, y otra ventana que sube más allá de la pintura.
  const vanos = [puertas([0], 1), ventanas([0], 4, 1.5, 1), ventanas([2], 5, 2, 1)];
  const pintados = pedazos(pintada({ desde: -3, hasta: 3, alto: 6, color: 0 }, vanos));
  const area = pintados.reduce((suma, { ancho, alto }) => suma + ancho * alto, 0);
  expect(area).toBeCloseTo(6 * 6 - 2.7 - 1.5 - 1);
  const tapados = pintados.filter(
    ({ en, base, alto }) => Math.abs(en) < 0.5 && [1, 5].some((y) => base < y && y < base + alto),
  );
  expect(tapados).toEqual([]);
});
