import {
  crearChoques,
  crearHombro,
  crearProyeccion,
  crearRelieve,
  NO_CABE,
  RADIO_JUGADOR,
  reunirEstorbos,
} from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from './index.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const choques = crearChoques(reunirEstorbos(popayan, relieve, proyeccion));
const CUADRO = 1 / 60;
/** Radianes por segundo que gira quien juega con el pulgar. */
const GIRA = 1.9;
const CAMINANDO = 1.7;
const corto = (angulo: number) => Math.atan2(Math.sin(angulo), Math.cos(angulo));

/** Metros desde el centro del mapa. Los que doblan pegados al muro empujan contra él, como pasa de verdad. */
test.each<[string, readonly (readonly [number, number])[]]>([
  ['la esquina de la Torre, hacia el sur', [[-60, 26], [-71, 33], [-75, 40], [-75, 52]]], // biome-ignore format: se lee como tabla
  ['la esquina de la Torre, de vuelta', [[-75.3, 52], [-74, 42], [-72.6, 36], [-71, 33], [-60, 26]]], // biome-ignore format: se lee como tabla
  ['el andén angosto de la carrera 7', [[-73.6, 39], [-77, 54]]], // biome-ignore format: se lee como tabla
  ['el mismo andén, de vuelta', [[-77, 54], [-73.6, 39]]], // biome-ignore format: se lee como tabla
])('la cámara sigue a quien camina sin perderlo ni brincar: %s', (_, ruta) => {
  const [[x0, z0] = [0, 0], ...resto] = ruta;
  const [[x1, z1] = [0, 0]] = resto;
  const hombro = crearHombro(choques, relieve.alturaEn);
  let en = { x: x0, z: z0 };
  let rumbo = Math.atan2(x1 - x0, z0 - z1);
  let antes: { x: number; z: number } | undefined;
  let peor = 0;
  let cerca = Number.POSITIVE_INFINITY;
  for (const [x, z] of resto) {
    for (let i = 0; Math.hypot(x - en.x, z - en.z) > 0.9; i++) {
      if (i > 3000) throw new Error('No llegó');
      const hacia = Math.atan2(x - en.x, en.z - z);
      const gira = corto(hacia - rumbo) * 3;
      rumbo += Math.min(Math.max(gira, -GIRA), GIRA) * CUADRO;
      const paso = CAMINANDO * CUADRO;
      const quiere = { x: en.x + Math.sin(hacia) * paso, z: en.z - Math.cos(hacia) * paso };
      en = choques.mover(en, quiere, RADIO_JUGADOR);
      const ojo = hombro.mover(en, { rumbo, inclinacion: 0 }, CUADRO);
      if (antes) peor = Math.max(peor, Math.hypot(ojo.x - antes.x, ojo.z - antes.z));
      cerca = Math.min(cerca, Math.hypot(ojo.x - en.x, ojo.z - en.z));
      antes = ojo;
    }
  }
  expect(peor).toBeLessThan(0.15);
  expect(cerca).toBeGreaterThan(NO_CABE);
});
