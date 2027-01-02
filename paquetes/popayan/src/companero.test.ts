import {
  acompanar,
  avanzar,
  crearAzar,
  crearCalles,
  crearMundo,
  metrosEntre as lejos,
  PASO,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';
import { caminar } from './pruebas/calle.ts';
import { p, proyeccion, relieve } from './pruebas/ciudad.ts';
import { atraviesa, conSirio, esperar, lejosDeSirio, salir, sirioDe } from './pruebas/sirio.ts';
import { HUMILLADERO } from './suelo/humilladero.ts';

describe.each([
  ['a pie', false],
  ['en monopatín', true],
])('Sirio, %s', (_, monopatin) => {
  test('cinco minutos sin rumbo: no atraviesa muros, no estorba y no se pierde', () => {
    const azar = crearAzar(5, 'paseo', 'con Sirio');
    let mundo = salir(monopatin);
    let rumbo = 0;
    let metido = 0;
    let encima = 0;
    let perdido = 0;
    let saltos = 0;
    const PASOS = 60 * 300;
    for (let i = 1; i <= PASOS; i++) {
      if (i % 90 === 0) rumbo = azar() * Math.PI * 2;
      const antes = sirioDe(mundo);
      const correr = !monopatin && i % 1200 < 600;
      mundo = avanzar(mundo, { adelante: 1, lado: 0, rumbo, correr }, conSirio);
      const sirio = sirioDe(mundo);
      if (lejos(antes, sirio) > 0.3) saltos++;
      if (lejos(sirio, mundo.jugador) < 0.6) encima++;
      if (lejos(sirio, mundo.jugador) > 12) perdido++;
      if (i % 20 === 0 && !sirio.arriba && atraviesa(sirio)) metido++;
    }
    expect({ metido, saltos }).toEqual({ metido: 0, saltos: 0 });
    expect(encima / PASOS).toBeLessThan(0.02);
    expect(perdido / PASOS).toBeLessThan(0.01);
    // Al parar llega y se sienta.
    mundo = esperar(mundo, 6);
    expect(sirioDe(mundo).sentado).toBe(1);
    expect(lejosDeSirio(mundo)).toBeLessThan(4.5);
  });

  test('cruza el Puente del Humilladero por encima, detrás del jugador', () => {
    const { llega, pasos } = caminar(
      HUMILLADERO.map(([x, z]) => p(x, z)),
      { desde: salir(monopatin), con: conSirio, margen: 1.2 },
    );
    expect(llega).toBe(true);
    const sirios = pasos.map(sirioDe);
    expect(sirios.filter(({ arriba }) => arriba).length).toBeGreaterThan(600);
    const flota = pasos.filter((paso) => {
      const sirio = sirioDe(paso);
      const losDos = paso.jugador.arriba && sirio.arriba;
      return losDos && Math.abs(sirio.altura - relieve.alturaEn(sirio, true)) >= 0.3;
    });
    expect(flota).toHaveLength(0);
    // Con toda en monopatín se queda atrás: hay que darle un momento.
    const [ultimo = salir(monopatin)] = pasos.slice(-1);
    expect(lejosDeSirio(esperar(ultimo, 6))).toBeLessThan(4.5);
  });

  test('baja y sube las gradas de la plaza de la biblioteca, sin flotar ni hundirse', () => {
    const bajada = [p(118.5, -183), p(121.5, -192), p(111, -199), p(101, -203)];
    const { llega, pasos } = caminar([p(118.5, -181), ...bajada, ...bajada.toReversed()], {
      correr: false,
      desde: salir(monopatin),
      con: conSirio,
      margen: 1.2,
    });
    expect(llega).toBe(true);
    const sirios = pasos.slice(1).map(sirioDe);
    // Mientras sube un escalón le falta un pedazo, pero nunca más que el escalón.
    const falta = sirios.map((sirio) => Math.abs(sirio.altura - relieve.alturaEn(sirio)));
    expect(Math.max(...falta)).toBeLessThan(0.27);
    const alturas = sirios.map(({ altura }) => altura);
    expect(Math.min(...alturas)).toBeLessThan(-0.6);
    expect(alturas.at(-1)).toBeCloseTo(0, 1);
  });
});

test('se puede ir sin Sirio y volver a traerlo donde uno esté', () => {
  const orden = { adelante: 1, lado: 0, rumbo: 1, correr: true };
  let mundo = acompanar(crearMundo(popayan, conSirio), conSirio, false);
  for (let i = 0; i < 5 / PASO; i++) mundo = avanzar(mundo, orden, conSirio);
  expect(mundo.companero).toBeUndefined();
  mundo = acompanar(mundo, conSirio, true);
  expect(lejosDeSirio(mundo)).toBeLessThan(4.5);
  expect(acompanar(mundo, conSirio, true)).toBe(mundo);
});

test('con Sirio al lado los carros siguen andando', () => {
  const conCarros = { ...conSirio, calles: crearCalles(popayan, proyeccion) };
  let mundo = crearMundo(popayan, conCarros);
  for (let i = 0; i < 60 * 60; i++) {
    mundo = avanzar(mundo, { adelante: 1, lado: 0, rumbo: Math.PI, correr: false }, conCarros);
  }
  for (let i = 0; i < 60 * 60; i++) {
    mundo = avanzar(mundo, { adelante: 0, lado: 0, rumbo: Math.PI, correr: false }, conCarros);
  }
  const quietos = mundo.circulacion?.carros.map((carro) => carro.quieto) ?? [];
  expect(Math.max(...quietos)).toBeLessThan(60);
});
