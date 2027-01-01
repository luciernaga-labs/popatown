import { expect, test } from 'vitest';
import { crearSuspension, enElCentro } from './suspension.ts';

test('sube un andén sin brincos, primero la trompa, y queda quieta arriba', () => {
  const anden = ({ z }: { z: number }) => (z < -5 ? 0 : -0.15);
  const suspension = crearSuspension(anden, 1.3, 0.8);
  let antes = suspension.mover({ x: 0, z: 0, rumbo: 0 }, 0);
  expect(enElCentro(antes)).toBeCloseTo(-0.15);
  let ladeo = 0;
  for (let paso = 1; paso <= 120; paso++) {
    const ahora = suspension.mover({ x: 0, z: -paso * 0.1, rumbo: 0 }, 1 / 60);
    expect(Math.abs(enElCentro(ahora) - enElCentro(antes))).toBeLessThan(0.03);
    ladeo = Math.max(ladeo, ahora.delante - ahora.detras);
    antes = ahora;
  }
  expect(ladeo).toBeGreaterThan(0.05);
  expect(enElCentro(antes)).toBe(0);
  expect(suspension.quieta()).toBe(true);
});
