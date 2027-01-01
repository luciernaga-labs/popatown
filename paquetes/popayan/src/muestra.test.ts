import { expect, test } from 'vitest';
import { popayan } from './index.ts';
import { muestra } from './muestra.ts';

// Si fueran otros, los dibujos del piso se pintarían dos veces y los programas adelantados no servirían.
test('la ciudad usa las mismas cosas que su muestra', () => {
  for (const [nombre, valor] of Object.entries(muestra)) {
    expect(popayan[nombre as keyof typeof muestra], nombre).toBe(valor);
  }
});
