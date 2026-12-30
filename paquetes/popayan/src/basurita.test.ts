import {
  arrastrar,
  crearChoques,
  crearProyeccion,
  crearRelieve,
  regar,
  reunirEstorbos,
  rodea,
  soploEn,
} from '@popatown/core';
import { expect, test } from 'vitest';
import { basurita } from './basurita.ts';
import { popayan } from './index.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const choques = crearChoques(reunirEstorbos(popayan, relieve, proyeccion));

test('cada reguero nace en un sitio despejado', () => {
  for (const { id, en } of basurita.regueros) {
    const centro = proyeccion.aMetros(en);
    for (const [dx, dz] of [
      [0.01, 0],
      [0, 0.01],
    ] as const) {
      const llega = choques.mover(centro, { x: centro.x + dx, z: centro.z + dz }, 0.16);
      expect(Math.hypot(llega.x - centro.x - dx, llega.z - centro.z - dz), id).toBeLessThan(0.001);
    }
  }
});

test('es poquita', () => {
  const todas = basurita.regueros.flatMap(({ cuantas }) => Object.values(cuantas));
  expect(todas.reduce((suma, una) => suma + una, 0)).toBeLessThan(90);
});

test('no quedan amontonadas ni encima de las jardineras', () => {
  const puestas = regar(popayan, proyeccion, { choques, alturaEn: relieve.alturaEn });
  const juntas = puestas.filter(({ inicio }, i) =>
    puestas.some(
      ({ inicio: otra }, j) => i !== j && Math.hypot(otra.x - inicio.x, otra.z - inicio.z) < 0.1,
    ),
  );
  expect(juntas.length).toBeLessThan(puestas.length * 0.1);
  for (const { inicio } of puestas) {
    expect(relieve.alturaEn(inicio) - relieve.terrenoEn(inicio)).toBeLessThan(0.3);
  }
});

test('dos minutos de viento fuerte no las meten en una casa ni las suben a una jardinera', () => {
  const piso = { choques, alturaEn: relieve.alturaEn };
  const casas = popayan.edificios.map(({ contorno }) => contorno.map(proyeccion.aMetros));
  // Fuerza 1 hacia el nororiente, como a la una de la tarde.
  const empuje = { x: Math.SQRT1_2, z: -Math.SQRT1_2 };
  let recorrido = 0;
  for (const { cosa, inicio } of regar(popayan, proyeccion, piso)) {
    let estado = inicio;
    for (let i = 0; i < 120 * 20; i++) {
      estado = arrastrar(cosa, estado, soploEn(estado, empuje, i / 20), 1 / 20, piso);
    }
    recorrido += Math.hypot(estado.x - inicio.x, estado.z - inicio.z);
    expect(casas.some((casa) => rodea(casa, estado))).toBe(false);
    expect(relieve.alturaEn(estado) - relieve.terrenoEn(estado)).toBeLessThan(0.3);
  }
  expect(recorrido).toBeGreaterThan(100);
});
