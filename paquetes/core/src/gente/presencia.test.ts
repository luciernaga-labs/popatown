import { expect, test } from 'vitest';
import type { Caminante } from './persona.ts';
import { crearPresencia } from './presencia.ts';
import type { Ocupante } from './sitio.ts';

/** Solo importa con quién va cada uno. */
const camina = (id: string, grupo?: string) =>
  ({ id, velocidad: 1, ...(grupo && { grupo }) }) as unknown as Caminante;
const sentado = (id: string, atiende = false) =>
  ({ id, ...(atiende && { atiende }) }) as unknown as Ocupante;
const sueltos = Array.from({ length: 200 }, (_, i) => camina(`suelto-${i}`));
const parejas = Array.from({ length: 60 }, (_, i) => camina(`pareja-${i}`, `van-${i >> 1}`));
const vendedor = sentado('vende', true);
const todos = [...sueltos, ...parejas, vendedor];
const partes = (parte: number) => ({ gente: parte, quietos: parte, andenes: parte });
const con = (parte: number, semilla = 1) => {
  const presencia = crearPresencia(semilla, partes(parte));
  presencia.agregar(todos, 'gente');
  return presencia;
};
const estan = (presencia: ReturnType<typeof con>) => todos.filter(presencia.esta);

test('hay más o menos la parte pedida, y quien está con poca gente también está con mucha', () => {
  expect(estan(con(1))).toEqual(todos);
  const mitad = estan(con(0.5));
  expect(mitad.length / todos.length).toBeGreaterThan(0.4);
  expect(mitad.length / todos.length).toBeLessThan(0.6);
  for (const persona of estan(con(0.1))) expect(mitad).toContain(persona);
});

test('quien atiende está siempre', () => {
  expect(estan(con(0))).toEqual([vendedor]);
});

test('los que van juntos llegan y se van juntos', () => {
  const presencia = con(0.5);
  for (let i = 0; i < parejas.length; i += 2) {
    const [uno, otro] = [parejas[i], parejas[i + 1]];
    if (uno && otro) expect(presencia.esta(uno)).toBe(presencia.esta(otro));
  }
});

test('la misma semilla deja a los mismos, se llegue de una vez o poco a poco', () => {
  const poco = con(1);
  for (let parte = 1; parte >= 0.3; parte -= 0.01) poco.ajustar(partes(parte));
  poco.ajustar(partes(0.3));
  expect(estan(poco)).toEqual(estan(con(0.3)));
  expect(estan(con(0.3, 2))).not.toEqual(estan(con(0.3)));
});

test('a la vista nadie llega ni se va, ni se parte un grupo; al dejar de mirar, sí', () => {
  const presencia = con(1);
  // Solo se ve al primero de cada pareja.
  const seVen = new Set<unknown>(parejas.filter((_, i) => i % 2 === 0));
  const ve = (persona: unknown) => seVen.has(persona);
  expect(presencia.ajustar(partes(0), ve)).toBe(true);
  expect(estan(presencia)).toEqual([...parejas, vendedor]);
  expect(presencia.ajustar(partes(0), ve)).toBe(false);
  expect(presencia.ajustar(partes(0), () => false)).toBe(true);
  expect(estan(presencia)).toEqual([vendedor]);
  presencia.ajustar(partes(1), ve);
  expect(estan(presencia)).toEqual([...sueltos, vendedor]);
});
