import { type BatchedMesh, Matrix4, ShaderLib, Vector3, type WebGLRenderer } from 'three';
import { expect, test } from 'vitest';
import type { Pieza } from '../ciudad/contrato.ts';
import { CON_CENA, en, proyeccion } from '../pruebas/ciudad.ts';
import { crearRelieve } from '../suelo/relieve.ts';
import { crearGente } from './gente.ts';
import { crearObjetos } from './objetos.ts';

const relieve = crearRelieve(CON_CENA, proyeccion);

test('solo se ven los objetos de los abiertos', () => {
  const objetos = crearObjetos(CON_CENA, relieve, proyeccion, false);
  const malla = objetos?.mallas[0];
  if (!objetos || !malla) throw new Error('Faltan los objetos');
  const visibles = (malla: BatchedMesh) => [0, 1, 2].map((i) => malla.getVisibleAt(i));
  objetos.abrir([]);
  expect(visibles(malla)).toEqual([false, false, true]);
  objetos.abrir(['cena']);
  expect(visibles(malla)).toEqual([true, true, true]);
});

test('las hojas van en otra malla, de una sola cara, y se esconden con su negocio', () => {
  const fila = (y: number) => [[0, y, 0] as const, [1, y, 0] as const];
  const mata: Pieza = { forma: 'lamina', filas: [fila(1), fila(2)], color: 0 };
  const caja: Pieza = { forma: 'caja', centro: [0, 0.5, 0], medidas: [1, 1, 1], color: 0 };
  const modelos = { mata: { piezas: [mata] }, matera: { piezas: [caja, mata] } };
  const puestos = [
    { id: 'a', modelo: 'mata', en: en(0, 0), giro: 0 },
    { id: 'b', modelo: 'matera', en: en(5, 0), giro: 0, negocio: 'cena' },
  ];
  const objetos = crearObjetos(
    { ...CON_CENA, modelos, objetos: puestos },
    relieve,
    proyeccion,
    false,
  );
  const [macizo, hojas] = objetos?.mallas ?? [];
  if (!objetos || !macizo || !hojas) throw new Error('Faltan mallas');
  expect([macizo.instanceCount, hojas.instanceCount]).toEqual([1, 2]);
  expect(hojas.getGeometryRangeAt(hojas.getGeometryIdAt(0))?.count).toBe(6);
  objetos.abrir([]);
  expect(macizo.getVisibleAt(0)).toBe(false);
  expect([0, 1].map((i) => hojas.getVisibleAt(i))).toEqual([true, false]);
});

test('con el negocio se va quien vende y también quien se sentó en su silla', () => {
  const gente = crearGente(CON_CENA, relieve, proyeccion, false);
  const cuantos = (abiertos: readonly string[], quietos: boolean) => {
    gente.abrir(abiertos);
    gente.mover(1, quietos);
    const manchas = gente.grupo.children.at(-1) as unknown as { readonly count: number };
    return manchas.count;
  };
  expect(cuantos([], false)).toBe(1);
  expect(cuantos(['cena'], false)).toBe(3);
  expect(cuantos([], true)).toBe(1);
  expect(cuantos(['cena'], true)).toBe(3);
});

test('la escala agranda el objeto y le quita neblina en la misma medida', () => {
  const lejos = { id: 'cerro', modelo: 'silla', en: en(0, 900), giro: 30, escala: 3 };
  const objetos = crearObjetos({ ...CON_CENA, objetos: [lejos] }, relieve, proyeccion, false);
  const malla = objetos?.mallas[0];
  if (!objetos || !malla) throw new Error('Faltan los objetos');
  const matriz = new Matrix4();
  malla.getMatrixAt(0, matriz);
  expect(new Vector3().setFromMatrixScale(matriz).toArray()).toEqual([
    expect.closeTo(3),
    expect.closeTo(3),
    expect.closeTo(3),
  ]);
  const { vertexShader, fragmentShader } = ShaderLib.lambert;
  const programa = { vertexShader, fragmentShader, uniforms: {} };
  const { material } = malla;
  if (Array.isArray(material)) throw new Error('Es un solo material');
  material.onBeforeCompile(
    programa as Parameters<typeof material.onBeforeCompile>[0],
    {} as WebGLRenderer,
  );
  expect(programa.vertexShader).toContain('length(batchingMatrix[0].xyz), nieblaPorTamano)');
  expect(programa.uniforms).toMatchObject({ nieblaPorTamano: { value: 1 } });
});
