import { expect, test } from 'vitest';
import { escribirCifras, escribirPartidas, leerCifras, leerPartidas } from './cifras.ts';

const numeros = [0, 1, -1, 15, 16, -16, -17, 63, 64, -64, -65, 1023, 1024, 654_321, -654_321];

test('lo que se escribe se lee igual', () => {
  expect(leerCifras(escribirCifras(numeros))).toEqual(numeros);
  expect(leerPartidas(escribirPartidas(numeros))).toEqual(numeros);
  expect(leerCifras('')).toEqual([]);
});

test('un número pequeño ocupa una letra', () => {
  expect(escribirCifras([0, 15, -16])).toHaveLength(3);
});

test('un texto dañado avisa en vez de dar otra forma', () => {
  expect(() => leerCifras('A*')).toThrow('no es una cifra');
  expect(() => leerPartidas(['AA', 'B'])).toThrow('no es una cifra');
});
