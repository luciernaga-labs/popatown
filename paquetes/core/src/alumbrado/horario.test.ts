import { expect, test } from 'vitest';
import { encendido } from './horario.ts';

const horario = { prende: 18, apaga: 5.75, demora: 0.35 };

test('de día está apagado y de noche del todo encendido, también al cruzar las 24', () => {
  for (const turno of [0, 0.5, 1]) {
    for (const hora of [6.5, 9, 12, 17.99]) expect(encendido(horario, turno, hora)).toBe(0);
    for (const hora of [19, 23.99, 0, 3, 5.7]) expect(encendido(horario, turno, hora)).toBe(1);
  }
});

test('no prenden ni se apagan todos al tiempo', () => {
  expect(encendido(horario, 0, 18.1)).toBe(1);
  expect(encendido(horario, 1, 18.1)).toBe(0);
  expect(encendido(horario, 0, 5.9)).toBe(0);
  expect(encendido(horario, 1, 5.9)).toBe(1);
});

test('la bombilla calienta poco a poco', () => {
  const niveles = [18, 18.01, 18.02, 18.03].map((hora) => encendido(horario, 0, hora));
  expect(niveles).toEqual([...niveles].sort((a, b) => a - b));
  expect(niveles[0]).toBe(0);
  expect(niveles[1]).toBeGreaterThan(0);
  expect(niveles[1]).toBeLessThan(1);
});
