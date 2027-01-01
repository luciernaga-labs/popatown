import {
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  ShaderLib,
  type WebGLRenderer,
} from 'three';
import { expect, test } from 'vitest';
import { SIN_DESNIVEL } from '../edificio/apoyo.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { crearCiudad, SIN_LUZ } from '../pruebas/ciudad.ts';
import { crearLucesDeNoche, materialesConLuz } from './alumbrado.ts';

const horario = { prende: 18, apaga: 6, demora: 0 };
const ciudad = crearCiudad({
  luz: {
    ...SIN_LUZ,
    alumbrado: {
      grupos: { calle: { color: 0xffffff, intensidad: 1, horario, alturas: [-1, 0, 4, 8] } },
      focos: [
        { id: 'uno', en: [0, 0], grupo: 'calle', radio: 5, lampara: { altura: 4, radio: 0.2 } },
      ],
    },
  },
});
const enPlano = { alturaEn: () => 0, terrenoEn: () => 0 };
const crear = () => {
  const proyeccion = crearProyeccion(ciudad.origen);
  const luces = crearLucesDeNoche(ciudad, enPlano, proyeccion, SIN_DESNIVEL);
  if (!luces) throw new Error('La ciudad de prueba tiene alumbrado.');
  return luces;
};

test('se suma a otro cambio del material sin compartir su programa', () => {
  const luces = crear();
  const [solo, conMas] = [new MeshLambertMaterial(), new MeshLambertMaterial()];
  conMas.onBeforeCompile = (programa) => {
    programa.fragmentShader += '// lo de antes';
  };
  luces.alumbrar(solo);
  luces.alumbrar(conMas);
  expect(solo.customProgramCacheKey()).not.toBe(conMas.customProgramCacheKey());

  const { vertexShader, fragmentShader } = ShaderLib.lambert;
  const programa = { vertexShader, fragmentShader, uniforms: {} };
  conMas.onBeforeCompile(
    programa as Parameters<typeof conMas.onBeforeCompile>[0],
    {} as WebGLRenderer,
  );
  expect(programa.fragmentShader).toContain('mapaDeLuz');
  expect(programa.fragmentShader).toContain('lo de antes');
  expect(programa.uniforms).toHaveProperty('nivelDeLuz');
});

test('reúne una sola vez cada material que recibe luz', () => {
  const [hojas, gente, mancha] = [
    new MeshLambertMaterial(),
    new MeshLambertMaterial(),
    new MeshBasicMaterial(),
  ];
  const bosque = new Group().add(new Mesh(undefined, hojas), new Mesh(undefined, hojas));
  const todos = materialesConLuz([bosque, new Mesh(undefined, [gente, mancha])]);
  expect([...todos]).toEqual([hojas, gente]);
});

test('de día no dibuja nada, salvo en el primer cuadro para armar los programas', () => {
  const luces = crear();
  const seVen = () => luces.grupo.children.map(({ visible }) => visible);
  luces.poner(9);
  expect(seVen()).toEqual([true, true]);
  luces.poner(9);
  expect(seVen()).toEqual([false, false]);
  luces.poner(20);
  expect(seVen()).toEqual([true, false]);
  luces.poner(9);
  expect(seVen()).toEqual([false, false]);
});
