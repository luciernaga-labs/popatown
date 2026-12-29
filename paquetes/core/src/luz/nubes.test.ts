import { describe, expect, test } from 'vitest';
import { crearManchas } from './nubes.ts';

const LADO = 64;
const manchas = crearManchas(LADO);
const en = (x: number, y: number) => manchas[y * LADO + x] ?? 0;

describe('manchas de las nubes', () => {
  test('los valores altos tapan justo la parte pedida', () => {
    for (const parte of [0.25, 0.5, 0.75]) {
      const tapados = manchas.filter((valor) => valor >= 256 * (1 - parte)).length;
      expect(tapados / manchas.length).toBeCloseTo(parte, 1);
    }
  });

  test('se repiten sin costura', () => {
    const salto = (a: number, b: number) =>
      Array.from({ length: LADO }, (_, i) => Math.abs(en(a, i) - en(b, i))).reduce(
        (suma, uno) => suma + uno,
        0,
      ) / LADO;
    expect(salto(LADO - 1, 0)).toBeLessThan(salto(20, 21) * 2 + 8);
  });

  test('siempre salen iguales', () => {
    expect(crearManchas(LADO)).toEqual(manchas);
  });
});
