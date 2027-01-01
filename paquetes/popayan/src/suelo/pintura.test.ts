import { expect, test } from 'vitest';
import { alLado, recorrer } from './pintura.ts';

test('lo que va al lado de una calle dobla con ella', () => {
  const calle = recorrer([
    { x: 0, z: 0 },
    { x: 5, z: 1 },
    { x: 95, z: 1 },
    { x: 100, z: 0 },
  ]);
  const orilla = recorrer(alLado(calle, 2));
  expect(alLado(calle, 2)).toHaveLength(4);
  // En la mitad de la cuadra, a dos metros del eje: de punta a punta quedaría a uno.
  for (const avance of [20, 50, 80]) expect(orilla.en([avance, 0]).z).toBeCloseTo(3, 1);
  expect(alLado(calle, 2, [20, 80])).toHaveLength(2);
});
