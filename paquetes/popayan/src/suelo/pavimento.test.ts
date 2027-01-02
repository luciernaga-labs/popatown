import { expect, test } from 'vitest';
import { popayan } from '../index.ts';

test('solo la carrera 3 es de concreto', () => {
  const deConcreto = popayan.vias.filter(({ pavimento }) => pavimento === 'concreto');
  expect(new Set(deConcreto.map(({ nombre }) => nombre))).toEqual(new Set(['Carrera 3']));
});
