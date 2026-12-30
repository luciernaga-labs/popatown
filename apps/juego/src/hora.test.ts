import { expect, test } from 'vitest';
import { horaLocal, leerHora } from './hora.ts';

test('lee la hora de la dirección', () => {
  expect(leerHora('17:30')).toBe(17.5);
  expect(leerHora('6')).toBe(6);
  expect(leerHora('00:00')).toBe(0);
  for (const mala of [null, '', '24', '9:75', 'tarde', '-3']) {
    expect(leerHora(mala)).toBeUndefined();
  }
});

test('sabe qué hora es en Popayán', () => {
  const enPopayan = (fecha: string) => horaLocal(new Date(fecha), -5);
  expect(enPopayan('2026-12-30T19:30:00Z')).toBe(14.5);
  expect(enPopayan('2026-12-31T02:15:00Z')).toBe(21.25);
  expect(enPopayan('2026-12-31T05:00:00Z')).toBe(0);
});
