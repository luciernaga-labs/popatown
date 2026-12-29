import { expect, test } from 'vitest';
import type { Anillo } from '../malla/poligonos.ts';
import { tramosDe } from './eje.ts';

const area = (anillo: Anillo) =>
  Math.abs(
    anillo.reduce((suma, a, i) => {
      const b = anillo[(i + 1) % anillo.length] ?? a;
      return suma + a.x * b.z - b.x * a.z;
    }, 0) / 2,
  );
const cuadrado = (x: number, z: number, lado: number): Anillo => [
  { x, z },
  { x: x + lado, z },
  { x: x + lado, z: z + lado },
  { x, z: z + lado },
];

test('un eje derecho mide a lo largo y a lo ancho, y no recorta nada', () => {
  const [tramo, ...resto] = tramosDe([
    { x: 10, z: 0 },
    { x: 10, z: 5 },
  ]);
  expect(resto).toEqual([]);
  const [largo = 0, ancho = 0] = tramo?.medir({ x: 8, z: 7 }) ?? [];
  expect(largo).toBeCloseTo(7);
  expect(ancho).toBeCloseTo(2);
  const lejos = cuadrado(-100, -100, 300);
  expect(tramo?.recortar(lejos)).toEqual(lejos);
});

test('en una esquina, los dos tramos se reparten el piso sin montarse', () => {
  const tramos = tramosDe([
    { x: 0, z: 0 },
    { x: 10, z: 0 },
    { x: 10, z: 10 },
  ]);
  const esquina = cuadrado(9, -1, 2);
  const partes = tramos.map(({ recortar }) => area(recortar(esquina)));
  expect(partes[0]).toBeCloseTo(2);
  expect(partes[1]).toBeCloseTo(2);
  // El dibujo sigue: en el quiebre, los dos miden lo mismo.
  expect(tramos.map(({ medir }) => medir({ x: 10, z: 0 })[0])).toEqual([10, 10]);
});

test('un eje que da la vuelta cubre el camino una sola vez', () => {
  const vuelta = [...cuadrado(0, 0, 40), { x: 0, z: 0 }];
  const tramos = tramosDe(vuelta);
  for (const pedazo of [cuadrado(-2, -2, 4), cuadrado(18, 38, 4), cuadrado(38, 10, 4)]) {
    const suma = tramos.reduce((total, { recortar }) => total + area(recortar(pedazo)), 0);
    expect(suma).toBeCloseTo(16);
  }
});
