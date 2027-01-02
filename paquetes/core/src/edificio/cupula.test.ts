import { expect, test } from 'vitest';
import type { Cupula } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import { proyeccion, SIN_COLOR } from '../pruebas/ciudad.ts';
import { verticesDe } from '../pruebas/medir.ts';
import { ponerCupula } from './cupula.ts';

const RADIO = 6;
const COLOR = 0x0000ff;

/** Rumbos en grados de las costillas, donde nacen. */
function rumbos(costillas: Cupula['costillas']): number[] {
  const malla = new Malla();
  const cupula: Cupula = {
    centro: [0, 0],
    radio: RADIO,
    arranque: 10,
    ...(costillas && { costillas }),
  };
  ponerCupula(malla, cupula, 8, SIN_COLOR, proyeccion);
  const pies = verticesDe(malla)
    .filter(({ y, color }) => color > 127 && y < 10.1)
    .map(({ x, z }) => Math.atan2(z, x));
  const grados = pies.map((angulo) => Math.round((angulo * 1800) / Math.PI) / 10);
  return [...new Set(grados)].sort((a, b) => a - b);
}

test('las costillas en par van a los lados del puesto de la suelta', () => {
  const suelta = rumbos({ cantidad: 1, color: COLOR });
  const par = rumbos({ cantidad: 1, par: 1, color: COLOR });
  expect(suelta).toHaveLength(2);
  expect(par).toHaveLength(4);
  const medio = (grados: readonly number[]) => grados.reduce((a, b) => a + b, 0) / grados.length;
  expect(medio(par)).toBeCloseTo(medio(suelta), 0);
  const [primera = 0, segunda = 0] = [medio(par.slice(0, 2)), medio(par.slice(2))];
  expect((segunda - primera) * (Math.PI / 180) * RADIO).toBeCloseTo(1, 1);
});
