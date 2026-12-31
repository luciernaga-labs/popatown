import { describe, expect, test } from 'vitest';
import { esquivar } from './esquivar.ts';
import type { Ruta } from './rutas.ts';

const ruta: Ruta = {
  ...({} as Omit<Ruta, 'desde' | 'hasta' | 'largo'>),
  desde: { x: 0, z: 0 },
  hasta: { x: 40, z: 0 },
  largo: 40,
};

/** Alguien recorre la ruta hacia el oriente, que tiene la derecha en +z. */
const pasar = (jugadorEn: (t: number) => { x: number; z: number }, rapidez = 0) => {
  let apartado = 0;
  let minima = Number.POSITIVE_INFINITY;
  let salto = 0;
  for (let t = 0; t < 25; t += 1 / 60) {
    const persona = { x: t * 1.3, z: 0 };
    const jugador = jugadorEn(t);
    const nuevo = esquivar(ruta, persona, jugador, apartado, 1 / 60, rapidez);
    salto = Math.max(salto, Math.abs(nuevo - apartado));
    apartado = nuevo;
    minima = Math.min(minima, Math.hypot(persona.x - jugador.x, apartado - jugador.z));
  }
  return { minima, salto, apartado };
};

describe('esquivar', () => {
  test('rodea a un jugador quieto en la mitad de su camino y vuelve a su ruta', () => {
    const { minima, salto, apartado } = pasar(() => ({ x: 15, z: 0.1 }));
    expect(minima).toBeGreaterThan(0.8);
    expect(salto).toBeLessThan(0.03);
    expect(apartado).toBeCloseTo(0);
  });

  test('también si caminan de frente', () => {
    expect(pasar((t) => ({ x: 30 - t * 1.7, z: 0 })).minima).toBeGreaterThan(0.7);
  });

  test('a un monopatín lo ve venir y se quita a tiempo', () => {
    const deFrente = (t: number) => ({ x: 39 - t * 9, z: 0 });
    expect(pasar(deFrente, 9).minima).toBeGreaterThan(0.7);
    expect(pasar(deFrente).minima).toBeLessThan(0.7);
  });

  test('no se aparta si hay espacio de sobra', () => {
    expect(pasar(() => ({ x: 15, z: 1.5 })).salto).toBe(0);
  });
});

test('en un andén angosto se aparta hasta donde cabe, por el lado con más campo', () => {
  const angosta = { ...ruta, margen: { izquierda: 0.4, derecha: 0.5 } };
  const apartarse = (z: number) => esquivar(angosta, { x: 0, z: 0 }, { x: 0.5, z }, 0, 10);
  for (const z of [-0.8, -0.3, 0, 0.3, 0.8]) {
    const metros = apartarse(z);
    expect(metros).toBeGreaterThanOrEqual(-0.4);
    expect(metros).toBeLessThanOrEqual(0.5);
  }
  expect(apartarse(0.3)).toBe(-0.4);
  expect(apartarse(-0.3)).toBe(0.5);
});

test('le da la vuelta a un carro atravesado en su camino', () => {
  // Atravesado de lado a lado y un poco corrido, con la trompa al norte.
  const carro = { x: 15, z: -1, otraPunta: { x: 15, z: 1.6 }, radio: 0.85 };
  let apartado = 0;
  for (let t = 0; t < 25; t += 1 / 60) {
    const persona = { x: t * 1.3, z: 0 };
    apartado = esquivar(ruta, persona, carro, apartado, 1 / 60);
    const alEje = Math.hypot(persona.x - 15, Math.max(-1 - apartado, apartado - 1.6, 0));
    expect(alEje).toBeGreaterThan(carro.radio);
  }
  expect(apartado).toBeCloseTo(0);
});
