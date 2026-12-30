import { describe, expect, test } from 'vitest';
import { crearChoques } from '../choques/choques.ts';
import { doblarManubrio } from './monopatin.ts';
import { avanzar, crearMundo, frenar, type Mundo, type Orden, RADIO_JUGADOR } from './mundo.ts';

const ciudad = { origen: [10, 45] as const };
const libres = crearChoques({ muros: [], postes: [] });
const suelta: Orden = { adelante: 0, lado: 0, rumbo: 0, correr: false, monopatin: true };
const seguir = (mundo: Mundo, orden: Orden, pasos: number, choques = libres) => {
  let actual = mundo;
  for (let i = 0; i < pasos; i++) actual = avanzar(actual, orden, { choques });
  return actual;
};
const inicio = crearMundo(ciudad);
const rapidez = (mundo: Mundo) => mundo.jugador.monopatin?.velocidad;
const conToda = { ...suelta, adelante: 1, correr: true };

describe('monopatín', () => {
  test('arranca poco a poco: 6 metros por segundo, y 9 con toda', () => {
    const arrancando = seguir(inicio, { ...suelta, adelante: 1 }, 30);
    expect(rapidez(arrancando)).toBeCloseTo(2);
    expect(rapidez(seguir(arrancando, { ...suelta, adelante: 1 }, 120))).toBeCloseTo(6);
    expect(rapidez(seguir(inicio, conToda, 180))).toBeCloseTo(9);
  });

  test('al soltar rueda un poco y se detiene; frenando para antes', () => {
    const andando = seguir(inicio, conToda, 180);
    const metros = (orden: Orden) => {
      let mundo = andando;
      while ((rapidez(mundo) ?? 0) > 0) mundo = seguir(mundo, orden, 1);
      return andando.jugador.z - mundo.jugador.z;
    };
    expect(metros(suelta)).toBeGreaterThan(5);
    expect(metros(suelta)).toBeLessThan(8);
    expect(metros({ ...suelta, adelante: -1 })).toBeLessThan(4.5);
    const parado = seguir(andando, suelta, 120);
    expect(seguir(parado, suelta, 60).jugador).toEqual(parado.jugador);
  });

  test('para atrás va lento', () => {
    const atras = seguir(inicio, { ...suelta, adelante: -1, correr: true }, 120);
    expect(rapidez(atras)).toBeCloseTo(-1.2);
    expect(atras.jugador.z).toBeGreaterThan(1);
  });

  test('dobla una esquina en una calle angosta, y a toda baja la velocidad', () => {
    const recta = seguir(inicio, conToda, 180);
    let mundo = recta;
    let minima = 9;
    for (let i = 0; i < 90; i++) {
      mundo = seguir(mundo, { ...conToda, rumbo: Math.PI / 2 }, 1);
      minima = Math.min(minima, rapidez(mundo) ?? 0);
    }
    expect(mundo.jugador.rumbo).toBeCloseTo(Math.PI / 2, 3);
    expect(recta.jugador.z - mundo.jugador.z).toBeLessThan(6);
    expect(minima).toBeLessThan(7);
  });

  test('el manubrio dobla hacia donde se mira, por el lado corto y con tope', () => {
    expect(doblarManubrio(0, 0.1)).toBeCloseTo(0.2);
    expect(doblarManubrio(3.1, -3.1)).toBeGreaterThan(0);
    expect(doblarManubrio(0, -2)).toBe(-0.5);
  });

  test('de frente un muro lo detiene y de lado resbala, sin atravesarlo', () => {
    const muro = [
      { x: -99, z: -9 },
      { x: 99, z: -9 },
    ] as const;
    const choques = crearChoques({ muros: [muro], postes: [] });
    const deFrente = seguir(inicio, conToda, 240, choques);
    expect(deFrente.jugador.z).toBeCloseTo(-9 + RADIO_JUGADOR, 2);
    expect(rapidez(deFrente)).toBeLessThan(0.2);
    const deLado = seguir(inicio, { ...conToda, rumbo: 1.2 }, 300, choques);
    expect(deLado.jugador.z).toBeCloseTo(-9 + RADIO_JUGADOR, 2);
    expect(rapidez(deLado)).toBeCloseTo(9);
  });

  test('ni un poste delgado se atraviesa a toda', () => {
    const poste = { centro: { x: 0.05, z: -20 }, radio: 0.04 };
    const choques = crearChoques({ muros: [], postes: [poste] });
    let mundo = inicio;
    for (let i = 0; i < 300; i++) {
      mundo = seguir(mundo, conToda, 1, choques);
      const { x, z } = mundo.jugador;
      expect(Math.hypot(x - 0.05, z + 20)).toBeGreaterThan(RADIO_JUGADOR + 0.03);
    }
  });

  test('al bajarse queda donde estaba, y al salir de la página se detiene en seco', () => {
    const andando = seguir(inicio, conToda, 100);
    const { monopatin: _, ...aPie } = andando.jugador;
    expect(seguir(andando, { ...suelta, monopatin: false }, 30).jugador).toEqual(aPie);
    expect(seguir(frenar(andando), suelta, 30).jugador).toMatchObject({
      x: aPie.x,
      z: aPie.z,
      monopatin: { velocidad: 0 },
    });
  });
});
