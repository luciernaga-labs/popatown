import { expect, test } from 'vitest';
import { rodea } from '../malla/poligonos.ts';
import { parteEn } from './nivel.ts';
import type { ParteDeSuelo } from './repartir.ts';

const cuadro = (x: number, z: number, medio: number) => [
  { x: x - medio, z: z - medio },
  { x: x + medio, z: z - medio },
  { x: x + medio, z: z + medio },
  { x: x - medio, z: z + medio },
];
const rombo = (x: number, z: number, medio: number) => [
  { x: x - medio, z },
  { x, z: z - medio },
  { x: x + medio, z },
  { x, z: z + medio },
];
const partes: ParteDeSuelo[] = [
  // Con un hueco, y dentro del hueco una isla.
  { superficie: 'piedra', nivel: 0, anillos: [cuadro(0, 0, 9), rombo(0, 0, 6), cuadro(0, 0, 2)] },
  { superficie: 'pasto', nivel: 0, anillos: [rombo(4, 3, 7), rombo(-20, 5, 3)] },
  { superficie: 'base', nivel: 0, anillos: [cuadro(0, 0, 30)] },
];

test('da la primera parte que tiene el punto adentro, igual que mirar anillo por anillo', () => {
  const halladas = new Set<ParteDeSuelo | undefined>();
  for (let x = -33.3; x < 34; x += 0.7) {
    for (let z = -33.1; z < 34; z += 0.7) {
      const punto = { x, z };
      const esperada = partes.find(
        ({ anillos }) => anillos.filter((anillo) => rodea(anillo, punto)).length % 2 === 1,
      );
      const hallada = parteEn(partes, punto);
      expect(hallada).toBe(esperada);
      halladas.add(hallada);
    }
  }
  expect(halladas.size).toBe(4);
});

test('sin partes no hay nada', () => {
  expect(parteEn([], { x: 0, z: 0 })).toBeUndefined();
});
