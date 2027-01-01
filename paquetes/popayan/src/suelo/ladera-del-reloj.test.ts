import {
  avanzar,
  crearArriba,
  crearChoques,
  crearMundo,
  crearProyeccion,
  crearRelieve,
  type Mundo,
  type Punto,
  reunirEstorbos,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from '../index.ts';
import { bajadas } from '../terreno.ts';
import { SITIO_DEL_RELOJ } from './ladera-del-reloj.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const entorno = {
  choques: crearChoques(reunirEstorbos(popayan, relieve, proyeccion)),
  arriba: crearArriba(relieve),
};
const inicio = crearMundo(popayan);
const p = (x: number, z: number): Punto => ({ x, z });

/** Corre derecho de punto en punto. Devuelve la altura de los pies en cada paso. */
function caminar([salida = p(0, 0), ...paradas]: readonly Punto[]) {
  let mundo: Mundo = { ...inicio, jugador: { ...salida, rumbo: 0 } };
  const alturas = [relieve.alturaEn(salida)];
  for (const parada of paradas) {
    const falta = () => Math.hypot(parada.x - mundo.jugador.x, parada.z - mundo.jugador.z);
    const tope = (falta() / 5.25) * 60 * 1.6 + 120;
    for (let i = 0; i < tope && falta() > 0.4; i++) {
      const { x, z } = mundo.jugador;
      const rumbo = Math.atan2(parada.x - x, z - parada.z);
      mundo = avanzar(mundo, { adelante: 1, lado: 0, rumbo, correr: true }, entorno);
      alturas.push(relieve.alturaEn(mundo.jugador, mundo.jugador.arriba));
    }
    if (falta() > 0.4) return { llega: false, alturas, donde: mundo.jugador };
  }
  return { llega: true, alturas, donde: mundo.jugador };
}

const CARRERA_8 = [p(-127, -101), p(-92.6, -194.3), p(-49.5, -317.1), p(-41.6, -339.6)];
const CARRERA_7 = [p(57.8, -331.2), p(54.6, -320.2), p(42.6, -282.2), p(5, -164)];

describe('las bajadas al río', () => {
  test.each(['carrera8', 'carrera7', 'carrera9'])('%s no se empina más de lo que es', (cual) => {
    const esquinas = bajadas[cual] ?? [];
    expect(esquinas.length).toBeGreaterThan(2);
    for (const [i, [x, z, altura]] of esquinas.slice(1).entries()) {
      const [x0, z0, antes] = esquinas[i] ?? [x, z, altura];
      const pendiente = Math.abs(altura - antes) / Math.hypot(x - x0, z - z0);
      // El zócalo del edificio de los arcos da entre 5 y 6 % en la cuadra más inclinada.
      expect(pendiente).toBeLessThan(0.08);
    }
  });

  test.each(['carrera8', 'carrera9', 'carrera10', 'carrera11', 'carrera12'])(
    '%s no sube de la calle 4 a la 2',
    (cual) => {
      const esquinas = (bajadas[cual] ?? []).filter(([, z]) => z > -403);
      expect(esquinas.length).toBeGreaterThan(2);
      for (const [i, [, , altura]] of esquinas.slice(1).entries()) {
        expect(altura).toBeLessThanOrEqual(esquinas[i]?.[2] ?? 0);
      }
    },
  );

  test('se baja por la carrera 8, se cruza el puente y se sube por la 7 sin escalones', () => {
    const { llega, alturas, donde } = caminar([...CARRERA_8, ...CARRERA_7]);
    expect({ llega, donde }).toMatchObject({ llega: true });
    expect(Math.min(...alturas)).toBeLessThan(-9);
    // Lo que más sube o baja de un paso a otro: un bordillo.
    const salto = Math.max(...alturas.slice(1).map((y, i) => Math.abs(y - (alturas[i] ?? y))));
    expect(salto).toBeLessThan(0.2);
  });
});

test.each([
  ['carrera 8, al oriente', p(-45.7, -328), p(-34, -324)],
  ['carrera 8, al occidente', p(-45.7, -328), p(-57, -332)],
  ['carrera 7, al oriente', p(50, -305.7), p(61, -302.5)],
  ['carrera 7, al occidente', p(50, -305.7), p(39, -309)],
])('la baranda de la %s no deja caer al río', (_, desde, hacia) => {
  const { llega, alturas } = caminar([desde, hacia]);
  expect(llega).toBe(false);
  expect(Math.max(...alturas) - Math.min(...alturas)).toBeLessThan(0.3);
});

test('al Reloj de Sol se llega a pie y no se atraviesa', () => {
  const [x, z] = SITIO_DEL_RELOJ;
  expect(caminar([p(38.5, -254), p(x - 2, z)]).llega).toBe(true);
  expect(caminar([p(x - 2, z), p(x + 2, z)]).llega).toBe(false);
});

test('las gradas de la calle 2 se suben y se bajan', () => {
  const ruta = [p(-72, -260.5), p(-84.5, -265.5)];
  expect(caminar(ruta).llega).toBe(true);
  expect(caminar(ruta.toReversed()).llega).toBe(true);
});
