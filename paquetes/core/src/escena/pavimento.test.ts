import { MeshLambertMaterial, ShaderLib, type WebGLRenderer } from 'three';
import { expect, test } from 'vitest';
import { gastarPavimento } from './pavimento.ts';
import { pintarPisos } from './pisos.ts';

test('el desgaste entra antes que la pintura, y el programa no se confunde con el de los andenes', async () => {
  const [andenes, calzada] = [new MeshLambertMaterial(), new MeshLambertMaterial()];
  const cesped = { tipo: 'cesped', tierra: 0x776655, calvas: 0.1 } as const;
  await pintarPisos([andenes, calzada], [cesped], async () => {});
  gastarPavimento(calzada);
  const { vertexShader, fragmentShader } = ShaderLib.lambert;
  const programa = { vertexShader, fragmentShader, uniforms: {} };
  calzada.onBeforeCompile(
    programa as Parameters<typeof calzada.onBeforeCompile>[0],
    {} as WebGLRenderer,
  );
  const [desgaste, pintura] = ['enLaCuadra', 'pintado'].map((parte) =>
    programa.fragmentShader.indexOf(parte),
  );
  expect(desgaste).toBeGreaterThan(0);
  expect(pintura).toBeGreaterThan(desgaste ?? 0);
  expect(calzada.customProgramCacheKey()).not.toBe(andenes.customProgramCacheKey());
});
