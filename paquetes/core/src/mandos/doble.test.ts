import { expect, test } from 'vitest';
import { crearDobleToque } from './doble.ts';

test('cuentan dos seguidos en el mismo sitio, y el tercero vuelve a empezar', () => {
  const doble = crearDobleToque();
  const aqui = { x: 300, y: 400 };
  expect(doble(aqui, 1000)).toBe(false);
  expect(doble({ x: 310, y: 395 }, 1200)).toBe(true);
  expect(doble(aqui, 1300)).toBe(false);
});

test('ni muy separados ni muy despacio', () => {
  const doble = crearDobleToque();
  expect(doble({ x: 300, y: 400 }, 1000)).toBe(false);
  expect(doble({ x: 300, y: 600 }, 1200)).toBe(false);
  expect(doble({ x: 300, y: 600 }, 1900)).toBe(false);
});
