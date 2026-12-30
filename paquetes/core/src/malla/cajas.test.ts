import { expect, test } from 'vitest';
import { cabe, cajaDe, seTocan } from './cajas.ts';
import { restar, restarCercanos } from './poligonos.ts';

const cuadro = (x: number, z: number, lado: number) => [
  { x, z },
  { x: x + lado, z },
  { x: x + lado, z: z + lado },
  { x, z: z + lado },
];

test('la caja encierra todos los puntos', () => {
  expect(cajaDe(cuadro(-2, 3, 5))).toEqual({ x0: -2, x1: 3, z0: 3, z1: 8 });
});

test('dos cajas que comparten el borde se tocan', () => {
  const caja = cajaDe(cuadro(0, 0, 2));
  expect(seTocan(caja, cajaDe(cuadro(2, 0, 2)))).toBe(true);
  expect(seTocan(caja, cajaDe(cuadro(2.1, 0, 2)))).toBe(false);
});

test('una caja cabe si no se sale más de lo permitido', () => {
  const grande = cajaDe(cuadro(0, 0, 2));
  const corrida = cajaDe(cuadro(1.005, 0, 1));
  expect(cabe(corrida, grande)).toBe(false);
  expect(cabe(corrida, grande, 0.01)).toBe(true);
});

test('restar solo lo cercano da lo mismo que restarlo todo', () => {
  const zona = [cuadro(0, 0, 10)];
  const huecos = [cuadro(2, 2, 3), cuadro(9, 9, 4), cuadro(40, 0, 5)];
  expect(restarCercanos(zona, huecos)).toEqual(restar(zona, huecos));
  expect(restarCercanos([], huecos)).toEqual([]);
});
