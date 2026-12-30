import { BufferGeometry, MeshLambertMaterial, ShaderLib, type WebGLRenderer } from 'three';
import { expect, test } from 'vitest';
import { pintarPisos } from './pisos.ts';

test('el material de Three.js todavía trae las partes donde entra el dibujo del piso', async () => {
  const material = new MeshLambertMaterial();
  const geometria = new BufferGeometry();
  const cesped = { tipo: 'cesped', tierra: 0x776655, calvas: 0.1 } as const;
  await pintarPisos(geometria, material, [0, 0, 0], [cesped], async () => {});
  expect(geometria.getAttribute('piso').count).toBe(1);
  const { vertexShader, fragmentShader } = ShaderLib.lambert;
  const programa = { vertexShader, fragmentShader, uniforms: {} };
  material.onBeforeCompile(
    programa as Parameters<typeof material.onBeforeCompile>[0],
    {} as WebGLRenderer,
  );
  expect(programa.vertexShader).toContain('vPiso');
  expect(programa.fragmentShader).toContain('sampler2DArray dibujos');
});
