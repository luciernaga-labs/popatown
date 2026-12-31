import { crearProyeccion, crearRelieve, ocupar, pararEnSuPiso, pieDeArbol } from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from './index.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const { gente, arboles = [] } = popayan;
if (!gente) throw new Error('Popayán no tiene gente');

test('nadie de pie flota ni se hunde, ni queda con un pie en el aire', () => {
  const dePie = pararEnSuPiso(
    relieve,
    ocupar(popayan, relieve.partes, proyeccion, gente.semilla),
  ).filter(({ recorrido }) => recorrido.asiento === undefined);
  expect(dePie.length).toBeGreaterThan(40);
  const mal = dePie.filter(({ recorrido }) => {
    const pies = relieve.terrenoEn(recorrido) + recorrido.nivel;
    return [
      [0, 0],
      [0.15, 0],
      [-0.15, 0],
      [0, 0.15],
      [0, -0.15],
    ].some(([dx = 0, dz = 0]) => {
      const piso = relieve.alturaEn({ x: recorrido.x + dx, z: recorrido.z + dz });
      return Math.abs(pies - piso) > 0.05;
    });
  });
  expect(mal.map(({ id }) => id)).toEqual([]);
});

/** Los que no se paran en el terreno, porque su piso está más abajo. */
const BAJAN = ['plaza-biblioteca-1', 'plaza-biblioteca-2'];

test('solo esos árboles se apartan del terreno', () => {
  const bajan = arboles.filter(({ en }) => {
    const punto = proyeccion.aMetros(en);
    return pieDeArbol(relieve, punto) !== relieve.terrenoEn(punto);
  });
  expect(bajan.map(({ id }) => id)).toEqual(BAJAN);
});
