import { globSync, readFileSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { describe, expect, test } from 'vitest';

const RAIZ = resolve(import.meta.dirname, '..');

/** Qué paquetes propios puede importar cada uno. */
const PERMITIDOS: Readonly<Record<string, readonly string[]>> = {
  'paquetes/core': [],
  'paquetes/popayan': ['@popatown/core'],
  'apps/juego': ['@popatown/core', '@popatown/popayan'],
};

const leerCodigo = (carpeta: string) =>
  globSync(`${carpeta}/**/*.ts`, { cwd: RAIZ, exclude: ['**/node_modules/**', '**/dist/**'] }).map(
    (ruta) => ({ ruta, codigo: readFileSync(resolve(RAIZ, ruta), 'utf8') }),
  );

const leerImportaciones = (codigo: string) =>
  [...codigo.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"]([^'"]+)['"]/g)].map(([, de = '']) => de);

test('cada paquete tiene sus fronteras definidas', () => {
  const paquetes = globSync('{apps,paquetes}/*/package.json', { cwd: RAIZ }).map(dirname);
  expect(paquetes.sort()).toEqual(Object.keys(PERMITIDOS).sort());
});

describe.each(Object.entries(PERMITIDOS))('%s', (carpeta, permitidos) => {
  test('solo importa lo que le corresponde', () => {
    const cruces = leerCodigo(carpeta).flatMap(({ ruta, codigo }) =>
      leerImportaciones(codigo)
        .filter((de) => {
          if (de.startsWith('.')) {
            const destino = resolve(RAIZ, dirname(ruta), de);
            return !destino.startsWith(resolve(RAIZ, carpeta) + sep);
          }
          if (!de.startsWith('@popatown/')) return false;
          return !permitidos.some((nombre) => de === nombre || de.startsWith(`${nombre}/`));
        })
        .map((de) => `${ruta} importa ${de}`),
    );
    expect(cruces).toEqual([]);
  });
});

describe('core', () => {
  const archivos = leerCodigo('paquetes/core');

  test('no menciona a Popayán', () => {
    const menciones = archivos.filter(({ codigo }) => /popay[aá]n/i.test(codigo));
    expect(menciones.map(({ ruta }) => ruta)).toEqual([]);
  });

  test('la lógica pura no usa Three.js ni la escena', () => {
    const impuros = archivos.filter(
      ({ ruta, codigo }) =>
        !ruta.includes(`${sep}escena${sep}`) &&
        leerImportaciones(codigo).some((de) => /^three(\/|$)|(^|\/)escena(\/|$)/.test(de)),
    );
    expect(impuros.map(({ ruta }) => ruta)).toEqual([]);
  });
});
