import { expect, test } from 'vitest';
import { crearAzar } from '../azar/azar.ts';
import type { Parqueado } from './parqueados.ts';
import { ajustarParqueados, SIEMPRE_CERCA, turnarParqueados } from './presentes.ts';

const azar = crearAzar(4, 'puestos', 'prueba');
const todos = Array.from(
  { length: 300 },
  (_, id): Parqueado => ({
    id,
    vehiculo: 'carro',
    tono: 0,
    x: azar() * 800,
    z: azar() * 800,
    rumbo: 0,
  }),
);
const parqueo = turnarParqueados(todos, 7);
const lejos = (a: Parqueado, b: Parqueado) => Math.hypot(a.x - b.x, a.z - b.z);

test('con menos parte quedan menos, siempre los mismos', () => {
  expect(ajustarParqueados(parqueo, [], 1)).toHaveLength(todos.length);
  const mitad = ajustarParqueados(parqueo, todos, 0.5);
  expect(mitad.length).toBeLessThan(todos.length * 0.75);
  expect(ajustarParqueados(turnarParqueados(todos, 7), [], 0.5)).toEqual(mitad);
  for (const carro of ajustarParqueados(parqueo, todos, 0.2)) expect(mitad).toContain(carro);
});

test('aunque no deba haber ninguno, siempre queda uno cerca de donde había', () => {
  const fijos = ajustarParqueados(parqueo, todos, 0);
  expect(fijos.length).toBeLessThan(todos.length / 2);
  for (const carro of todos) {
    expect(Math.min(...fijos.map((fijo) => lejos(fijo, carro)))).toBeLessThan(SIEMPRE_CERCA);
  }
});

test('a la vista no llega ni se va ninguno', () => {
  const ve = ({ x }: Parqueado) => x < 400;
  const seVan = ajustarParqueados(parqueo, todos, 0, undefined, ve);
  expect(seVan.filter(ve)).toEqual(todos.filter(ve));
  expect(seVan.length).toBeLessThan(todos.length);
  const pocos = ajustarParqueados(parqueo, todos, 0);
  const llegan = ajustarParqueados(parqueo, pocos, 1, undefined, ve);
  expect(llegan.filter(ve)).toEqual(pocos.filter(ve));
  expect(llegan.length).toBeGreaterThan(pocos.length);
});

test('el que alguien movió se queda, y el que maneja no aparece dos veces', () => {
  const [uno, otro] = todos.filter(({ id }) => (parqueo.turnos.get(id) ?? 0) > 0);
  if (!uno || !otro) throw new Error('Faltan carros');
  const movido: Parqueado = { ...uno, x: -500, movido: true };
  const estan = [...todos.filter(({ id }) => id !== uno.id && id !== otro.id), movido];
  const propio = { id: otro.id, x: -300, z: 0 };
  expect(ajustarParqueados(parqueo, estan, 0, propio)).toContain(movido);
  const llenos = ajustarParqueados(
    parqueo,
    ajustarParqueados(parqueo, estan, 0, propio),
    1,
    propio,
  );
  expect(llenos.filter(({ id }) => id === uno.id)).toEqual([movido]);
  expect(llenos.some(({ id }) => id === otro.id)).toBe(false);
});

test('si nada cambia es la misma lista', () => {
  const mitad = ajustarParqueados(parqueo, todos, 0.5);
  expect(ajustarParqueados(parqueo, mitad, 0.5)).toBe(mitad);
});
