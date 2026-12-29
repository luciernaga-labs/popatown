import { expect, test } from 'vitest';
import { campoDeToma } from './lente.ts';

// Son los de la vista desde el aire que había antes: con otros, `?medir` no se podría comparar.
test.each([
  [375 / 812, 64.85],
  [0.7, 45.47],
  [1.5, 40],
  [812 / 375, 40],
])('con una pantalla de proporción %d la toma abarca %d grados', (aspecto, campo) => {
  expect(Math.abs(campoDeToma(aspecto) - campo)).toBeLessThan(0.1);
});
