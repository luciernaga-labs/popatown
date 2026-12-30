import { Color, SRGBColorSpace } from 'three';
import { expect, test } from 'vitest';
import { Malla } from '../malla/malla.ts';
import { aGeometria, coloresCortos } from './geometria.ts';

test('ningún tono de la pantalla se pierde ni se junta con otro', () => {
  const grises = Array.from({ length: 256 }, (_, i) => i / 255);
  const colores = coloresCortos(grises.flatMap((gris) => [gris, gris, gris]));
  const vuelven = grises.map((_, i) => {
    const color = new Color(colores.getX(i), colores.getY(i), colores.getZ(i));
    const { r, g, b } = color.getRGB({ r: 0, g: 0, b: 0 }, SRGBColorSpace);
    return [r, g, b].map((canal) => Math.round(canal * 255));
  });
  expect(vuelven).toEqual(grises.map((_, i) => [i, i, i]));
});

test('la geometría conserva la forma, la normal y un color sin transparencia', () => {
  const malla = new Malla();
  malla.triangulo([0, 0, 0], [4, 0, 1], [0, 3, 0], [0, 0, 1], 0xffffff);
  const { position, normal, color } = aGeometria(malla).attributes;
  expect([...(position?.array ?? [])]).toEqual(malla.posiciones);
  for (let i = 0; i < 3; i++) {
    const leida = [normal?.getX(i), normal?.getY(i), normal?.getZ(i)];
    for (const [eje, valor] of leida.entries()) {
      expect(valor).toBeCloseTo(malla.normales[i * 3 + eje] ?? 0, 4);
    }
    expect(color?.getW(i)).toBe(1);
  }
  // Alineados a 4 bytes por vértice.
  for (const { array, count } of [normal, color].flatMap((uno) => uno ?? [])) {
    expect((array.byteLength / count) % 4).toBe(0);
  }
});
