import { BufferGeometry, MeshLambertMaterial, ShaderLib, type WebGLRenderer } from 'three';
import { expect, test } from 'vitest';
import { envejecer } from './muros.ts';

const desgaste = { color: 0xe0d3bf, alto: 1.35, fuerza: 1 };

test('el material de Three.js todavía trae las partes donde entra el desgaste', () => {
  const material = new MeshLambertMaterial();
  envejecer(new BufferGeometry(), material, { largo: [0], alto: [0], parte: [1] }, desgaste);
  const { vertexShader, fragmentShader } = ShaderLib.lambert;
  const programa = { vertexShader, fragmentShader, uniforms: {} };
  const compilar = () =>
    material.onBeforeCompile(
      programa as Parameters<typeof material.onBeforeCompile>[0],
      {} as WebGLRenderer,
    );
  expect(compilar).not.toThrow();
  expect(programa.fragmentShader).toContain('humedad');
  expect(() => {
    programa.fragmentShader = '';
    compilar();
  }).toThrow('Three.js');
});
