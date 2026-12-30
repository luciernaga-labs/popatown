import { expect, test } from 'vitest';
import { crearMirada } from './mirada.ts';
import { crearProyeccion } from './proyeccion.ts';

const proyeccion = crearProyeccion([10, 45]);
const casa = (x: number, z: number, altura?: number) => ({
  contorno: (
    [
      [-10, -10],
      [10, -10],
      [10, 10],
      [-10, 10],
    ] as const
  ).map(([dx, dz]) => proyeccion.aCoordenada({ x: x + dx, z: z + dz })),
  ...(altura === undefined ? {} : { altura }),
});

test('una casa tapa lo que tiene detrás, desde cualquier lado', () => {
  const tapa = crearMirada([casa(50, 50)], proyeccion);
  expect(tapa({ x: 0, z: 50 }, { x: 100, z: 50 })).toBe(true);
  expect(tapa({ x: 50, z: 100 }, { x: 50, z: 0 })).toBe(true);
  expect(tapa({ x: 0, z: 0 }, { x: 100, z: 100 })).toBe(true);
  expect(tapa({ x: 0, z: 39 }, { x: 100, z: 39 })).toBe(false);
  expect(tapa({ x: 0, z: 50 }, { x: 35, z: 50 })).toBe(false);
});

test('por encima de un muro bajo sí se ve', () => {
  const [desde, hacia] = [
    { x: 0, z: 50 },
    { x: 100, z: 50 },
  ];
  expect(crearMirada([casa(50, 50, 2)], proyeccion)(desde, hacia)).toBe(false);
  expect(crearMirada([casa(50, 50, 7)], proyeccion)(desde, hacia)).toBe(true);
});
