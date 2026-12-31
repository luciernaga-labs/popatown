import { type BatchedMesh, Matrix4, ShaderLib, Vector3, type WebGLRenderer } from 'three';
import { expect, test } from 'vitest';
import type { Ciudad, Coordenada } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { crearRelieve } from '../suelo/relieve.ts';
import { crearGente } from './gente.ts';
import { crearObjetos } from './objetos.ts';

const proyeccion = crearProyeccion([0, 0]);
const en = (x: number, z: number): Coordenada => proyeccion.aCoordenada({ x, z });
const colores = {
  cielo: 0,
  suelo: 0,
  via: 0,
  muro: 0,
  techo: 0,
  carpinteria: 0,
  hierro: 0,
  piedra: 0,
};
const caja = { forma: 'caja', centro: [0, 0.4, 0], medidas: [1, 0.8, 1], color: 0 } as const;
const ciudad: Ciudad = {
  id: 'prueba',
  nombre: 'Prueba',
  origen: [0, 0],
  estilo: { pisosPorDefecto: 2, alturaPiso: 3, colores },
  edificios: [{ id: 'casa', contorno: [en(50, 50), en(60, 50), en(60, 60)] }],
  vias: [],
  modelos: {
    carro: { piezas: [caja], solidos: [{ en: [0, 0], radio: 0.5 }] },
    silla: { piezas: [caja], solidos: [{ en: [0, 0], radio: 0.3 }], asientos: [[0, 0.45, 0]] },
  },
  negocios: { cena: { abre: 17, cierra: 21 } },
  objetos: [
    { id: 'carro', modelo: 'carro', en: en(0, -6), negocio: 'cena' },
    { id: 'silla', modelo: 'silla', en: en(2, -6), negocio: 'cena' },
    { id: 'fijo', modelo: 'carro', en: en(20, 0) },
  ],
  gente: {
    personajes: {
      ana: { altura: 1.6, colores: { piel: [1], pelo: [2], arriba: [3], abajo: [4] }, peso: 1 },
    },
    densidad: 1,
    ocupacion: 1,
    alcance: 100,
    semilla: 3,
    puestos: [
      { id: 'vende', en: en(-2, -6), giro: 180, personaje: 'ana', negocio: 'cena' },
      { id: 'espera', en: en(20, 3), giro: 180, personaje: 'ana' },
    ],
  },
  creditos: [{ texto: 'Prueba', enlace: 'https://example.com' }],
};
const relieve = crearRelieve(ciudad, proyeccion);

test('solo se ven los objetos de los abiertos', () => {
  const objetos = crearObjetos(ciudad, relieve, proyeccion, false);
  if (!objetos) throw new Error('Faltan los objetos');
  const visibles = (malla: BatchedMesh) => [0, 1, 2].map((i) => malla.getVisibleAt(i));
  objetos.abrir([]);
  expect(visibles(objetos.malla)).toEqual([false, false, true]);
  objetos.abrir(['cena']);
  expect(visibles(objetos.malla)).toEqual([true, true, true]);
});

test('con el negocio se va quien vende y también quien se sentó en su silla', () => {
  const gente = crearGente(ciudad, relieve, proyeccion, false);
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
  const objetos = crearObjetos({ ...ciudad, objetos: [lejos] }, relieve, proyeccion, false);
  if (!objetos) throw new Error('Faltan los objetos');
  const matriz = new Matrix4();
  objetos.malla.getMatrixAt(0, matriz);
  expect(new Vector3().setFromMatrixScale(matriz).toArray()).toEqual([
    expect.closeTo(3),
    expect.closeTo(3),
    expect.closeTo(3),
  ]);
  const programa = { vertexShader: ShaderLib.lambert.vertexShader };
  const { material } = objetos.malla;
  if (Array.isArray(material)) throw new Error('Es un solo material');
  material.onBeforeCompile(
    programa as Parameters<typeof material.onBeforeCompile>[0],
    {} as WebGLRenderer,
  );
  expect(programa.vertexShader).toContain('vFogDepth /= length(batchingMatrix[0].xyz)');
});
