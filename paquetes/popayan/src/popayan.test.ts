import { revisarCiudad } from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from './index.ts';

test('los datos de Popayán cumplen el contrato del core', () => {
  expect(revisarCiudad(popayan)).toEqual([]);
});

test('el centro no llega vacío', () => {
  expect(popayan.edificios.length).toBeGreaterThan(50);
  expect(popayan.vias.length).toBeGreaterThan(10);
});
