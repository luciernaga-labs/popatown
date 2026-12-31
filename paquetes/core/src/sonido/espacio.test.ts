import { describe, expect, test } from 'vitest';
import { atenuar, fuerzaA, llegar, masCercano, repartirVoces } from './espacio.ts';

const AL_NORTE = { en: { x: 0, z: 0 }, mira: 0 };

describe('Cómo llega un sonido', () => {
  test('De cerca suena completo, baja con la distancia y al final se pierde sin salto', () => {
    expect(atenuar(2, 4, 75)).toBe(1);
    const camino = Array.from({ length: 76 }, (_, metros) => atenuar(metros, 4, 75));
    for (const [i, fuerza] of camino.entries()) {
      if (i) expect(fuerza).toBeLessThanOrEqual(camino[i - 1] ?? 0);
    }
    expect(atenuar(74.9, 4, 75)).toBeLessThan(0.001);
    expect(atenuar(75, 4, 75)).toBe(0);
  });

  test('Lo que está al oriente se oye a la derecha de quien mira al norte, y a la izquierda si mira al sur', () => {
    const oriente = { x: 20, z: 0 };
    expect(llegar(oriente, AL_NORTE, 4, 75).lado).toBeGreaterThan(0.5);
    expect(llegar(oriente, { ...AL_NORTE, mira: Math.PI }, 4, 75).lado).toBeLessThan(-0.5);
  });

  test('Al pasarle por encima no salta de un oído al otro', () => {
    const lados = [0.2, -0.2].map((x) => llegar({ x, z: 0 }, AL_NORTE, 4, 75).lado);
    expect(Math.abs((lados[0] ?? 1) - (lados[1] ?? 0))).toBeLessThan(0.1);
  });

  test('Lo de atrás suena más opaco, y detrás de una casa, además más bajito', () => {
    const [adelante, atras] = [-20, 20].map((z) => llegar({ x: 0, z }, AL_NORTE, 4, 75));
    const tapado = llegar({ x: 0, z: -20 }, AL_NORTE, 4, 75, true);
    expect(atras?.brillo).toBeLessThan(adelante?.brillo ?? 0);
    expect(tapado.brillo).toBeLessThan(1000);
    expect(tapado.fuerza).toBeLessThan((adelante?.fuerza ?? 0) / 2);
  });

  test('Un río suena desde su punto más cercano', () => {
    const rio = [
      { x: -50, z: 10 },
      { x: 50, z: 10 },
    ];
    expect(masCercano(rio, { x: 7, z: 0 }).x).toBeCloseTo(7);
    expect(masCercano(rio, { x: 90, z: 0 })).toEqual({ x: 50, z: 10 });
    expect(masCercano([{ x: 3, z: 4 }], { x: 0, z: 0 })).toEqual({ x: 3, z: 4 });
  });

  test('La fuerza pasa de una hora a la otra, también a medianoche', () => {
    const noche = [
      { hora: 6, fuerza: 0 },
      { hora: 22, fuerza: 1 },
      { hora: 2, fuerza: 1 },
    ] as const;
    const enOrden = [noche[2], noche[0], noche[1]] as const;
    expect(fuerzaA(enOrden, 0)).toBe(1);
    expect(fuerzaA(enOrden, 4)).toBeCloseTo(0.5);
    expect(fuerzaA(undefined, 4)).toBe(1);
  });
});

describe('Las voces que caben', () => {
  const voces = (...fuerzas: number[]) =>
    fuerzas.map((fuerza, i) => ({ clave: String(i), fuerza }));
  const claves = (unas: readonly { clave: string }[]) => unas.map(({ clave }) => clave);

  test('Quedan las más fuertes', () => {
    expect(claves(repartirVoces(voces(0.1, 0.9, 0.5), new Set(), 2))).toEqual(['1', '2']);
  });

  test('Dos parejas no se quitan el puesto a cada rato', () => {
    expect(claves(repartirVoces(voces(0.5, 0.55), new Set(['0']), 1))).toEqual(['0']);
    expect(claves(repartirVoces(voces(0.5, 0.9), new Set(['0']), 1))).toEqual(['1']);
  });
});
