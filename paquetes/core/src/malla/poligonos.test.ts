import { expect, test } from 'vitest';
import { giro, triangular } from './poligonos.ts';

test('lo que no tiene entradas se parte en abanico, sin perder esquinas', () => {
  const hexagono = Array.from({ length: 6 }, (_, i) => ({
    x: Math.cos((i * Math.PI) / 3) * 2,
    z: Math.sin((i * Math.PI) / 3) * 2,
  }));
  const [primera] = hexagono;
  if (!primera) throw new Error('Falta la primera punta');
  // Una punta repetida no es un tramo recto.
  const partes = triangular([[primera, ...hexagono]], []);
  expect(partes).toHaveLength(4);
  const area = partes.reduce((suma, parte) => suma + Math.abs(giro(parte)), 0) / 2;
  expect(area).toBeCloseTo(6 * Math.sqrt(3), 2);
});
