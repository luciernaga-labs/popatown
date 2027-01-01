import { MeshLambertMaterial, ShaderLib, type Vector4, type WebGLRenderer } from 'three';
import { expect, test } from 'vitest';
import { crearPisos } from './pisos.ts';

test('el material de Three.js todavía trae las partes donde entra el dibujo del piso', () => {
  const material = new MeshLambertMaterial();
  const cesped = { tipo: 'cesped', tierra: 0x776655, calvas: 0.1 } as const;
  crearPisos([cesped])?.vestir(material);
  const { vertexShader, fragmentShader } = ShaderLib.lambert;
  const programa = { vertexShader, fragmentShader, uniforms: {} };
  material.onBeforeCompile(
    programa as Parameters<typeof material.onBeforeCompile>[0],
    {} as WebGLRenderer,
  );
  expect(programa.vertexShader).toContain('vPiso');
  expect(programa.fragmentShader).toContain('sampler2DArray dibujos');
});

test('pinta primero los dibujos que se ven y después solo los que faltan', async () => {
  const material = new MeshLambertMaterial();
  const cesped = (tierra: number) => ({ tipo: 'cesped', tierra, calvas: 0.1 }) as const;
  const pisos = crearPisos([cesped(1), cesped(2), cesped(3)]);
  pisos?.vestir(material);
  const { vertexShader, fragmentShader } = ShaderLib.lambert;
  const programa = { vertexShader, fragmentShader, uniforms: {} };
  material.onBeforeCompile(
    programa as Parameters<typeof material.onBeforeCompile>[0],
    {} as WebGLRenderer,
  );
  // El material ya está vestido: lo que se pinte después le llega por los mismos datos.
  const { medidas } = programa.uniforms as { medidas: { value: readonly Vector4[] } };
  const pintados = () => medidas.value.map(({ x }) => x > 0);
  const partes: number[] = [];
  const ceder = async (parte: number) => {
    partes.push(parte);
  };
  await pisos?.pintar(ceder, new Set([-1, 1]));
  expect(pintados()).toEqual([false, true, false]);
  expect(partes).toEqual([1]);
  await pisos?.pintar(ceder);
  expect(pintados()).toEqual([true, true, true]);
  expect(partes).toEqual([1, 0.5, 1]);
});

test('sin dibujos no hay nada que vestir', () => {
  expect(crearPisos([])).toBeUndefined();
});
