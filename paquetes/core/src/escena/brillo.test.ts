import {
  BufferAttribute,
  BufferGeometry,
  MeshLambertMaterial,
  ShaderLib,
  type WebGLRenderer,
} from 'three';
import { expect, test } from 'vitest';
import { darBrillo, ponerBrillo } from './brillo.ts';

test('cada vértice lleva su brillo', () => {
  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new BufferAttribute(new Float32Array(9), 3));
  ponerBrillo(geometria, 0.5);
  expect([...geometria.getAttribute('brillo').array]).toEqual([0.5, 0.5, 0.5]);
});

test('el color sale de la niebla, que sigue la hora, y no comparte programa con uno mate', () => {
  const [mate, brillante] = [new MeshLambertMaterial(), new MeshLambertMaterial()];
  darBrillo(brillante);
  expect(brillante.customProgramCacheKey()).not.toBe(mate.customProgramCacheKey());
  const { vertexShader, fragmentShader } = ShaderLib.lambert;
  const programa = { vertexShader, fragmentShader, uniforms: {} };
  brillante.onBeforeCompile(
    programa as Parameters<typeof brillante.onBeforeCompile>[0],
    {} as WebGLRenderer,
  );
  expect(programa.vertexShader).toContain('attribute float brillo');
  expect(programa.fragmentShader).toContain('fogColor * 2.2');
  // Sin texturas ni datos nuevos.
  expect(programa.uniforms).toEqual({});
});
