import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { revisarDescripcion } from './pr.ts';

const plantilla = readFileSync(
  new URL('../.github/pull_request_template.md', import.meta.url),
  'utf8',
);
const llena = plantilla.replace(/<!--.*?-->/g, 'Texto.').replaceAll('[ ]', '[x]');

test('la plantilla sin llenar no pasa', () => {
  const problemas = revisarDescripcion(plantilla, plantilla);
  expect(problemas.filter((p) => p.includes('está vacía'))).toHaveLength(3);
  expect(problemas.filter((p) => p.startsWith('Falta marcar'))).toHaveLength(3);
});

test('la plantilla llena pasa', () => {
  expect(revisarDescripcion(llena, plantilla)).toEqual([]);
});

test('quitar un punto de la lista no pasa', () => {
  const recortada = llena.replace(/^- \[x\] `core`.*\n/m, '');
  expect(revisarDescripcion(recortada, plantilla)).toEqual([
    'Falta marcar: `core` sigue sin saber nada de Popayán',
  ]);
});

test('una descripción libre no pasa', () => {
  expect(revisarDescripcion('arreglé cosas', plantilla)).toHaveLength(4);
});
