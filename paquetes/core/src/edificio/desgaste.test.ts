import { expect, test } from 'vitest';
import { Malla } from '../malla/malla.ts';
import { type Gasto, medirGasto } from './desgaste.ts';

const CAL = 0xf8f6f1;
const MADERA = 0x5a4034;

/** Un muro de 4 m que mira al norte, lejos del origen. */
function ponerMuro(malla: Malla, color: number): void {
  malla.cuadro([500, 0, 300], [504, 0, 300], [504, 3, 300], [500, 3, 300], [0, 0, -1], color);
}

function medir(poner: (malla: Malla) => void, propio = 1): Gasto {
  const malla = new Malla();
  const gasto: Gasto = { largo: [], alto: [], parte: [] };
  poner(malla);
  medirGasto(gasto, malla, propio);
  return gasto;
}

test('el largo sigue el muro sin estirarse, aunque quede lejos del origen', () => {
  const { largo } = medir((malla) => ponerMuro(malla, CAL));
  expect(Math.max(...largo) - Math.min(...largo)).toBeCloseTo(4);
});

test('se gasta la cal, pero no la madera ni el techo', () => {
  expect(medir((malla) => ponerMuro(malla, CAL), 1.3).parte[0]).toBeCloseTo(1.3);
  expect(Math.max(...medir((malla) => ponerMuro(malla, MADERA)).parte)).toBe(0);
  const techo = medir((malla) =>
    malla.cuadro([0, 5, 0], [4, 5, 0], [4, 5, 4], [0, 5, 4], [0, 1, 0], CAL),
  );
  expect(Math.max(...techo.parte)).toBeCloseTo(0);
});

test('cada edificio lleva su propio desgaste', () => {
  const malla = new Malla();
  const gasto: Gasto = { largo: [], alto: [], parte: [] };
  for (const propio of [0.5, 1.5]) {
    ponerMuro(malla, CAL);
    medirGasto(gasto, malla, propio);
  }
  expect(gasto.parte).toHaveLength(malla.posiciones.length / 3);
  expect(gasto.parte[0]).toBeCloseTo(0.5);
  expect(gasto.parte.at(-1)).toBeCloseTo(1.5);
});
