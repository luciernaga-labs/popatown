import { describe, expect, test } from 'vitest';
import type { Coordenada, Terreno } from '../ciudad/contrato.ts';
import { type Anillo, giro, triangular } from '../malla/poligonos.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { crearTerreno } from './terreno.ts';

const ORIGEN: Coordenada = [10, 45];
const proyeccion = crearProyeccion(ORIGEN);
/** Dos celdas de occidente a oriente y dos de norte a sur, con la esquina a 20 m del origen. */
const terreno: Terreno = {
  esquina: proyeccion.aCoordenada({ x: -20, z: -20 }),
  paso: 20,
  alturas: [
    [0, 1, 0],
    [2, 5, -1],
    [0, 3, 4],
  ],
};
const { terrenoEn: alturaEn, cortar, cortarLado } = crearTerreno(terreno, proyeccion);

test('sin terreno todo es plano', () => {
  expect(crearTerreno().terrenoEn({ x: 7, z: -3 })).toBe(0);
});

test('en cada punto de la cuadrícula da su altura', () => {
  for (const [j, fila] of terreno.alturas.entries())
    for (const [i, altura] of fila.entries()) {
      // Un pelo hacia adentro: en el borde, el redondeo de la proyección puede dejarlo afuera.
      const x = -20 + i * 20 + (1 - i) * 1e-6;
      const z = -20 + j * 20 + (1 - j) * 1e-6;
      expect(alturaEn({ x, z })).toBeCloseTo(altura, 4);
    }
});

describe('entre los puntos', () => {
  test('sube derecho por los lados y por la diagonal de noroccidente a suroriente', () => {
    expect(alturaEn({ x: -10, z: 0 })).toBeCloseTo(3.5);
    expect(alturaEn({ x: 0, z: -10 })).toBeCloseTo(3);
    expect(alturaEn({ x: -10, z: -10 })).toBeCloseTo(2.5);
    expect(alturaEn({ x: 10, z: 10 })).toBeCloseTo(4.5);
  });

  test('cada mitad de la celda es un plano', () => {
    // En un plano, el centro del triángulo es el promedio de sus tres puntas.
    expect(alturaEn({ x: -20 / 3, z: -40 / 3 })).toBeCloseTo((0 + 1 + 5) / 3);
    expect(alturaEn({ x: -40 / 3, z: -20 / 3 })).toBeCloseTo((0 + 2 + 5) / 3);
  });

  test('no hay saltos al pasar de una celda a otra', () => {
    for (let metros = -19; metros < 20; metros += 1.5)
      for (const [a, b] of [
        [
          { x: -1e-6, z: metros },
          { x: 1e-6, z: metros },
        ],
        [
          { x: metros, z: -1e-6 },
          { x: metros, z: 1e-6 },
        ],
      ] as const)
        expect(alturaEn(a)).toBeCloseTo(alturaEn(b), 4);
  });
});

test('por fuera de la cuadrícula es cero', () => {
  for (const punto of [
    { x: -21, z: 0 },
    { x: 21, z: 0 },
    { x: 0, z: -21 },
    { x: 0, z: 21 },
  ])
    expect(alturaEn(punto)).toBe(0);
});

describe('el corte del piso', () => {
  const cuadro = [
    { x: -50, z: -13 },
    { x: 33, z: -13 },
    { x: 33, z: 11 },
    { x: -50, z: 11 },
  ];
  const areaDe = (zona: readonly Anillo[]) =>
    zona.reduce((suma, anillo) => suma + giro(anillo) / 2, 0);

  test('los pedazos cubren lo mismo y cada uno cae en un plano', () => {
    const pedazos = cortar([cuadro]);
    const cubierta = pedazos.reduce((suma, pedazo) => suma + areaDe(pedazo), 0);
    expect(cubierta).toBeCloseTo(areaDe([cuadro]), 0);
    for (const [a, b, c] of pedazos.flatMap((pedazo) => triangular(pedazo, []))) {
      if (!a || !b || !c) throw new Error('Un triángulo sin tres puntas');
      const centro = { x: (a.x + b.x + c.x) / 3, z: (a.z + b.z + c.z) / 3 };
      const promedio = (alturaEn(a) + alturaEn(b) + alturaEn(c)) / 3;
      // Por el milímetro de redondeo, una punta puede caer al otro lado del borde de la cuadrícula.
      if ([a, b, c].some(({ x, z }) => Math.max(Math.abs(x), Math.abs(z)) > 19.99)) continue;
      expect(Math.abs(alturaEn(centro) - promedio)).toBeLessThan(0.01);
    }
  });

  test('un lado se parte solo donde el terreno se dobla', () => {
    const lados = cortarLado([
      { x: -40, z: -10 },
      { x: 40, z: -10 },
    ]);
    for (const [a, b] of lados) {
      const medio = { x: (a.x + b.x) / 2, z: -10 };
      if (Math.abs(medio.x) > 19) continue;
      expect(alturaEn(medio)).toBeCloseTo((alturaEn(a) + alturaEn(b)) / 2, 2);
    }
    expect(lados.length).toBeGreaterThan(3);
    expect(lados[0]?.[0].x).toBe(-40);
    expect(lados.at(-1)?.[1].x).toBe(40);
    const lejos = [
      { x: 30, z: 0 },
      { x: 300, z: 0 },
    ] as const;
    expect(cortarLado(lejos)).toEqual([lejos]);
  });
});
