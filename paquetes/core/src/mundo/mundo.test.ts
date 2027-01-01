import { describe, expect, test } from 'vitest';
import { crearOjos } from '../camara/ojos.ts';
import { crearChoques } from '../choques/choques.ts';
import { asentar } from '../tiempo/tiempo.ts';
import {
  avanzar,
  crearMundo,
  type Mundo,
  type Orden,
  PASO,
  partesDe,
  repartirTiempo,
} from './mundo.ts';

const ciudad = { origen: [10, 45] as const };
const libres = crearChoques({ muros: [], postes: [] });
const quieto: Orden = { adelante: 0, lado: 0, rumbo: 0, correr: false };
const seguir = (mundo: Mundo, orden: Orden, pasos: number, choques = libres) => {
  let actual = mundo;
  for (let i = 0; i < pasos; i++) actual = avanzar(actual, orden, { choques });
  return actual;
};

describe('mundo', () => {
  test('empieza donde dice la ciudad, o en el origen', () => {
    expect(crearMundo(ciudad).jugador).toEqual({ x: 0, z: 0, rumbo: 0 });
    const { jugador } = crearMundo({ ...ciudad, paseo: { desde: [10.001, 45], giro: 90 } });
    expect(jugador.x).toBeCloseTo(78.71, 1);
    expect(jugador.rumbo).toBeCloseTo(Math.PI / 2);
  });

  test('camina a 1,7 m por segundo hacia donde mira y corre a 5,25', () => {
    const norte = seguir(crearMundo(ciudad), { ...quieto, adelante: 1 }, 60);
    expect(norte.jugador.z).toBeCloseTo(-1.7);
    const oriente = { ...quieto, adelante: 1, rumbo: Math.PI / 2, correr: true };
    expect(seguir(crearMundo(ciudad), oriente, 60).jugador.x).toBeCloseTo(5.25);
  });

  test('de lado va a la derecha, y en diagonal no va más rápido', () => {
    const { jugador } = seguir(crearMundo(ciudad), { ...quieto, lado: 1 }, 60);
    expect(jugador.x).toBeCloseTo(1.7);
    const diagonal = seguir(crearMundo(ciudad), { ...quieto, adelante: 1, lado: 1 }, 60).jugador;
    expect(Math.hypot(diagonal.x, diagonal.z)).toBeCloseTo(1.7);
  });

  test('el cuerpo gira hacia donde va, no hacia donde mira', () => {
    const { jugador } = seguir(crearMundo(ciudad), { ...quieto, lado: 1, rumbo: 0 }, 1);
    expect(jugador.rumbo).toBeCloseTo(Math.PI / 2);
  });

  test('al soltar las teclas se detiene de una', () => {
    const andando = seguir(crearMundo(ciudad), { ...quieto, adelante: 1, correr: true }, 30);
    expect(seguir(andando, quieto, 30).jugador).toEqual(andando.jugador);
  });

  test('corriendo no atraviesa un muro', () => {
    const muros = [
      [
        { x: -9, z: -2 },
        { x: 9, z: -2 },
      ],
    ] as const;
    const orden = { ...quieto, adelante: 1, correr: true };
    const { jugador } = seguir(crearMundo(ciudad), orden, 120, crearChoques({ muros, postes: [] }));
    expect(jugador.z).toBeCloseTo(-1.65, 2);
  });

  test('guardar a mitad de camino y seguir da lo mismo', () => {
    const orden = { ...quieto, adelante: 1, lado: 0.4, rumbo: 0.7 };
    const mitad = seguir(crearMundo(ciudad), orden, 50);
    const guardado: Mundo = JSON.parse(JSON.stringify(mitad));
    expect(seguir(guardado, orden, 50)).toEqual(seguir(mitad, orden, 50));
  });

  test.each([30, 60, 120, 144])('a %i cuadros por segundo llega al mismo sitio', (cuadros) => {
    let guardado = 0;
    let mundo = crearMundo(ciudad);
    for (let i = 0; i < cuadros * 4; i++) {
      const reparto = repartirTiempo(guardado, 1 / cuadros);
      guardado = reparto.guardado;
      mundo = seguir(mundo, { ...quieto, adelante: 1 }, reparto.pasos);
    }
    expect(mundo.paso).toBeGreaterThanOrEqual(239);
    expect(mundo.paso).toBeLessThanOrEqual(240);
  });

  test('tras una pausa larga no da un salto', () => {
    expect(repartirTiempo(0, 30)).toEqual({ pasos: 5, guardado: 0 });
  });
});

describe('ojos', () => {
  const subir = (cuadros: number, conVaiven = false) => {
    const ojos = crearOjos(0, conVaiven);
    const alturas = Array.from({ length: cuadros }, () => ojos.mover(0.35, 0.028, 1 / cuadros));
    return { ojos, alturas };
  };

  test('van a 1,65 m del piso', () => {
    expect(crearOjos(0.3, true).mover(0.3, 0, PASO)).toBeCloseTo(1.95);
  });

  test('suben un bordillo sin saltar ni pasarse', () => {
    const { ojos, alturas } = subir(60);
    const saltos = alturas.map((altura, i) => altura - (alturas[i - 1] ?? 1.65));
    expect(Math.min(...saltos)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...saltos)).toBeLessThan(0.035);
    expect(alturas[24]).toBeGreaterThan(1.95);
    expect(alturas.at(-1)).toBeCloseTo(2, 3);
    expect(ojos.quietos()).toBe(true);
  });

  test('el vaivén es pequeño y se apaga al parar', () => {
    const { ojos, alturas } = subir(60, true);
    expect(Math.max(...alturas)).toBeLessThan(2.03);
    for (let i = 0; i < 60; i++) ojos.mover(0.35, 0, PASO);
    expect(ojos.quietos()).toBe(true);
  });

  test('la hora pasa mientras se camina o se está quieto, y sin ritmo se detiene', () => {
    const inicio = crearMundo(ciudad);
    expect(inicio.hora).toBe(12);
    const ritmo = [{ desde: 0, segundosPorHora: 60 }];
    let mundo = inicio;
    for (let i = 0; i < 60 / PASO; i++)
      mundo = avanzar(mundo, quieto, { choques: libres }, { ritmo });
    expect(mundo.hora).toBeCloseTo(13, 6);
    expect(seguir(mundo, { ...quieto, adelante: 1 }, 600).hora).toBe(mundo.hora);
  });
});

describe('el tiempo', () => {
  const lluvia = { nublado: 1, lluvia: 1, viento: 0.5 };
  const llover = (mundo: Mundo, segundos: number) => {
    let actual = mundo;
    for (let i = 0; i < segundos / PASO; i++) {
      actual = avanzar(actual, quieto, { choques: libres }, { tiempo: lluvia });
    }
    return actual;
  };

  test('llega poco a poco al que viene, y con la lluvia hay menos gente', () => {
    const inicio = crearMundo(ciudad, {}, asentar({ nublado: 0, lluvia: 0, viento: 0 }));
    expect(partesDe(inicio, {}).gente).toBe(1);
    expect(llover(inicio, 5).tiempo?.lluvia).toBe(0);
    const mojada = llover(inicio, 120);
    expect(mojada.tiempo).toEqual(asentar(lluvia));
    expect(partesDe(mojada, {}).gente).toBeLessThan(0.6);
  });

  test('una ciudad sin clima sigue seca aunque se le pida', () => {
    expect(llover(crearMundo(ciudad), 1).tiempo).toBeUndefined();
  });
});
