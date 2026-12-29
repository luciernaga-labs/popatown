import { revisarCiudad } from '@popatown/core';
import { expect, test } from 'vitest';
import { aplicarRecetas } from './fachadas/receta.ts';
import { popayan } from './index.ts';

test('los datos de Popayán cumplen el contrato del core', () => {
  expect(revisarCiudad(popayan)).toEqual([]);
});

test('el centro no llega vacío', () => {
  expect(popayan.edificios.length).toBeGreaterThan(50);
  expect(popayan.vias.length).toBeGreaterThan(10);
});

test('avisa si una receta apunta a un edificio que no existe', () => {
  const receta = { fachada: { techo: 'teja', frentes: [] } } as const;
  expect(() => aplicarRecetas(popayan.edificios, { 'edificio-0': receta })).toThrow('edificio-0');
});
