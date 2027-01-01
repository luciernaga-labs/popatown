import { type BatchedMesh, Matrix4, ShaderLib, Vector3, type WebGLRenderer } from 'three';
import { expect, test } from 'vitest';
import { CON_CENA, en, proyeccion } from '../pruebas/ciudad.ts';
import { crearRelieve } from '../suelo/relieve.ts';
import { crearGente } from './gente.ts';
import { crearObjetos } from './objetos.ts';

const relieve = crearRelieve(CON_CENA, proyeccion);

test('solo se ven los objetos de los abiertos', () => {
  const objetos = crearObjetos(CON_CENA, relieve, proyeccion, false);
  if (!objetos) throw new Error('Faltan los objetos');
  const visibles = (malla: BatchedMesh) => [0, 1, 2].map((i) => malla.getVisibleAt(i));
  objetos.abrir([]);
  expect(visibles(objetos.malla)).toEqual([false, false, true]);
  objetos.abrir(['cena']);
  expect(visibles(objetos.malla)).toEqual([true, true, true]);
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
  if (!objetos) throw new Error('Faltan los objetos');
  const matriz = new Matrix4();
  objetos.malla.getMatrixAt(0, matriz);
  expect(new Vector3().setFromMatrixScale(matriz).toArray()).toEqual([
    expect.closeTo(3),
    expect.closeTo(3),
    expect.closeTo(3),
  ]);
  const { vertexShader, fragmentShader } = ShaderLib.lambert;
  const programa = { vertexShader, fragmentShader, uniforms: {} };
  const { material } = objetos.malla;
  if (Array.isArray(material)) throw new Error('Es un solo material');
  material.onBeforeCompile(
    programa as Parameters<typeof material.onBeforeCompile>[0],
    {} as WebGLRenderer,
  );
  expect(programa.vertexShader).toContain('length(batchingMatrix[0].xyz), nieblaPorTamano)');
  expect(programa.uniforms).toMatchObject({ nieblaPorTamano: { value: 1 } });
});
