import { revisarCiudad } from '@popatown/core';
import { expect, test } from 'vitest';
import { aplicarRecetas } from './aplicar-recetas.ts';
import { popayan } from './index.ts';

test('los datos de Popayán cumplen el contrato del core', () => {
  expect(revisarCiudad(popayan)).toEqual([]);
});

test('el centro no llega vacío', () => {
  expect(popayan.edificios.length).toBeGreaterThan(50);
  expect(popayan.vias.length).toBeGreaterThan(10);
});

test('el parque es verde y sus cuatro calles son de piedra', () => {
  expect(popayan.suelos?.some(({ superficie }) => superficie === 'pasto')).toBe(true);
  // Las cuatro líneas peatonales que rodean el jardín en OpenStreetMap.
  const costados = ['via-1490622776', 'via-1497655380', 'via-1497655382', 'via-1497655385'];
  for (const id of costados) {
    expect(popayan.vias.find((via) => via.id === id)?.superficie).toBe('piedra');
  }
});

test('avisa si una receta apunta a un edificio que no existe', () => {
  const receta = { fachada: { techo: 'teja', frentes: [] } } as const;
  expect(() => aplicarRecetas(popayan.edificios, { 'edificio-0': receta })).toThrow('edificio-0');
});
