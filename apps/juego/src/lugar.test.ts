import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { crearLetrero, decirDonde } from './lugar.ts';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

test('dice la calle como se dice una dirección', () => {
  const nombre = 'Calle 4';
  expect(decirDonde({ nombre: 'Catedral' })).toBe('Catedral');
  expect(decirDonde({ nombre, entre: [] })).toBe('Calle 4');
  expect(decirDonde({ nombre, entre: ['Carrera 11'] })).toBe('Calle 4 con carrera 11');
  expect(decirDonde({ nombre, entre: ['Carrera 10', 'Carrera 9'] })).toBe(
    'Calle 4, entre carreras 9 y 10',
  );
  expect(decirDonde({ nombre, entre: ['Calle 5B', 'Carrera 2'] })).toBe('Calle 4 con carrera 2');
  expect(decirDonde({ nombre: 'Carrera 7', entre: ['Calle 1', 'Carrera 8'] })).toBe(
    'Carrera 7 con calle 1',
  );
});

function poner() {
  const dichos: (string | undefined)[] = [];
  return { dichos, letrero: crearLetrero((texto) => dichos.push(texto)) };
}

test('espera a que se vaya la ayuda, aparece y se va solo', () => {
  const { dichos, letrero } = poner();
  letrero.llegar({ nombre: 'Parque' });
  vi.advanceTimersByTime(20_000);
  expect(dichos).toEqual([]);
  letrero.empezar();
  vi.advanceTimersByTime(1000);
  expect(dichos).toEqual(['Parque']);
  vi.advanceTimersByTime(5000);
  expect(dichos).toEqual(['Parque', undefined]);
});

test('no dice un sitio por el que solo se pasa, ni repite el último', () => {
  const { dichos, letrero } = poner();
  letrero.empezar();
  letrero.llegar({ nombre: 'Parque' });
  vi.advanceTimersByTime(10_000);
  letrero.llegar({ nombre: 'Torre' });
  vi.advanceTimersByTime(300);
  letrero.llegar({ nombre: 'Parque' });
  vi.advanceTimersByTime(10_000);
  expect(dichos).toEqual(['Parque', undefined]);
});

test('uno nuevo reemplaza al que se está viendo y dura lo suyo', () => {
  const { dichos, letrero } = poner();
  letrero.empezar();
  letrero.llegar({ nombre: 'Parque' });
  vi.advanceTimersByTime(3000);
  letrero.llegar({ nombre: 'Torre' });
  vi.advanceTimersByTime(3000);
  expect(dichos).toEqual(['Parque', 'Torre']);
});
