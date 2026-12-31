import { expect, test } from 'vitest';
import { Malla } from '../malla/malla.ts';
import { marcarVidrios, VIDRIO } from './vidrios.ts';

const DE_VIDRIO = 0x4b5863;
const DE_MADERA = 0x4b5862;

const ponerCara = (malla: Malla, color: number) =>
  malla.triangulo([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], color);

test('marca el vidrio y deja igual lo demás, aunque el tono sea casi el mismo', () => {
  const malla = new Malla();
  ponerCara(malla, DE_VIDRIO);
  ponerCara(malla, DE_MADERA);
  const parte = [0, 0, 0, 0.5, 0.5, 0.5];
  marcarVidrios(parte, malla, [DE_VIDRIO], 0);
  expect(parte).toEqual([VIDRIO, VIDRIO, VIDRIO, 0.5, 0.5, 0.5]);
});

test('no toca al edificio de antes', () => {
  const malla = new Malla();
  ponerCara(malla, DE_VIDRIO);
  ponerCara(malla, DE_VIDRIO);
  const parte = [0, 0, 0, 0, 0, 0];
  marcarVidrios(parte, malla, [DE_VIDRIO], 3);
  expect(parte).toEqual([0, 0, 0, VIDRIO, VIDRIO, VIDRIO]);
});
