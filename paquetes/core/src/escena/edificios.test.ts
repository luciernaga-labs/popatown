import { type BufferGeometry, Mesh } from 'three';
import { expect, test } from 'vitest';
import type { Ciudad, Edificio } from '../ciudad/contrato.ts';
import { SIN_DESNIVEL } from '../edificio/apoyo.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { crearEdificios } from './edificios.ts';

const ciudad: Ciudad = {
  id: 'cuadros',
  nombre: 'Cuadros',
  origen: [0, 0],
  estilo: {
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
    desgaste: { color: 0xe0d3bf, alto: 1.35, fuerza: 1 },
  },
  edificios: [],
  vias: [],
  creditos: [],
};

/** Una casa de 10 por 10 m con su centro a esos metros del origen. */
const casa = (id: string, x: number, z: number): Edificio => ({
  id,
  contorno: [
    [x - 5, z - 5],
    [x + 5, z - 5],
    [x + 5, z + 5],
    [x - 5, z + 5],
  ],
});

/** Las coordenadas de la prueba ya van en metros. */
const enMetros: Proyeccion = {
  aMetros: ([x, z]) => ({ x, z }),
  aCoordenada: ({ x, z }) => [x, z],
};

async function crear(
  edificios: readonly Edificio[],
  ceder: () => Promise<void> = async () => {},
): Promise<Mesh<BufferGeometry>[]> {
  const plano = { terrenoEn: () => 0 };
  const { grupo, levantar } = crearEdificios(
    { ...ciudad, edificios },
    enMetros,
    plano,
    SIN_DESNIVEL,
  );
  await levantar(ceder);
  return grupo.children.filter((parte) => parte instanceof Mesh);
}

const cuantos = (mallas: readonly Mesh<BufferGeometry>[]) =>
  mallas.reduce((suma, { geometry }) => suma + (geometry.getAttribute('position')?.count ?? 0), 0);

const cercanas = [casa('a', 20, 20), casa('b', 50, 50)];
const lejana = casa('c', 200, 20);

test('las casas vecinas comparten malla y las lejanas van en otra', async () => {
  expect(await crear(cercanas)).toHaveLength(1);
  expect(await crear([...cercanas, lejana])).toHaveLength(2);
});

test('repartir no quita ni repite triángulos', async () => {
  const porSeparado = await Promise.all(
    [...cercanas, lejana].map(async (una) => cuantos(await crear([una]))),
  );
  const suma = porSeparado.reduce((total, uno) => total + uno, 0);
  expect(cuantos(await crear([...cercanas, lejana]))).toBe(suma);
});

test('un edificio sobre la línea va entero a un solo cuadro', async () => {
  expect(await crear([casa('d', 76, 20)])).toHaveLength(1);
});

test('todos los cuadros comparten el material y llevan su desgaste', async () => {
  const mallas = await crear([...cercanas, lejana]);
  expect(new Set(mallas.map(({ material }) => material)).size).toBe(1);
  for (const { geometry } of mallas) {
    expect(geometry.getAttribute('muro')?.count).toBe(geometry.getAttribute('position')?.count);
  }
});

test('levanta primero lo que se le pide y después solo lo que falta', async () => {
  const plano = { terrenoEn: () => 0 };
  const todos = { ...ciudad, edificios: [...cercanas, lejana] };
  const { grupo, levantar } = crearEdificios(todos, enMetros, plano, SIN_DESNIVEL);
  const cuantasSeVen = () => grupo.children.filter(({ visible }) => visible).length;
  const partes: number[] = [];
  const ceder = async (parte: number) => {
    partes.push(parte);
  };
  await levantar(ceder, ({ x0 }) => x0 > 100);
  expect(cuantasSeVen()).toBe(1);
  const [, primera] = grupo.children.map((uno) => (uno instanceof Mesh ? uno.geometry : undefined));
  await levantar(ceder);
  expect(cuantasSeVen()).toBe(2);
  expect(partes.at(-1)).toBe(1);
  const lejos = grupo.children[1];
  expect(lejos instanceof Mesh && lejos.geometry).toBe(primera);
});

test('con pausas salen los mismos vértices y en el mismo orden', async () => {
  const leer = (mallas: readonly Mesh<BufferGeometry>[]) =>
    mallas.map(({ geometry }) =>
      ['position', 'normal', 'color', 'muro'].map((cual) => [
        ...(geometry.getAttribute(cual)?.array ?? []),
      ]),
    );
  let pausas = 0;
  const conPausas = await crear([lejana, ...cercanas], async () => {
    pausas++;
    await new Promise((listo) => setTimeout(listo));
  });
  expect(pausas).toBeGreaterThanOrEqual(3);
  expect(leer(conPausas)).toEqual(leer(await crear([lejana, ...cercanas])));
});

test('la parte que lleva nunca baja', async () => {
  const partes: number[] = [];
  const { levantar } = crearEdificios(
    { ...ciudad, edificios: [...cercanas, lejana] },
    enMetros,
    { terrenoEn: () => 0 },
    SIN_DESNIVEL,
  );
  await levantar(async (parte) => {
    partes.push(parte);
  });
  expect(partes).toEqual(partes.toSorted((a, b) => a - b));
  expect(partes.at(-1)).toBe(1);
});

test('antes de levantarse, las mallas ya traen los datos de los que depende su programa', async () => {
  const plano = { terrenoEn: () => 0 };
  const { grupo, levantar } = crearEdificios(
    { ...ciudad, edificios: [lejana] },
    enMetros,
    plano,
    SIN_DESNIVEL,
  );
  const datos = () =>
    grupo.children.flatMap((uno) =>
      uno instanceof Mesh ? Object.keys(uno.geometry.attributes).sort() : [],
    );
  const antes = datos();
  await levantar(async () => {});
  expect(antes).toEqual(datos());
});
