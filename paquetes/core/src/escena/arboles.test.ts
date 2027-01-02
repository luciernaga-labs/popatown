import { Mesh } from 'three';
import { expect, test } from 'vitest';
import { crearCiudad, en, proyeccion } from '../pruebas/ciudad.ts';
import { crearArboles } from './arboles.ts';
import { crearBrisa, esferasDe } from './viento.ts';

const arbol = { especie: 'una', altura: 5, radioCopa: 2, alturaLibre: 2, radioTronco: 0.2 };
const ciudad = crearCiudad({
  especies: { una: { porte: 'domo', colores: { tronco: 0, hojas: [1, 2] } } },
  arboles: [
    { ...arbol, id: 'cerca', en: en(0, 0) },
    { ...arbol, id: 'lejos', en: en(500, 0) },
  ],
});
const enPlano = { partes: [], alturaEn: () => 0, terrenoEn: () => 0 };
const sinPausas = async () => undefined;

test('levanta primero los que se piden y después solo los que faltan', async () => {
  const { grupo, levantar } = crearArboles(
    ciudad,
    enPlano,
    proyeccion,
    true,
    crearBrisa(undefined),
  );
  const seVen = () => grupo.children.map(({ visible }) => visible);
  expect(seVen()).toEqual([false, false]);
  await levantar(sinPausas, ({ x0 }) => x0 < 100);
  expect(seVen()).toEqual([true, false]);
  expect(esferasDe(grupo)).toHaveLength(1);
  const [cerca] = grupo.children;
  if (!(cerca instanceof Mesh)) throw new Error('Falta el árbol');
  const { geometry } = cerca;
  expect(geometry.getAttribute('position').count).toBeGreaterThan(0);
  await levantar(sinPausas);
  expect(seVen()).toEqual([true, true]);
  expect(cerca.geometry).toBe(geometry);
});

test('vacío trae los mismos datos por punta que lleno: si no, se armaría otro programa', async () => {
  const { grupo, levantar } = crearArboles(
    ciudad,
    enPlano,
    proyeccion,
    true,
    crearBrisa(undefined),
  );
  const datos = () =>
    grupo.children.map((uno) => uno instanceof Mesh && Object.keys(uno.geometry.attributes));
  const antes = datos();
  await levantar(sinPausas);
  expect(datos()).toEqual(antes);
});
