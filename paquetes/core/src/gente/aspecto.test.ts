import { expect, test } from 'vitest';
import type { Gente } from '../ciudad/contrato.ts';
import { vestir } from './aspecto.ts';
import type { Caminante, Persona } from './persona.ts';

const gente: Gente = {
  personajes: {
    ana: {
      altura: 1.6,
      colores: { piel: [1, 2], pelo: [3], arriba: [4, 5, 6], abajo: [7, 8, 9] },
      falda: true,
      peso: 1,
    },
  },
  densidad: 1,
  alcance: 100,
  semilla: 5,
};
/** Nueve personas en senderos seguidos: justo las combinaciones de ropa que hay. */
const crear = (separacion: number) =>
  Array.from(
    { length: 9 },
    (_, i): Caminante => ({
      id: `persona-${i}`,
      personaje: 'ana',
      recorrido: {
        tipo: 'ruta',
        desde: { x: 0, z: i * separacion },
        hasta: { x: 20, z: i * separacion },
        largo: 20,
        nivel: 0,
      },
      velocidad: 1.2,
      fase: 0,
    }),
  );
const contarRopas = (personas: readonly Persona[]) =>
  new Set(vestir(gente, personas).map(({ arriba, abajo }) => `${arriba} ${abajo}`)).size;

test('quienes pueden cruzarse llevan ropa distinta', () => {
  expect(contarRopas(crear(2).slice(0, 6))).toBe(6);
  // Lejos unos de otros sí se puede repetir.
  expect(contarRopas(crear(50))).toBeLessThan(9);
});

test('la misma semilla viste igual, y los cuerpos cambian poco', () => {
  const personas = crear(2);
  const aspectos = vestir(gente, personas);
  expect(vestir(gente, personas)).toEqual(aspectos);
  expect(vestir({ ...gente, semilla: 6 }, personas)).not.toEqual(aspectos);
  expect(new Set(aspectos.map(({ altura }) => altura)).size).toBe(9);
  for (const { altura, falda, peloLargo } of aspectos) {
    expect(Math.abs(altura / 1.6 - 1)).toBeLessThanOrEqual(0.04);
    expect([falda, peloLargo]).toEqual([true, false]);
  }
});
