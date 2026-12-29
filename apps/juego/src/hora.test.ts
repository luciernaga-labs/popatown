import { expect, test } from 'vitest';
import { leerHora } from './hora.ts';

test('lee la hora de la dirección', () => {
  expect(leerHora('17:30')).toBe(17.5);
  expect(leerHora('6')).toBe(6);
  expect(leerHora('00:00')).toBe(0);
  for (const mala of [null, '', '24', '9:75', 'tarde', '-3']) {
    expect(leerHora(mala)).toBeUndefined();
  }
});
