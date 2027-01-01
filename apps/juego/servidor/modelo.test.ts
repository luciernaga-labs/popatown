import { expect, test } from 'vitest';
import { leerModelo } from './modelo.ts';

const LAS_9 = Date.parse('2026-12-31T09:00:00Z');
const LAS_9_Y_20 = LAS_9 + 20 * 60_000;
/** La primera hora trae la lluvia de 8 a 9, y la segunda la de 9 a 10. */
const respuesta = (milimetros: unknown, nubes: unknown = 40) => ({
  hourly: {
    time: [LAS_9 / 1000, LAS_9 / 1000 + 3600],
    precipitation: [9, milimetros],
    cloud_cover: [100, nubes],
    wind_speed_10m: [0, 23],
  },
});

test('lee la hora que va corriendo', () => {
  expect(leerModelo(respuesta(0), LAS_9_Y_20)).toEqual({
    hora: LAS_9_Y_20,
    tiempo: { nublado: 0.4, lluvia: 0, viento: 0.5 },
  });
});

test('solo llueve desde medio milímetro', () => {
  const lluvia = (milimetros: number) =>
    leerModelo(respuesta(milimetros), LAS_9_Y_20)?.tiempo.lluvia;
  expect([0.1, 0.49, 0.5, 2.5, 8].map(lluvia)).toEqual([0, 0, 0.3, 0.65, 1]);
  expect(leerModelo(respuesta(0.5), LAS_9_Y_20)?.tiempo.nublado).toBe(1);
});

test('no sirve si no trae la hora de ahora o si no se entiende', () => {
  expect(leerModelo(respuesta(1), LAS_9 + 5 * 3_600_000)).toBeUndefined();
  expect(leerModelo(respuesta(null), LAS_9_Y_20)).toBeUndefined();
  for (const rara of [undefined, null, [], {}, 'nada', { hourly: null }]) {
    expect(leerModelo(rara, LAS_9_Y_20)).toBeUndefined();
  }
});
