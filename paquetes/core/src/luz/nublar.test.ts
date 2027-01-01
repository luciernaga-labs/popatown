import { expect, test } from 'vitest';
import type { Ambiente } from '../ciudad/contrato.ts';
import { nublar } from './nublar.ts';

const tarde: Ambiente = {
  hora: 17,
  sol: { color: 0xffc080, intensidad: 3 },
  relleno: { cielo: 0x90b0e0, piso: 0x806040, intensidad: 1 },
  cielo: { alto: 0x2060c0, medio: 0x80b0e8, horizonte: 0xf0d0a0 },
  nubes: { borde: 0xffffff, centro: 0xb0b0c0, cantidad: 0.3 },
  niebla: { color: 0xc0d0e0, densidad: 0.001 },
  exposicion: 1,
};
const colorido = (color: number) => {
  const canales = [color >> 16, (color >> 8) & 255, color & 255];
  return Math.max(...canales) - Math.min(...canales);
};

test('despejado es el mismo ambiente', () => {
  expect(nublar(tarde, 0, 0)).toBe(tarde);
});

test('cubierto, el sol queda en cero exacto y el cielo pierde el color', () => {
  const gris = nublar(tarde, 1, 1);
  expect(gris.sol.intensidad).toBe(0);
  expect(gris.relleno.intensidad).toBeGreaterThan(tarde.relleno.intensidad);
  for (const cual of ['alto', 'medio', 'horizonte'] as const) {
    expect(colorido(gris.cielo[cual])).toBeLessThan(25);
  }
  expect(gris.nubes.cantidad).toBeGreaterThan(0.9);
  expect(gris.niebla.densidad).toBeGreaterThan(tarde.niebla.densidad);
});

test('cuando se va el sol, el gris se vuelve azul', () => {
  const ocaso: Ambiente = {
    ...tarde,
    cielo: { alto: 0x2c4272, medio: 0x647a9e, horizonte: 0xd8b49c },
  };
  const { medio, horizonte } = nublar(ocaso, 1, 0).cielo;
  expect((medio & 255) - (medio >> 16)).toBeGreaterThan(40);
  expect((horizonte & 255) - (horizonte >> 16)).toBeGreaterThan(40);
});

test('de noche sigue siendo de noche', () => {
  const noche: Ambiente = {
    ...tarde,
    cielo: { alto: 0x05070f, medio: 0x0a0f1c, horizonte: 0x141a28 },
  };
  expect(nublar(noche, 1, 1).cielo.medio & 255).toBeLessThan(40);
});
