import { expect, test } from 'vitest';
import { leerTiempos } from './tiempo.ts';

test('lee uno o varios tiempos, en orden', () => {
  expect(leerTiempos('Lluvia')).toHaveLength(1);
  const [antes, despues] = leerTiempos('seco, aguacero');
  expect(antes?.lluvia).toBe(0);
  expect(despues?.lluvia).toBe(1);
});

test('lo que no se entiende no cuenta', () => {
  expect(leerTiempos(null)).toEqual([]);
  expect(leerTiempos('')).toEqual([]);
  expect(leerTiempos('granizo')).toEqual([]);
});
