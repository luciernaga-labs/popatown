import { expect, test } from 'vitest';
import { ESCENAS, escogerEscena } from './escenas.ts';

test.each([
  ['la primera vez', null, 0, 'catedral'],
  ['con el azar al tope', null, 0.999, 'calle'],
  ['sin repetir la anterior', 'catedral', 0, 'reloj'],
  ['sin repetir la última', 'calle', 0.999, 'puente'],
  ['con algo dañado en el navegador', { raro: 1 }, 0.5, 'puente'],
])('escoge una escena %s', (_, anterior, azar, archivo) => {
  expect(escogerEscena(ESCENAS, anterior, azar)?.archivo).toBe(archivo);
});

test('cada escena tiene su imagen parada y acostada', () => {
  const hay = Object.keys(import.meta.glob('../public/carga/*.avif'));
  const pide = ESCENAS.flatMap(({ archivo }) =>
    ['alto', 'ancho'].map((forma) => `../public/carga/${archivo}-${forma}.avif`),
  );
  expect(hay.toSorted()).toEqual(pide.toSorted());
});
