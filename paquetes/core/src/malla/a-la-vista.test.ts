import { expect, test } from 'vitest';
import { crearALaVista } from './a-la-vista.ts';

const casa = (x: number, z: number) => ({ x0: x - 5, x1: x + 5, z0: z - 5, z1: z + 5 });
const NOROESTE = -Math.PI / 4;

test('ve lo que tiene al frente y no lo que queda de espaldas o al lado', () => {
  const seVe = crearALaVista({ x: 10, z: 20 }, 0, Math.PI / 2, 50);
  expect(seVe(casa(10, -280))).toBe(true);
  expect(seVe(casa(220, -200))).toBe(true);
  expect(seVe(casa(10, 320))).toBe(false);
  expect(seVe(casa(310, 0))).toBe(false);
  expect(seVe(casa(-290, 0))).toBe(false);
});

test('el rumbo gira hacia el oriente', () => {
  const seVe = crearALaVista({ x: 0, z: 0 }, NOROESTE, Math.PI / 3, 50);
  expect(seVe(casa(-200, -200))).toBe(true);
  expect(seVe(casa(200, -200))).toBe(false);
});

test('cuenta lo que apenas asoma por una orilla, y lo cercano aunque quede atrás', () => {
  const seVe = crearALaVista({ x: 0, z: 0 }, 0, Math.PI / 2, 50);
  expect(seVe(casa(206, -200))).toBe(true);
  expect(seVe(casa(230, -200))).toBe(false);
  expect(seVe(casa(0, 40))).toBe(true);
});
