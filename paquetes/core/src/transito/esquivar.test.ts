import { describe, expect, test } from 'vitest';
import type { Bulto } from '../mapa/bulto.ts';
import { rodear } from './esquivar.ts';

const RADIO = 0.35;
/** Mira al norte: ocupa de -2 a 2 en z y de -0,85 a 0,85 en x. */
const carro: Bulto = { x: 0, z: 0, rumbo: 0, largo: 4, ancho: 1.7 };
const andar = (
  desde: { x: number; z: number },
  [dx, dz]: readonly [number, number],
  bultos: readonly Bulto[],
  pasos = 200,
) => {
  let en = desde;
  for (let i = 0; i < pasos; i++) en = rodear(en, { x: en.x + dx, z: en.z + dz }, RADIO, bultos);
  return en;
};

describe('rodear', () => {
  test('sin carros cerca llega adonde quería', () => {
    const hacia = { x: 5, z: 5 };
    expect(rodear({ x: 5, z: 4.9 }, hacia, RADIO, [carro])).toBe(hacia);
  });

  test('de frente no atraviesa el carro', () => {
    const { x, z } = andar({ x: 3, z: 0 }, [-0.05, 0], [carro]);
    expect(x).toBeGreaterThan(0.85 + RADIO - 0.01);
    expect(x).toBeLessThan(0.85 + RADIO + 0.06);
    expect(z).toBeCloseTo(0);
  });

  test('en diagonal resbala por el costado y sigue', () => {
    const { x, z } = andar({ x: 2, z: 0 }, [-0.02, -0.05], [carro]);
    expect(z).toBeLessThan(-4);
    expect(x).toBeLessThan(0);
  });

  test('quien quedó debajo no se mueve solo y puede salir', () => {
    const adentro = { x: 0.3, z: 0.2 };
    expect(andar(adentro, [0, 0], [carro])).toEqual(adentro);
    expect(andar(adentro, [0.05, 0], [carro], 60).x).toBeCloseTo(3.3);
  });

  test('entre dos carros pegados no entra, y se puede devolver', () => {
    const dos = [carro, { ...carro, x: 2.1 }];
    const metido = andar({ x: 1.05, z: 4 }, [0, -0.05], dos);
    expect(metido.z).toBeGreaterThan(1);
    expect(andar(metido, [0, 0.05], dos).z).toBeGreaterThan(8);
  });
});
