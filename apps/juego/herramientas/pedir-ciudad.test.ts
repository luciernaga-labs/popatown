import { expect, test } from 'vitest';
import { archivosDe } from './pedir-ciudad.ts';

const trozo = (fileName: string, imports: string[] = [], facadeModuleId: string | null = null) =>
  ({ type: 'chunk', fileName, imports, facadeModuleId }) as const;

const entrada = trozo('juego.js', ['three.js'], '/src/main.ts');
const salidas = [
  trozo('ciudad.js', ['casas.js', 'three.js'], '/src/ciudad.ts'),
  trozo('casas.js', ['compartido.js'], '/src/casas.ts'),
  trozo('compartido.js', ['juego.js']),
  trozo('three.js'),
  entrada,
  { type: 'asset' } as const,
];

test('pide cada parte después de lo que necesita, y nada que ya venga con la página', () => {
  expect(archivosDe(['/src/casas.ts', '/src/ciudad.ts'], salidas, entrada)).toEqual([
    'compartido.js',
    'casas.js',
    'ciudad.js',
  ]);
});

test('avisa si una parte quedó junto con otra', () => {
  expect(() => archivosDe(['/src/carros.ts'], salidas, entrada)).toThrow('/src/carros.ts');
});
