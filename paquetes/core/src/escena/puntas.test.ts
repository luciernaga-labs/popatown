import { expect, test } from 'vitest';
import { Malla } from '../malla/malla.ts';
import { aGeometria } from './geometria.ts';
import { compartirPuntas } from './puntas.ts';

const cuadrado = (malla: Malla, x: number, color: number) =>
  malla.cuadro([x, 0, 0], [x + 1, 0, 0], [x + 1, 1, 0], [x, 1, 0], [0, 0, 1], color);

test('un cuadrado queda con cuatro puntas y los triángulos no cambian', () => {
  const malla = new Malla();
  cuadrado(malla, 0, 0xffffff);
  cuadrado(malla, 1, 0xff0000);
  const suelta = aGeometria(malla);
  const junta = compartirPuntas(aGeometria(malla));
  expect(junta.getAttribute('position').count).toBe(8);
  // Al deshacer la lista vuelven las mismas puntas y en el mismo orden.
  const deshecha = junta.toNonIndexed();
  for (const nombre of ['position', 'normal', 'color']) {
    expect(deshecha.getAttribute(nombre).array).toEqual(suelta.getAttribute(nombre).array);
  }
});

test('no junta puntas que están en el mismo sitio pero difieren en algo', () => {
  const malla = new Malla();
  malla.triangulo([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], 0xffffff);
  malla.triangulo([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], 0xff0000);
  expect(compartirPuntas(aGeometria(malla)).getAttribute('position').count).toBe(6);
});
