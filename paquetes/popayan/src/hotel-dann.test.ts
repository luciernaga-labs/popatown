import {
  apoyarCasas,
  avanzar,
  crearArriba,
  crearChoques,
  crearMundo,
  crearProyeccion,
  crearRelieve,
  type Mundo,
  reunirEstorbos,
  triangulosPorNivel,
} from '@popatown/core';
import { expect, test } from 'vitest';
import { enElHotel, PATIO, PISO } from './fachadas/convento-planta.ts';
import { popayan } from './index.ts';
import { modelosDelHotel } from './objetos/hotel-dann.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);

test('el piso del claustro queda a la altura del edificio', () => {
  const { base } = apoyarCasas(popayan, proyeccion, relieve.terrenoEn)('conjunto-9900484');
  expect(Math.abs(base - PISO)).toBeLessThan(0.05);
});

test('se entra por la reja, se cruza el zaguán y se le da la vuelta al claustro', () => {
  const entorno = {
    choques: crearChoques(reunirEstorbos(popayan, relieve, proyeccion)),
    arriba: crearArriba(relieve),
  };
  const { sur, norte, occidente, oriente } = PATIO;
  const [salida, ...paradas] = (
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
  if (!salida) throw new Error('Falta la salida');
  let mundo: Mundo = { ...crearMundo(popayan), jugador: { ...salida, rumbo: 0 } };
  for (const [i, parada] of paradas.entries()) {
    const falta = () => Math.hypot(parada.x - mundo.jugador.x, parada.z - mundo.jugador.z);
    for (let paso = 0; paso < 1500 && falta() > 0.4; paso++) {
      const { x, z } = mundo.jugador;
      const rumbo = Math.atan2(parada.x - x, z - parada.z);
      mundo = avanzar(mundo, { adelante: 1, lado: 0, rumbo, correr: true }, entorno);
    }
    expect(falta(), `parada ${i + 1}`).toBeLessThanOrEqual(0.4);
  }
});

test('el arco del claustro es liviano: se repite 42 veces', () => {
  const [cerca = 0, medio = 0, lejos = 0] = triangulosPorNivel(
    modelosDelHotel['arco-del-claustro'] ?? { piezas: [] },
  );
  expect(cerca).toBeLessThanOrEqual(500);
  expect(medio).toBeLessThanOrEqual(225);
  expect(lejos).toBeLessThanOrEqual(145);
});
