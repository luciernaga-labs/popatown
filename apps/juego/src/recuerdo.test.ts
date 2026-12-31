import { afterEach, expect, test, vi } from 'vitest';
import { eligio, recordar } from './recuerdo.ts';

afterEach(() => vi.unstubAllGlobals());

test('Recuerda cada elección aparte, y la olvida al deshacerla', () => {
  const guardado = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (clave: string) => guardado.get(clave) ?? null,
    setItem: (clave: string, valor: string) => guardado.set(clave, valor),
    removeItem: (clave: string) => guardado.delete(clave),
  });
  expect(eligio('en-silencio')).toBe(false);
  recordar('en-silencio', true);
  expect(eligio('en-silencio')).toBe(true);
  expect(eligio('sin-sirio')).toBe(false);
  recordar('en-silencio', false);
  expect(eligio('en-silencio')).toBe(false);
});

test('Si el navegador no deja guardar, no se cae', () => {
  const negar = () => {
    throw new Error('Bloqueado');
  };
  vi.stubGlobal('localStorage', { getItem: negar, setItem: negar, removeItem: negar });
  expect(() => recordar('en-silencio', true)).not.toThrow();
  expect(eligio('en-silencio')).toBe(false);
});
