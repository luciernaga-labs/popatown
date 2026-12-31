import { describe, expect, test } from 'vitest';
import { crearDetras, seguirAlCarro } from './detras.ts';

const carro = { x: 0, z: 0 };
const alNorte = { rumbo: 0, inclinacion: -0.17 };
const plano = () => 0;
const libre = { alcance: (_: unknown, { x, z }: { x: number; z: number }) => Math.hypot(x, z) };

describe('la cámara detrás del carro', () => {
  test('se aleja hasta quedar atrás y arriba, y ahí se queda quieta', () => {
    const detras = crearDetras(libre, plano);
    let en = detras.mover(carro, alNorte, 1 / 60);
    expect(en.z).toBeLessThan(3);
    for (let i = 0; i < 300; i++) en = detras.mover(carro, alNorte, 1 / 60);
    expect(en.z).toBeGreaterThan(5.5);
    expect(en.x).toBeCloseTo(0);
    expect(en.y).toBeGreaterThan(2);
    expect(detras.quieta()).toBe(true);
  });

  test('ante un muro se arrima de una, y al salir vuelve despacio', () => {
    let hay = 100;
    const conMuro = { alcance: () => Math.min(hay, 6.1) };
    const detras = crearDetras(conMuro, plano);
    for (let i = 0; i < 300; i++) detras.mover(carro, alNorte, 1 / 60);
    hay = 2;
    expect(detras.mover(carro, alNorte, 1 / 60).z).toBeLessThanOrEqual(2);
    hay = 100;
    expect(detras.mover(carro, alNorte, 1 / 60).z).toBeLessThan(2.3);
  });

  test('nunca queda bajo el piso, aunque suba una loma detrás o mire hacia arriba', () => {
    const loma = ({ z }: { z: number }) => z * 0.6;
    const detras = crearDetras(libre, loma);
    for (let i = 0; i < 300; i++) {
      const en = detras.mover(carro, { rumbo: 0, inclinacion: 1 }, 1 / 60);
      expect(en.y).toBeGreaterThan(loma(en));
    }
  });
});

test('gira con el carro mientras alguien mira a otro lado, y después vuelve detrás', () => {
  const aLado = { rumbo: 1.5, inclinacion: 0.2 };
  expect(seguirAlCarro(aLado, 0.1, 0.1, 0, 1 / 60)).toMatchObject({ rumbo: 1.6, inclinacion: 0.2 });
  let mirada = { ...aLado, llego: false };
  for (let i = 0; i < 300; i++) mirada = seguirAlCarro(mirada, 0, 0.1, 5, 1 / 60);
  expect(mirada.rumbo).toBeCloseTo(0.1);
  expect(mirada.llego).toBe(true);
});
