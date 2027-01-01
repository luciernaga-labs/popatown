import { expect, test } from 'vitest';
import { revisarDescarga } from './descarga.ts';

const archivos = [
  { nombre: 'index.html', kilobytes: 4, modulos: {} },
  { nombre: 'index.js', kilobytes: 100, modulos: { 'src/a.ts': 1000, 'datos/calles.json': 9000 } },
];

test('no dice nada si la descarga cabe justa', () => {
  expect(revisarDescarga(archivos, 104)).toBeUndefined();
});

test('si se pasa, dice por cuánto y pone primero lo que más pesa', () => {
  const exceso = revisarDescarga(archivos, 100) ?? '';
  expect(exceso).toContain('se pasa por 4.0');
  expect(exceso.indexOf('index.js')).toBeLessThan(exceso.indexOf('index.html'));
  expect(exceso.indexOf('calles.json')).toBeLessThan(exceso.indexOf('src/a.ts'));
});
