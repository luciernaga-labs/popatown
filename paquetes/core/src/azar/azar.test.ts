import { expect, test } from 'vitest';
import { crearAzar } from './azar.ts';

const sacar = (semilla: number, uso: string, id: string, cantidad = 5) => {
  const azar = crearAzar(semilla, uso, id);
  return Array.from({ length: cantidad }, azar);
};

test('la misma semilla, uso e id dan la misma secuencia', () => {
  expect(sacar(1, 'altura', 'a')).toEqual(sacar(1, 'altura', 'a'));
});

test('cambiar la semilla, el uso o el id cambia la secuencia', () => {
  const base = sacar(1, 'altura', 'a');
  for (const otra of [sacar(2, 'altura', 'a'), sacar(1, 'color', 'a'), sacar(1, 'altura', 'b')]) {
    expect(otra).not.toEqual(base);
  }
});

test('reparte parejo entre 0 y 1, también con el primer número de muchos ids', () => {
  const seguidos = sacar(7, 'uso', 'id', 10_000);
  const primeros = Array.from({ length: 10_000 }, (_, i) => crearAzar(7, 'uso', `id-${i}`)());
  for (const valores of [seguidos, primeros]) {
    const decimos = Array.from({ length: 10 }, () => 0);
    for (const valor of valores) {
      const i = Math.floor(valor * 10);
      decimos[i] = (decimos[i] ?? 0) + 1;
    }
    expect(decimos).toHaveLength(10);
    for (const cantidad of decimos) expect(Math.abs(cantidad - 1000)).toBeLessThan(150);
  }
});
