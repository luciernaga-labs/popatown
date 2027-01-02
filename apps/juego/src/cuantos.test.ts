import { expect, test } from 'vitest';
import { decirConmigo, decirCuantos } from './cuantos.ts';

test.each([
  [0, ''],
  [1, '1 persona caminando ahora'],
  [4, '4 caminando ahora'],
  [-1, ''],
  [1.5, ''],
  ['4', ''],
  [undefined, ''],
])('antes de entrar, con %s dice «%s»', (personas, texto) => {
  expect(decirCuantos(personas)).toBe(texto);
});

test.each([
  [0, ''],
  [1, 'Tú y 1 más'],
  [3, 'Tú y 3 más'],
])('adentro, con %s más dice «%s»', (otros, texto) => {
  expect(decirConmigo(otros)).toBe(texto);
});
