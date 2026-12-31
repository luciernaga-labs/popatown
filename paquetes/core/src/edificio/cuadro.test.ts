import { expect, test } from 'vitest';
import type { Edificio, Estilo } from '../ciudad/contrato.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { empezarCuadro } from './cuadro.ts';

const estilo: Estilo = {
  pisosPorDefecto: 1,
  alturaPiso: 4,
  colores: {
    cielo: 0,
    suelo: 1,
    via: 2,
    muro: 0xf8f6f1,
    techo: 4,
    carpinteria: 5,
    hierro: 6,
    piedra: 7,
  },
};
/** Las coordenadas de la prueba ya van en metros. */
const enMetros: Proyeccion = {
  aMetros: ([x, z]) => ({ x, z }),
  aCoordenada: ({ x, z }) => [x, z],
};
const casa = (id: string, x: number): Edificio => ({
  id,
  contorno: [
    [x, 0],
    [x + 10, 0],
    [x + 10, 10],
    [x, 10],
  ],
});
const PISOS: Readonly<Record<string, number>> = { a: 0, b: 3 };
const levantar = (...edificios: Edificio[]) => {
  const conDesgaste = { ...estilo, desgaste: { color: 0xe0d3bf, alto: 1.35, fuerza: 1 } };
  const cuadro = empezarCuadro(
    conDesgaste,
    enMetros,
    () => 0,
    (id) => ({ base: PISOS[id] ?? 0, pie: PISOS[id] ?? 0 }),
  );
  edificios.forEach(cuadro.poner);
  return cuadro;
};

test('cada edificio sale una sola vez, en orden y a su altura', () => {
  const { malla, gasto } = levantar(casa('a', 0), casa('b', 30));
  const [a, b] = [levantar(casa('a', 0)).malla, levantar(casa('b', 30)).malla];
  expect(malla.posiciones).toEqual([...a.posiciones, ...b.posiciones]);
  const piso = ({ posiciones }: typeof a) => Math.min(...posiciones.filter((_, i) => i % 3 === 1));
  expect(piso(b) - piso(a)).toBeCloseTo(3);
  expect(gasto.parte).toHaveLength(malla.posiciones.length / 3);
});

test('los vidrios de cada edificio son solo suyos', () => {
  const deVidrio = (id: string, x: number, vidrios: readonly number[]): Edificio => ({
    ...casa(id, x),
    fachada: { techo: 'plano', frentes: [], vidrios },
  });
  const cuantos = (...edificios: Edificio[]) =>
    levantar(...edificios).gasto.parte.filter((parte) => parte < 0).length;
  const solo = cuantos(deVidrio('a', 0, [estilo.colores.muro]));
  expect(solo).toBeGreaterThan(0);
  expect(cuantos(deVidrio('a', 0, [estilo.colores.muro]), deVidrio('b', 30, []))).toBe(solo);
});

test('sin desgaste en la ciudad no se mide', () => {
  const apoyo = { base: 0, pie: 0 };
  const { gasto, poner } = empezarCuadro(
    estilo,
    enMetros,
    () => 0,
    () => apoyo,
  );
  poner(casa('a', 0));
  expect(gasto.parte).toEqual([]);
});
