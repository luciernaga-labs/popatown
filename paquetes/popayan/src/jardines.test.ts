import { crearProyeccion, rodea } from '@popatown/core';
import { expect, test } from 'vitest';
import { arboles } from './arboles/parque-caldas.ts';
import { objetosDeJardin } from './jardines.ts';
import { objetos } from './objetos/parque-caldas.ts';
import { ORIGEN } from './origen.ts';
import { jardineras } from './suelo/parque-caldas.ts';

const { aMetros } = crearProyeccion(ORIGEN);
const camas = jardineras.map(({ contorno }) => contorno.map(aMetros));

test('hay azaleas, matas rayadas y de hoja larga, y todas nacen en el césped', () => {
  for (const clase of ['azalea', 'mata-rayada', 'mata-parque']) {
    expect(objetosDeJardin.filter(({ id }) => id.startsWith(clase)).length).toBeGreaterThan(30);
  }
  for (const { id, en } of objetosDeJardin) {
    expect(
      camas.some((cama) => rodea(cama, aMetros(en))),
      id,
    ).toBe(true);
  }
});

test('ninguno queda en un tronco ni en un farol', () => {
  const pies = [
    ...arboles.map(({ en, radioTronco }) => ({ ...aMetros(en), radio: radioTronco * 1.45 })),
    ...objetos.map(({ en }) => ({ ...aMetros(en), radio: 0.24 })),
  ];
  for (const { id, en } of objetosDeJardin) {
    const { x, z } = aMetros(en);
    const aire = Math.min(...pies.map((pie) => Math.hypot(pie.x - x, pie.z - z) - pie.radio));
    expect(aire, id).toBeGreaterThan(0.4);
  }
});

test('en el borde occidental las azaleas van sueltas, en una sola fila y de distinto tamaño', () => {
  const fila = objetosDeJardin.filter(({ id }) => id.startsWith('azalea-parque-zona-verde-4-'));
  expect(fila.length).toBeGreaterThan(8);
  for (const [i, { id, en }] of fila.entries()) {
    const anterior = fila[i - 1];
    if (!anterior) continue;
    const [a, b] = [aMetros(anterior.en), aMetros(en)];
    expect(Math.hypot(a.x - b.x, a.z - b.z), id).toBeGreaterThan(0.95);
  }
  const tamanos = fila.map(({ escala = 1 }) => escala);
  expect(Math.max(...tamanos) - Math.min(...tamanos)).toBeGreaterThan(0.25);
});
