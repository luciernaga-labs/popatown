import { crearProyeccion, rodea } from '@popatown/core';
import { expect, test } from 'vitest';
import { arboles } from './arboles/parque-caldas.ts';
import { objetosDeJardin } from './jardines.ts';
import { objetos } from './objetos/parque-caldas.ts';
import { ORIGEN } from './origen.ts';
import { jardineras } from './suelo/parque-caldas.ts';

const { aMetros } = crearProyeccion(ORIGEN);
const camas = jardineras.map(({ contorno }) => contorno.map(aMetros));

test('hay setos y matas, y todos nacen en el césped', () => {
  for (const modelo of ['seto', 'mata']) {
    expect(objetosDeJardin.filter((uno) => uno.modelo === modelo).length).toBeGreaterThan(30);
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
