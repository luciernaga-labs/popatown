import { expect, test } from 'vitest';
import type { Ciudad, Revestimiento } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { ponerRevestimientos } from './revestimientos.ts';

const proyeccion = crearProyeccion([0, 0]);
const punta = (x: number, altura: number, z: number) => ({
  en: proyeccion.aCoordenada({ x, z }),
  altura,
  enDibujo: [x, altura] as const,
});
const dibujos: Ciudad['dibujos'] = {
  losa: { tipo: 'losas', hiladas: [0.4], largo: 0.6, junta: 0.02, variacion: 0.1 },
  ladrillo: { tipo: 'ladrillos', ancho: 0.1, largo: 0.2, junta: 0.01 },
};
const poner = (filas: Revestimiento['filas']) => {
  const malla = new Malla();
  const muro = { id: 'muro', filas, color: 0xff0000, dibujo: 'ladrillo' };
  return {
    malla,
    tendido: ponerRevestimientos(malla, { revestimientos: [muro], dibujos }, proyeccion),
  };
};
const [abajo, arriba] = [
  [punta(0, -1, 5), punta(4, -1, 5)],
  [punta(0, 2, 5), punta(4, 2, 5)],
];

test('un muro queda a la altura que dice, mirando a quien lo ve de izquierda a derecha', () => {
  const { malla, tendido } = poner([abajo, arriba]);
  expect(malla.posiciones).toHaveLength(2 * 9);
  expect(tendido).toHaveLength(2 * 9);
  const alturas = malla.posiciones.filter((_, i) => i % 3 === 1);
  expect([Math.min(...alturas), Math.max(...alturas)]).toEqual([-1, 2]);
  // De occidente a oriente lo ve quien está al sur.
  expect(malla.normales.filter((_, i) => i % 3 === 2).every((z) => z > 0.99)).toBe(true);
  for (let i = 0; i < tendido.length; i += 3) {
    expect(tendido[i]).toBeCloseTo(malla.posiciones[i] ?? 0);
    expect(tendido[i + 1]).toBeCloseTo(malla.posiciones[i + 1] ?? 0);
    expect(tendido[i + 2]).toBe(1);
  }
});

test('al revés se ve desde el otro lado', () => {
  const { malla } = poner([abajo.toReversed(), arriba.toReversed()]);
  expect(malla.normales.filter((_, i) => i % 3 === 2).every((z) => z < -0.99)).toBe(true);
});

test('donde dos puntas se juntan sale un solo triángulo', () => {
  const { malla, tendido } = poner([abajo, [punta(2, 2, 5), punta(2, 2, 5)]]);
  expect(malla.posiciones).toHaveLength(9);
  expect(tendido).toHaveLength(9);
});
