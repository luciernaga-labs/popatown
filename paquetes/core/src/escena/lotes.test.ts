import { DoubleSide, ShaderLib, type WebGLRenderer } from 'three';
import { expect, test } from 'vitest';
import { crearMaterialDeLote } from './lotes.ts';

const armar = (material: ReturnType<typeof crearMaterialDeLote>) => {
  const { vertexShader, fragmentShader } = ShaderLib.lambert;
  const programa = { vertexShader, fragmentShader, uniforms: {} };
  material.onBeforeCompile(
    programa as Parameters<typeof material.onBeforeCompile>[0],
    {} as WebGLRenderer,
  );
  return programa;
};

test('objetos, animales y carros usan el mismo programa y solo cambian sus datos', () => {
  const [animal, objeto, carro] = [
    crearMaterialDeLote(),
    crearMaterialDeLote({ nieblaPorTamano: true }),
    crearMaterialDeLote({ seAviva: true }),
  ];
  expect(objeto.customProgramCacheKey()).toBe(animal.customProgramCacheKey());
  expect(carro.customProgramCacheKey()).toBe(animal.customProgramCacheKey());
  const [deAnimal, deObjeto, deCarro] = [animal, objeto, carro].map(armar);
  expect(deObjeto?.vertexShader).toBe(deAnimal?.vertexShader);
  expect(deCarro?.fragmentShader).toBe(deAnimal?.fragmentShader);
  expect(deAnimal?.uniforms).toEqual({ seAviva: { value: 0 }, nieblaPorTamano: { value: 0 } });
  expect(deObjeto?.uniforms).toEqual({ seAviva: { value: 0 }, nieblaPorTamano: { value: 1 } });
  expect(deCarro?.uniforms).toEqual({ seAviva: { value: 1 }, nieblaPorTamano: { value: 0 } });
});

test('en el revés de una hoja, la normal se voltea para la sombra, pero después de los faroles', () => {
  const hoja = crearMaterialDeLote({ nieblaPorTamano: true, porLosDosLados: true });
  expect(hoja.side).toBe(DoubleSide);
  expect(hoja.defines).toHaveProperty('CON_REVES');
  expect(crearMaterialDeLote().defines ?? {}).not.toHaveProperty('CON_REVES');
  const { vertexShader } = armar(hoja);
  const volteo = vertexShader.indexOf('transformedNormal = -transformedNormal');
  // Los faroles calculan los dos lados en `project_vertex`: si llegara volteada, los cambiarían.
  expect(volteo).toBeGreaterThan(vertexShader.indexOf('#include <project_vertex>'));
  expect(volteo).toBeLessThan(vertexShader.indexOf('#include <shadowmap_vertex>'));
});
