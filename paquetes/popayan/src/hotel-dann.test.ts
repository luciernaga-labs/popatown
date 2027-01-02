import { apoyarCasas, triangulosPorNivel } from '@popatown/core';
import { expect, test } from 'vitest';
import { enElHotel, PATIO, PISO } from './fachadas/convento-planta.ts';
import { popayan } from './index.ts';
import { modelosDelHotel } from './objetos/hotel-dann.ts';
import { caminar } from './pruebas/calle.ts';
import { proyeccion, relieve } from './pruebas/ciudad.ts';

test('el piso del claustro queda a la altura del edificio', () => {
  const { base } = apoyarCasas(popayan, proyeccion, relieve.terrenoEn)('conjunto-9900484');
  expect(Math.abs(base - PISO)).toBeLessThan(0.05);
});

test('se entra por la reja, se cruza el zaguán y se le da la vuelta al claustro', () => {
  const { sur, norte, occidente, oriente } = PATIO;
  const ruta = (
    [
      [-1, 0],
      [13, 0],
      [sur - 1.2, 0],
      [sur - 1.2, oriente + 1.2],
      [norte + 1.2, oriente + 1.2],
      [norte + 1.2, occidente - 1.2],
      [sur - 1.2, occidente - 1.2],
      [sur - 1.2, 0],
      [sur + 5, 0],
      [sur - 1.2, 0],
      [-1, 0],
    ] as const
  ).map(([alNorte, alOriente]) => proyeccion.aMetros(enElHotel(alNorte, alOriente)));
  const { llega, demoras } = caminar(ruta);
  expect(llega, `parada ${demoras.length + 1}`).toBe(true);
});

test('el arco del claustro es liviano: se repite 42 veces', () => {
  const [cerca = 0, medio = 0, lejos = 0] = triangulosPorNivel(
    modelosDelHotel['arco-del-claustro'] ?? { piezas: [] },
  );
  expect(cerca).toBeLessThanOrEqual(500);
  expect(medio).toBeLessThanOrEqual(225);
  expect(lejos).toBeLessThanOrEqual(145);
});
