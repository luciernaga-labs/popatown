import { expect, test } from 'vitest';
import type { Cupula } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { ponerCupula } from './cupula.ts';

const RADIO = 6;
const COLOR = 0x0000ff;
const proyeccion = crearProyeccion([0, 0]);

/** Rumbos en grados de las costillas, donde nacen. */
function rumbos(costillas: Cupula['costillas']): number[] {
  const malla = new Malla();
  const colores = { muro: 0, techo: 0, carpinteria: 0, hierro: 0, piedra: 0 };
  const cupula: Cupula = {
    centro: [0, 0],
    radio: RADIO,
    arranque: 10,
    ...(costillas && { costillas }),
  };
  ponerCupula(malla, cupula, 8, { cielo: 0, suelo: 0, via: 0, ...colores }, proyeccion);
  const pies = Array.from({ length: malla.posiciones.length / 3 }, (_, i) => i)
    .filter((i) => (malla.colores[i * 3 + 2] ?? 0) > 0.5)
    .filter((i) => (malla.posiciones[i * 3 + 1] ?? 0) < 10.1)
    .map((i) => Math.atan2(malla.posiciones[i * 3 + 2] ?? 0, malla.posiciones[i * 3] ?? 0));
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
