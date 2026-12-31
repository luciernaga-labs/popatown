import {
  type Material,
  Mesh,
  PerspectiveCamera,
  ShaderLib,
  Sphere,
  Vector3,
  type WebGLRenderer,
} from 'three';
import { expect, test } from 'vitest';
import type { Ciudad } from '../ciudad/contrato.ts';
import { SIN_DESNIVEL } from '../edificio/apoyo.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { crearArboles } from './arboles.ts';
import { crearTelas } from './telas.ts';
import { crearBrisa, crearCercania } from './viento.ts';

const viento = {
  hacia: 90,
  fuerzas: [
    { hora: 6, fuerza: 0 },
    { hora: 14, fuerza: 1 },
  ],
} as const;

const { aCoordenada } = crearProyeccion([0, 0]);
const ciudad: Ciudad = {
  id: 'prueba',
  nombre: 'Prueba',
  origen: [0, 0],
  estilo: {
    pisosPorDefecto: 1,
    alturaPiso: 3,
    colores: {
      cielo: 0,
      suelo: 0,
      via: 0,
      muro: 0,
      techo: 0,
      carpinteria: 0,
      hierro: 0,
      piedra: 0,
    },
  },
  edificios: [
    {
      id: 'casa',
      contorno: [
        [0, 0],
        [10, 0],
        [10, 8],
        [0, 8],
      ].map(([x = 0, z = 0]) => aCoordenada({ x, z })),
      fachada: {
        techo: 'plano',
        frentes: [
          {
            mira: 'sur',
            pisos: [],
            detalles: [
              {
                tipo: 'adorno',
                en: [0],
                base: 1,
                piezas: [
                  {
                    forma: 'lamina',
                    filas: [
                      [
                        [0, 1, 1],
                        [1, 1, 1],
                      ],
                      [
                        [0, 0, 1],
                        [1, 0, 1],
                      ],
                    ],
                    alViento: true,
                    color: 0,
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  ],
  vias: [],
  especies: { pino: { porte: 'columnar', colores: { tronco: 0, hojas: [0, 0] } } },
  arboles: [
    {
      id: 'uno',
      especie: 'pino',
      en: [0, 0],
      altura: 9,
      radioCopa: 2,
      alturaLibre: 1,
      radioTronco: 0.2,
    },
  ],
  creditos: [],
};

test('sopla hacia donde dice la ciudad y con «reducir movimiento» no empuja', () => {
  const brisa = crearBrisa(viento);
  const { empuje, vuelta } = brisa.uniformes;
  expect(brisa.soplar(1, 14, false)).toBe(true);
  expect(empuje.value.x).toBeCloseTo(1);
  expect(empuje.value.y).toBeCloseTo(0);
  expect(vuelta.value).toBeGreaterThan(0);
  expect(brisa.soplar(1, 6, false)).toBe(false);
  expect(brisa.soplar(1, 14, true)).toBe(false);
  expect(empuje.value.length()).toBe(0);
  expect(crearBrisa(undefined).soplar(1, 14, false)).toBe(false);
});

test('los materiales de Three.js todavía traen las partes donde entra el viento', () => {
  const brisa = crearBrisa(viento);
  const proyeccion = crearProyeccion(ciudad.origen);
  const enPlano = { partes: [], alturaEn: () => 0, terrenoEn: () => 0 };
  const [arbol] = crearArboles(ciudad, enPlano, proyeccion, false, brisa).children;
  const telas = crearTelas(ciudad, proyeccion, brisa, SIN_DESNIVEL);
  if (!(arbol instanceof Mesh) || !telas) throw new Error('Faltan el árbol o la bandera');
  for (const { material } of [arbol, telas.malla]) {
    const { vertexShader, fragmentShader } = ShaderLib.lambert;
    const programa = { vertexShader, fragmentShader, uniforms: {} };
    const uno = material as Material;
    uno.onBeforeCompile(programa as Parameters<typeof uno.onBeforeCompile>[0], {} as WebGLRenderer);
    expect(programa.vertexShader).toContain('onda(');
    expect(programa.uniforms).toHaveProperty('empuje', brisa.uniformes.empuje);
    // Con una parte de vuelta, todo saltaría al empezar la siguiente.
    const veces = [...programa.vertexShader.matchAll(/onda\(([\d.]+),/g)].map(([, n]) => Number(n));
    expect(veces.length).toBeGreaterThan(2);
    expect(veces.every(Number.isInteger)).toBe(true);
  }
});

test('una ciudad sin banderas no dibuja nada de más', () => {
  const sin = { ...ciudad, edificios: [] };
  expect(
    crearTelas(sin, crearProyeccion([0, 0]), crearBrisa(viento), SIN_DESNIVEL),
  ).toBeUndefined();
});

test('solo cuenta lo que está cerca y dentro de la vista', () => {
  const camara = new PerspectiveCamera(60, 1, 0.1, 1000);
  const hay = (z: number) => crearCercania([new Sphere(new Vector3(0, 0, z), 3)])(camara);
  expect(hay(-20)).toBe(true);
  expect(hay(20)).toBe(false);
  expect(hay(-80)).toBe(false);
});
