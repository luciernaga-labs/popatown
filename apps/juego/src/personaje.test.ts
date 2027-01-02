import { expect, test } from 'vitest';
import { parteLibre } from './personaje.ts';

test('en un celular parado queda libre encima de la ventana, debajo de los enlaces', () => {
  const libre = parteLibre(
    { left: 16, top: 440, right: 374, bottom: 828 },
    { ancho: 390, alto: 844, desde: 84 },
  );
  expect(libre).toMatchObject({ x: 0, ancho: 1 });
  expect(libre.y).toBeCloseTo(84 / 844);
  expect(libre.y + libre.alto).toBeCloseTo(440 / 844);
});

test('acostado, o en un computador, queda a la derecha', () => {
  for (const [ancho, alto] of [
    [844, 390],
    [1200, 800],
  ] as const) {
    const libre = parteLibre(
      { left: 16, top: 80, right: 316, bottom: alto - 16 },
      { ancho, alto, desde: 0 },
    );
    expect(libre).toMatchObject({ y: 0, alto: 1 });
    expect(libre.x + libre.ancho).toBeCloseTo(1);
    expect(libre.x * ancho).toBeCloseTo(316);
  }
});
