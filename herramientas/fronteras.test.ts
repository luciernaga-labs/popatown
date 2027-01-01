import { globSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { describe, expect, test } from 'vitest';

const RAIZ = resolve(import.meta.dirname, '..');

/** Qué paquetes propios puede importar cada uno. */
const PERMITIDOS: Readonly<Record<string, readonly string[]>> = {
  'paquetes/core': [],
  'paquetes/popayan': ['@popatown/core'],
  'apps/juego': ['@popatown/core', '@popatown/popayan'],
};

/** Qué carpetas del core puede importar cada una. `escena` puede importarlas todas, menos `audio`. */
const CAPAS: Readonly<Record<string, readonly string[]>> = {
  ciudad: [],
  mapa: ['ciudad'],
  malla: ['mapa'],
  edificio: ['ciudad', 'mapa', 'malla', 'objetos'],
  estimadas: ['ciudad', 'mapa', 'malla', 'azar', 'edificio', 'objetos'],
  suelo: ['ciudad', 'mapa', 'malla', 'azar'],
  lugares: ['ciudad', 'mapa', 'malla'],
  luz: ['ciudad', 'azar'],
  calendario: ['ciudad'],
  afluencia: ['ciudad', 'calendario'],
  alumbrado: ['ciudad', 'mapa', 'malla', 'azar', 'edificio', 'objetos', 'suelo'],
  tiempo: [],
  viento: ['ciudad', 'luz'],
  humo: ['ciudad', 'mapa', 'azar', 'suelo'],
  livianas: ['ciudad', 'mapa', 'azar', 'suelo', 'choques'],
  sonido: ['ciudad', 'afluencia', 'mapa', 'azar', 'luz', 'tiempo', 'viento'],
  audio: ['ciudad', 'sonido'],
  camara: ['mapa', 'choques', 'mundo'],
  mandos: [],
  azar: [],
  objetos: ['ciudad', 'mapa', 'malla', 'azar'],
  gente: ['ciudad', 'mapa', 'malla', 'azar', 'suelo', 'objetos', 'afluencia'],
  animales: ['ciudad', 'mapa', 'malla', 'azar', 'suelo', 'gente', 'choques'],
  negocios: ['ciudad', 'mapa', 'edificio', 'tiempo'],
  choques: ['ciudad', 'mapa', 'malla', 'edificio', 'objetos', 'suelo', 'gente', 'negocios'],
  transito: ['ciudad', 'mapa', 'azar', 'choques'],
  mundo: [
    ...['ciudad', 'mapa', 'choques', 'luz', 'calendario', 'afluencia'],
    ...['animales', 'negocios', 'tiempo', 'transito'],
  ],
  pruebas: ['ciudad', 'mapa'],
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

  test('solo publica lo que alguien usa afuera, y el contrato de la ciudad', () => {
    const nombresEn = (codigo: string, patron: RegExp) =>
      [...codigo.matchAll(patron)].flatMap(([, lista = '']) =>
        lista.split(',').flatMap((nombre) => nombre.trim().replace(/^type /, '') || []),
      );
    const publica = archivos.find(
      ({ ruta }) => ruta === join('paquetes', 'core', 'src', 'index.ts'),
    );
    const publicados = nombresEn(
      publica?.codigo ?? '',
      /export (?:type )?\{([^}]*)\} from '(?!\.\/ciudad\/contrato\.ts)/g,
    ).map((nombre) => nombre.split(' as ').at(-1));
    const usados = new Set(
      ['paquetes/popayan', 'apps/juego', 'herramientas']
        .flatMap(leerCodigo)
        .flatMap(({ codigo }) =>
          nombresEn(codigo, /(?:import|export) (?:type )?\{([^}]*)\} from '@popatown\/core'/g).map(
            (nombre) => nombre.split(' as ')[0],
          ),
        ),
    );
    expect(publicados.length).toBeGreaterThan(50);
    expect(publicados.filter((nombre) => !usados.has(nombre ?? ''))).toEqual([]);
  });

  test('cada carpeta solo importa las que tiene debajo', () => {
    const carpetaDe = (ruta: string) =>
      relative(resolve(RAIZ, 'paquetes/core/src'), ruta).split(sep)[0] ?? '';
    const carpetas = archivos
      .filter(({ ruta }) => dirname(ruta) !== join('paquetes', 'core', 'src'))
      .map(({ ruta }) => carpetaDe(resolve(RAIZ, ruta)));
    expect([...new Set(carpetas)].sort()).toEqual([...Object.keys(CAPAS), 'escena'].sort());

    const cruces = archivos
      .filter(({ ruta }) => !ruta.endsWith('.test.ts'))
      .flatMap(({ ruta, codigo }) => {
        const suya = carpetaDe(resolve(RAIZ, ruta));
        const permitidas = CAPAS[suya];
        if (!permitidas) return [];
        return leerImportaciones(codigo)
          .filter((de) => de.startsWith('../'))
          .filter(
            (de) => ![suya, ...permitidas].includes(carpetaDe(resolve(RAIZ, dirname(ruta), de))),
          )
          .map((de) => `${ruta} importa ${de}`);
      });
    expect(cruces).toEqual([]);
  });

  test('la escena no carga el audio, que llega después', () => {
    const cargan = archivos.filter(
      ({ ruta, codigo }) =>
        ruta.includes(`${sep}escena${sep}`) &&
        leerImportaciones(codigo).some((de) => de.startsWith('../audio/')),
    );
    expect(cargan.map(({ ruta }) => ruta)).toEqual([]);
  });

  test('solo las pruebas usan la ciudad de prueba', () => {
    const usan = archivos.filter(
      ({ ruta, codigo }) =>
        !ruta.endsWith('.test.ts') &&
        leerImportaciones(codigo).some((de) => /(^|\/)pruebas\//.test(de)),
    );
    expect(usan.map(({ ruta }) => ruta)).toEqual([]);
  });

  test('solo la escena hace pausas', () => {
    const conPausas = archivos.filter(
      ({ ruta, codigo }) =>
        !ruta.includes(`${sep}escena${sep}`) && /\b(async|await)\b/.test(codigo),
    );
    expect(conPausas.map(({ ruta }) => ruta)).toEqual([]);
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
