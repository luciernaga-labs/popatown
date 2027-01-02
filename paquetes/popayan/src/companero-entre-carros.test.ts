import { avanzar, crearMundo, metrosEntre as lejos, type Mundo, rumboA } from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from './index.ts';
import { choques } from './pruebas/calle.ts';
import { esperar, lejosDeSirio, sirioDe } from './pruebas/sirio.ts';
import { alCarro, conCarros, esMoto, montar, parqueados } from './pruebas/sirio-con-carros.ts';

test('en moto no se sube: corre detrás y al parar vuelve a estar al lado', () => {
  let paseos = 0;
  let andado = 0;
  for (const moto of parqueados.filter(esMoto).filter((_, i) => i % 6 === 0)) {
    let mundo = montar(moto, 1.1);
    if (!mundo) continue;
    paseos++;
    for (let i = 0; i < 60 * 25; i++) {
      const antes = mundo.jugador;
      const lado = Math.sin(i / 50) * 0.5;
      const { rumbo } = antes;
      const orden = { adelante: i % 400 > 330 ? -1 : 1, lado, rumbo, correr: i % 800 < 400 };
      mundo = avanzar(mundo, orden, conCarros);
      andado += lejos(antes, mundo.jugador);
      const sirio = sirioDe(mundo);
      expect(sirio.subido).toBeUndefined();
      if (i % 10 === 0) expect(choques.cabe(sirio, 0.3)).toBe(true);
    }
    mundo = esperar(mundo, 12, conCarros);
    expect(lejosDeSirio(mundo)).toBeLessThan(5);
  }
  expect(paseos).toBeGreaterThan(3);
  expect(andado / paseos).toBeGreaterThan(40);
});

test('a pie rodea los carros parqueados y no se queda atascado', () => {
  let metido = 0;
  let pasos = 0;
  let perdido = 0;
  for (const carro of parqueados.filter(({ id }) => id % 5 === 3)) {
    const { circulacion: _, ...sinTrafico } = crearMundo(popayan, conCarros);
    const cos = Math.cos(carro.rumbo);
    const sen = Math.sin(carro.rumbo);
    const en = (adelante: number, derecha: number) => ({
      x: carro.x + sen * adelante + cos * derecha,
      z: carro.z - cos * adelante + sen * derecha,
    });
    const lado = [1, -1].find((l) => choques.cabe(en(-9, 1.7 * l), 0.35));
    if (lado === undefined) continue;
    let mundo: Mundo = { ...sinTrafico, jugador: { ...en(-9, 1.7 * lado), rumbo: 0 } };
    const { jugador } = mundo;
    mundo = {
      ...mundo,
      companero: { ...sirioDe(mundo), ...en(-11, 1.7 * lado), dueno: jugador, sentado: 0 },
    };
    // De largo, le da la vuelta al carro y se devuelve.
    for (const parada of [
      en(5, 1.7 * lado),
      en(5, -1.9 * lado),
      en(-5, -1.9 * lado),
      en(-5, 2 * lado),
    ]) {
      for (let i = 0; i < 60 * 9 && lejos(parada, mundo.jugador) > 0.5; i++) {
        const rumbo = rumboA(mundo.jugador, parada);
        mundo = avanzar(mundo, { adelante: 1, lado: 0, rumbo, correr: false }, conCarros);
        const sirio = sirioDe(mundo);
        pasos++;
        if (lejosDeSirio(mundo) > 8) perdido++;
        if (mundo.parqueados.some((uno) => lejos(uno, sirio) < 6 && alCarro(sirio, uno) < 0.2)) {
          metido++;
        }
      }
    }
  }
  expect(pasos).toBeGreaterThan(10_000);
  expect(metido).toBe(0);
  // En toda la ciudad es el 0,2 %, y casi todo junto a dos carros: los dos caen en esta muestra.
  expect(perdido / pasos).toBeLessThan(0.012);
});
