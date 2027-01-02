import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { aligerarNucleo, aligerarThree, leerTrozos, loQueFalta, losQueSeUsan } from './three.ts';

const desdeCore = createRequire(new URL('../../../paquetes/core/package.json', import.meta.url));
const leer = (archivo: string) =>
  readFileSync(join(dirname(desdeCore.resolve('three')), archivo), 'utf8');
const original = leer('three.module.js');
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

  test('de las partes que no se usan queda lo mínimo, y fuera de ellas no cambia nada', () => {
    const declaraciones = (codigo: string) =>
      new Map(
        codigo
          .replace(/^(?:var|const) ([\w$]+) = "(?:[^"\\]|\\.)*";$/gm, '$1')
          .replace(/^const DATA = new Uint16Array\([^)]*\);$/m, '')
          .split(/^(?=(?:class|function) )/m)
          .map((parte) => [/^\w+ (\w+)/.exec(parte)?.[1] ?? '', parte]),
      );
    const [de, a] = [declaraciones(original), declaraciones(liviano)];
    const cambian = [...de].filter(([nombre, parte]) => a.get(nombre) !== parte);
    expect(a.size).toBe(de.size);
    expect(cambian.map(([nombre]) => nombre).sort()).toEqual([
      ...['BackgroundBlurGenerator', 'WebGLEnvironments', 'WebGLOutput', 'WebGLUniformsGroups'],
      'WebXRManager',
    ]);
  });

  test('del otro archivo solo se va lo que se les agrega por fuera a clases que no se usan', () => {
    const nucleo = leer('three.core.js');
    const queda = aligerarNucleo(nucleo);
    expect(queda).not.toMatch(/^\w*KeyframeTrack\.|^PropertyBinding\.|^Loader\./m);
    expect(queda).toContain('Object3D.DEFAULT_UP =');
    expect(nucleo.length - queda.length).toBeLessThan(5000);
  });

  test('avisa si Three.js cambió por dentro', () => {
    expect(() => aligerarThree('const otra = 1;')).toThrow('Three.js cambió');
    expect(() => aligerarThree(original.replace('class WebXRManager', 'class Otra'))).toThrow(
      'no trae WebXRManager',
    );
    expect(() => aligerarNucleo('const otra = 1;')).toThrow('Three.js cambió');
  });
});

describe('loQueFalta', () => {
  test.each([
    ['new MeshStandardMaterial()', 'MeshStandardMaterial'],
    ['new PointsMaterial()', 'PointsMaterial'],
    ['ShaderLib.phong.vertexShader', 'phong'],
    ['"#include <lights_physical_pars_fragment>"', 'lights_physical_pars_fragment'],
    ['mundo.environment = cielo', '.environment'],
    ['pintor.xr.enabled = true', '.xr'],
    ['new TextureLoader()', 'TextureLoader'],
  ])('%s', (codigo, falta) => {
    expect(loQueFalta(codigo, hay)).toBe(falta);
  });

  test('lo que el juego usa hoy está completo', () => {
    const codigo =
      'new MeshLambertMaterial(); new ShaderMaterial(); ShaderLib.lambert; "#include <normal_fragment_begin>"';
    expect(loQueFalta(codigo, hay)).toBeUndefined();
  });
});
