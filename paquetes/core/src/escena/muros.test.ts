import { MeshLambertMaterial, ShaderLib, type WebGLRenderer } from 'three';
import { expect, test } from 'vitest';
import { crearHojas } from './hojas.ts';
import { envejecer } from './muros.ts';

const desgaste = { color: 0xe0d3bf, alto: 1.35, fuerza: 1 };

test('el material de Three.js todavía trae las partes donde entra el desgaste', () => {
  const material = new MeshLambertMaterial();
  envejecer(material, desgaste);
  const { vertexShader, fragmentShader } = ShaderLib.lambert;
  const programa = { vertexShader, fragmentShader, uniforms: {} };
  const compilar = () =>
    material.onBeforeCompile(
      programa as Parameters<typeof material.onBeforeCompile>[0],
      {} as WebGLRenderer,
    );
  expect(compilar).not.toThrow();
  expect(programa.fragmentShader).toContain('humedad');
  // El vidrio llega con la parte en negativo: refleja, y no se gasta.
  expect(programa.fragmentShader).toContain('float brilla = -vMuro.z;');
  expect(programa.fragmentShader).toContain('if (brilla > 0.0)');
  expect(programa.fragmentShader).not.toContain('sampler2DArray');
  expect(programa.fragmentShader).toContain('max(vMuro.z, 0.0) * fuerza');
  expect(() => {
    programa.fragmentShader = '';
    compilar();
  }).toThrow('Three.js');
});

test('con hojas, lee el dibujo solo donde lo hay y se pinta una sola vez', async () => {
  const lisa = { ancho: 1, alto: 2, otro: 0x3b464f, refleja: 0.4, piezas: [] };
  const hojas = crearHojas([lisa, lisa]);
  const material = new MeshLambertMaterial();
  envejecer(material, desgaste, hojas);
  const programa = {
    vertexShader: ShaderLib.lambert.vertexShader,
    fragmentShader: ShaderLib.lambert.fragmentShader,
    uniforms: {},
  };
  material.onBeforeCompile(
    programa as Parameters<typeof material.onBeforeCompile>[0],
    {} as WebGLRenderer,
  );
  expect(programa.fragmentShader).toContain('uniform highp sampler2DArray hojas');
  expect(programa.fragmentShader).toContain('if (vMuro.z < -1.5)');
  expect(programa.uniforms).toHaveProperty('hojas', hojas.uniformes.hojas);

  let pausas = 0;
  const ceder = async () => {
    pausas++;
  };
  await hojas.pintar(ceder);
  await hojas.pintar(ceder);
  expect(pausas).toBe(2);
});
