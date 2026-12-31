import { expect, test } from 'vitest';
import { type CebraPuesta, cebrasAlFrente } from './cebras.ts';

const cebra: CebraPuesta = {
  id: 'cebra',
  desde: [0, 0],
  hasta: [0, 0],
  a: { x: 0, z: 6 },
  b: { x: 0, z: -6 },
  ancho: 3,
  turno: { ciclo: 40, desde: 5 },
  gente: 2,
};
/** Hacia el oriente, a 15 m de la cebra. */
const pose = { x: -15, z: 0, rumbo: Math.PI / 2 };
const hay = (reloj: number, cambio: Partial<typeof pose> = {}, metros = 20) =>
  cebrasAlFrente([cebra], { ...pose, ...cambio }, metros, reloj);

test('dice dónde empieza la cebra mientras pasa gente', () => {
  const [punto] = hay(8);
  expect(punto?.x).toBeCloseTo(-1.5);
  expect(punto?.z).toBeCloseTo(0);
  expect(hay(30)).toEqual([]);
});

test('no cuenta la que queda atrás, lejos o al lado', () => {
  expect(hay(8, { rumbo: -Math.PI / 2 })).toEqual([]);
  expect(hay(8, {}, 10)).toEqual([]);
  expect(hay(8, { z: 12 })).toEqual([]);
  expect(hay(8, { x: 0, z: 15, rumbo: 0 })).toEqual([]);
});
