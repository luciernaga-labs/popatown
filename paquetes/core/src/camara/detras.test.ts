import { describe, expect, test } from 'vitest';
import { crearDetras, DE_MOTO, seguirAlCarro } from './detras.ts';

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

describe('la cámara detrás de la moto', () => {
  const alFrente = { rumbo: 0, inclinacion: DE_MOTO.inclinacion };
  const seguir = (detras: ReturnType<typeof crearDetras>, deMas = 0) => {
    let en = detras.mover(carro, alFrente, 1 / 60, 0, deMas);
    for (let i = 0; i < 300; i++) en = detras.mover(carro, alFrente, 1 / 60, 0, deMas);
    return en;
  };

  test('va más cerca y más baja que la del carro, y con velocidad se aleja', () => {
    const moto = seguir(crearDetras(libre, plano, DE_MOTO));
    const delCarro = seguir(crearDetras(libre, plano));
    expect(moto.z).toBeLessThan(delCarro.z - 2);
    expect(moto.y).toBeLessThan(delCarro.y - 0.3);
    expect(seguir(crearDetras(libre, plano, DE_MOTO), 0.9).z).toBeGreaterThan(moto.z + 0.8);
  });

  test('con un muro detrás no lo pasa, y mira por encima del casco', () => {
    const muro = 1.2;
    const conMuro = { alcance: () => muro };
    const en = seguir(crearDetras(conMuro, plano, DE_MOTO), 0.9);
    expect(en.z).toBeLessThanOrEqual(muro + 1e-9);
    expect(en.y).toBeGreaterThan(2.1);
  });

  test('arrimada a un muro se corre hacia donde se echa el cuerpo; lejos de él, no', () => {
    const echado = (alcance: typeof libre.alcance) => {
      const detras = crearDetras({ alcance }, plano, DE_MOTO);
      let en = detras.mover(carro, alFrente, 1 / 60, 0, 0, 0.6);
      for (let i = 0; i < 300; i++) en = detras.mover(carro, alFrente, 1 / 60, 0, 0, 0.6);
      return en.x;
    };
    expect(echado(libre.alcance)).toBeCloseTo(0, 1);
    expect(echado(() => 0.7)).toBeGreaterThan(0.4);
    expect(echado(() => 0.1)).toBeLessThanOrEqual(0.1);
  });

  test('en unas gradas que suben detrás queda por encima del escalón', () => {
    const gradas = ({ z }: { z: number }) => Math.floor(Math.max(z, 0) / 0.35) * 0.3;
    const en = seguir(crearDetras(libre, gradas, DE_MOTO));
    expect(en.y).toBeGreaterThan(gradas(en) + 0.4);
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
