import { expect, test } from 'vitest';
import { fuerzaDelViento, pasarVuelta, VUELTA } from './viento.ts';

const fuerzas = [
  { hora: 6, fuerza: 0 },
  { hora: 14, fuerza: 1 },
  { hora: 22, fuerza: 0.4 },
] as const;

test('la fuerza cambia poco a poco y cruza la medianoche', () => {
  expect(fuerzaDelViento({ fuerzas }, 14)).toBe(1);
  expect(fuerzaDelViento({ fuerzas }, 10)).toBeCloseTo(0.5);
  expect(fuerzaDelViento({ fuerzas }, 23)).toBeCloseTo(0.35);
  expect(fuerzaDelViento({ fuerzas }, 2)).toBeCloseTo(0.2);
});

test('a 15 o a 120 cuadros por segundo va por el mismo punto de la vuelta', () => {
  const pasar = (cuadros: number) => {
    let vuelta = 0;
    for (let i = 0; i < cuadros * 100; i++) vuelta = pasarVuelta(vuelta, 1 / cuadros);
    return vuelta;
  };
  expect(pasar(15)).toBeCloseTo((100 % VUELTA) / VUELTA);
  expect(pasar(120)).toBeCloseTo(pasar(15));
});
