import { describe, expect, test } from 'vitest';
import type { Edificio, Estilo, Fachada } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import { type Anillo, giro } from '../malla/poligonos.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { ponerEdificio } from './edificio.ts';
import { frentesDe, partir, tramoDe } from './partes.ts';

const TEJA = 0x000005;
const estilo: Estilo = {
  pisosPorDefecto: 2,
  alturaPiso: 4,
  colores: {
    cielo: 0,
    suelo: 0,
    via: 0,
    muro: 0x000001,
    techo: TEJA,
    carpinteria: 0,
    hierro: 0,
    piedra: 0,
  },
};
const proyeccion = crearProyeccion([0, 0]);
/** Un rectángulo en metros: x hacia el oriente y z hacia el sur. */
const caja = (x0: number, z0: number, x1: number, z1: number) =>
  [
    { x: x0, z: z0 },
    { x: x1, z: z0 },
    { x: x1, z: z1 },
    { x: x0, z: z1 },
  ].map(proyeccion.aCoordenada);

const casa = (fachada: Fachada, patio = false): Edificio => ({
  id: 'casa',
  contorno: caja(0, 0, 30, 20),
  ...(patio && { patios: [caja(12, 8, 18, 12)] }),
  altura: 8,
  fachada,
});
const frentes = [{ mira: 'norte', pisos: [{ vano: 'puerta', cantidad: 2 }] }] as const;
const torre = { contorno: caja(0, 0, 8, 20), altura: 14, techo: 'plano', frentes } as const;
const conTorre = casa({ techo: 'teja', frentes, cuerpos: [torre] });

const area = (anillos: readonly Anillo[]) =>
  anillos.reduce((suma, anillo) => suma + giro(anillo) / 2, 0);

function dibujar(edificio: Edificio) {
  const malla = new Malla();
  ponerEdificio(malla, edificio, estilo, proyeccion);
  expect([...malla.posiciones, ...malla.normales].every(Number.isFinite)).toBe(true);
  return Array.from({ length: malla.posiciones.length / 3 }, (_, i) => ({
    x: malla.posiciones[i * 3] ?? 0,
    y: malla.posiciones[i * 3 + 1] ?? 0,
    z: malla.posiciones[i * 3 + 2] ?? 0,
    color: Math.round((malla.colores[i * 3 + 2] ?? 0) * 255),
  }));
}

test('un cuerpo que no cae justo sobre el borde no deja un alero suelto por delante', () => {
  // Faltan 7 mm para llegar a la calle del sur.
  const baja = { contorno: caja(10, 12, 30, 19.993), altura: 4.5, techo: 'teja', frentes } as const;
  const vertices = dibujar(casa({ techo: 'teja', frentes, cuerpos: [baja] }));
  // Más arriba que la teja de la casa baja y lejos del alero de la alta.
  const sueltos = vertices.filter(({ x, y, z }) => x > 12 && z > 14 && y > 7);
  expect(sueltos).toEqual([]);
});

test('un frente va en el muro más largo, o en el que diga', () => {
  const enEle: Edificio = {
    ...casa({ techo: 'teja', frentes }),
    contorno: [
      [0, 0],
      [20, 0],
      [20, 5],
      [30, 5],
      [30, 20],
      [0, 20],
    ].map(([x = 0, z = 0]) => proyeccion.aCoordenada({ x, z })),
  };
  const [parte] = partir(enEle, estilo, proyeccion);
  if (!parte) throw new Error('No hay parte');
  const largo = (muro?: number) =>
    tramoDe(parte, { mira: 'norte', pisos: [], ...(muro !== undefined && { muro }) })?.largo;
  expect(largo()).toBeCloseTo(20, 1);
  expect(largo(0)).toBeCloseTo(20, 1);
  expect(largo(1)).toBeCloseTo(10, 1);
  expect(largo(2)).toBeUndefined();
});

describe('cuerpos', () => {
  test('lo que nace del piso ocupa el lugar del edificio, sin perder ni repetir área', () => {
    const [resto, cuerpo] = partir(conTorre, estilo, proyeccion);
    expect(area(resto?.anillos ?? [])).toBeCloseTo(22 * 20, 0);
    expect(area(cuerpo?.anillos ?? [])).toBeCloseTo(8 * 20, 0);
  });

  test('lo montado no le quita nada al edificio', () => {
    const encima = { ...torre, desde: 8 };
    const [entero] = partir(
      casa({ techo: 'plano', frentes, cuerpos: [encima] }),
      estilo,
      proyeccion,
    );
    expect(area(entero?.anillos ?? [])).toBeCloseTo(600, 0);
  });

  test('un muro que nació al cortar no es un frente', () => {
    const [resto, cuerpo] = partir(conTorre, estilo, proyeccion);
    if (!resto || !cuerpo) throw new Error('Faltan partes');
    expect(frentesDe(resto, 'occidente')).toEqual([]);
    expect(frentesDe(cuerpo, 'oriente')).toEqual([]);
    expect(frentesDe(resto, 'norte').map(({ largo }) => Math.round(largo))).toEqual([22]);
  });

  test('la teja no entra a la torre', () => {
    const adentro = dibujar(conTorre).filter(
      ({ x, z, color }) => color === TEJA && x < 7.9 && z > 0.1 && z < 19.9,
    );
    expect(adentro).toEqual([]);
  });
});

describe('antepecho', () => {
  const puntos = dibujar(casa({ techo: 'teja', antepecho: 1, frentes }, true));
  const teja = puntos.filter(({ color }) => color === TEJA);

  test('esconde la teja y le quita el alero de la calle', () => {
    expect(Math.max(...puntos.map(({ y }) => y))).toBeCloseTo(9);
    expect(Math.max(...teja.map(({ y }) => y))).toBeLessThanOrEqual(8 + 1e-6);
    expect(Math.min(...teja.map(({ x }) => x))).toBeCloseTo(0.3);
    expect(Math.max(...teja.map(({ x }) => x))).toBeCloseTo(29.7);
  });

  test('el patio conserva su alero', () => {
    const enElPatio = teja.filter(({ x, z }) => x > 12.1 && x < 17.9 && z > 8.1 && z < 11.9);
    expect(enElPatio.length).toBeGreaterThan(0);
  });
});
