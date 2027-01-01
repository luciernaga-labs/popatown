import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { aligerarThree, leerTrozos, loQueFalta, losQueSeUsan } from './three.ts';

const desdeCore = createRequire(new URL('../../../paquetes/core/package.json', import.meta.url));
const original = readFileSync(join(dirname(desdeCore.resolve('three')), 'three.module.js'), 'utf8');
const antes = leerTrozos(original);
const hay = losQueSeUsan(original);

describe('Three.js sin lo que sobra', () => {
  const liviano = aligerarThree(original);
  const despues = leerTrozos(liviano);

  test('los trozos que se usan quedan idénticos, y los demás se quejan si alguien los pide', () => {
    for (const [nombre, texto] of antes) {
      if (hay.has(nombre)) expect(despues.get(nombre), nombre).toBe(texto);
      else expect(despues.get(nombre), nombre).toMatch(/^#error/);
    }
    expect(hay).toContain('lights_lambert_pars_fragment');
    expect(hay).not.toContain('lights_physical_pars_fragment');
  });

  test('conserva los que Three.js mete en todos los programas sin decirlo en ellos', () => {
    expect(hay).toContain('tonemapping_pars_fragment');
    expect(hay).toContain('colorspace_pars_fragment');
  });

  test('fuera de esos textos y de la tabla del material físico no cambia nada', () => {
    const sinTextos = (codigo: string) =>
      codigo
        .replace(/^(?:var|const) ([\w$]+) = "(?:[^"\\]|\\.)*";$/gm, '$1')
        .replace(/^const DATA = new Uint16Array\([^)]*\);$/m, '');
    expect(sinTextos(liviano)).toBe(sinTextos(original));
  });

  test('avisa si Three.js cambió por dentro', () => {
    expect(() => aligerarThree('const otra = 1;')).toThrow('Three.js cambió');
  });
});

describe('loQueFalta', () => {
  test.each([
    ['new MeshStandardMaterial()', 'MeshStandardMaterial'],
    ['new PointsMaterial()', 'PointsMaterial'],
    ['ShaderLib.phong.vertexShader', 'phong'],
    ['"#include <lights_physical_pars_fragment>"', 'lights_physical_pars_fragment'],
    ['mundo.environment = cielo', '.environment'],
  ])('%s', (codigo, falta) => {
    expect(loQueFalta(codigo, hay)).toBe(falta);
  });

  test('lo que el juego usa hoy está completo', () => {
    const codigo =
      'new MeshLambertMaterial(); new ShaderMaterial(); ShaderLib.lambert; "#include <normal_fragment_begin>"';
    expect(loQueFalta(codigo, hay)).toBeUndefined();
  });
});
