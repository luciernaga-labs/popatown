import { describe, expect, test } from 'vitest';
import type { Edificio, Estilo, Frente } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import { type Anillo, desplazar, orientar, triangular } from '../malla/poligonos.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { ponerEdificio } from './edificio.ts';
import { ponerPisos, repartir, repartirColumnas } from './fachada.ts';
import { buscarTramos } from './tramo.ts';

const cuadrado = (lado: number, desde = 0): Anillo => [
  { x: desde, z: desde },
  { x: desde + lado, z: desde },
  { x: desde + lado, z: desde + lado },
  { x: desde, z: desde + lado },
];

const area = (triangulos: Anillo[]) =>
  triangulos.reduce((suma, [a, b, c]) => {
    if (!a || !b || !c) throw new Error('triángulo incompleto');
    return suma + Math.abs((b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z)) / 2;
  }, 0);

describe('polígonos', () => {
  const conPatio = orientar([cuadrado(20), cuadrado(6, 7)]);

  test('el patio queda vacío', () => {
    expect(area(triangular(conPatio, []))).toBeCloseTo(400 - 36, 1);
  });

  test('encoger la casa agranda el patio', () => {
    expect(area(triangular(desplazar(conPatio, -1), []))).toBeCloseTo(18 * 18 - 8 * 8, 1);
  });

  test('una casa angosta se queda sin nivel de adentro', () => {
    expect(desplazar(orientar([cuadrado(3)]), -2)).toEqual([]);
  });
});

describe('frentes', () => {
  const [contorno = []] = orientar([cuadrado(10)]);

  test('encuentra el lado que mira al norte', () => {
    const tramos = buscarTramos(contorno, 'norte');
    expect(tramos).toHaveLength(1);
    expect(tramos[0]?.n.z).toBe(-1);
  });

  test('reparte los vanos a la misma distancia', () => {
    const centros = repartir(buscarTramos(contorno, 'norte'), 4, 1).map(({ centro }) => centro);
    expect(centros).toEqual([1.25, 3.75, 6.25, 8.75]);
  });

  test('un muro recto partido en dos cuenta como uno, y una esquina no', () => {
    const partido = [{ x: 0, z: 0 }, { x: 4, z: 0.01 }, ...cuadrado(10).slice(1)];
    expect(buscarTramos(partido, 'norte').map(({ largo }) => largo)).toEqual([10]);
    const quebrado = [{ x: 0, z: 0 }, { x: 4, z: 0.5 }, ...cuadrado(10).slice(1)];
    expect(buscarTramos(quebrado, 'norte')).toHaveLength(2);
  });

  test.each([
    [9, 8],
    [6, 3],
    [10, 5],
  ])('%i columnas no tapan ninguna de %i puertas', (columnas, puertas) => {
    const largo = 35;
    const tramos = buscarTramos(orientar([cuadrado(largo)])[0] ?? [], 'norte');
    const centros = repartirColumnas(tramos, columnas, puertas, 1).map(({ centro }) => centro);
    expect(centros).toHaveLength(columnas);
    for (const puerta of repartir(tramos, puertas, 1.7)) {
      const cerca = Math.min(...centros.map((centro) => Math.abs(centro - puerta.centro)));
      expect(cerca).toBeGreaterThan(1.7 / 2 + 0.5);
    }
  });
});

describe('detalles del frente', () => {
  const [contorno = []] = orientar([cuadrado(7.2)]);
  const NEGRO = 0x000001;
  const MURO = 0x000003;
  const estilo: Estilo = {
    pisosPorDefecto: 2,
    alturaPiso: 4,
    colores: {
      cielo: 0,
      suelo: 0,
      via: 0,
      muro: MURO,
      techo: 0,
      carpinteria: NEGRO,
      hierro: 0,
      piedra: 0,
    },
  };
  /** Los puntos de un color en el frente norte. `x` crece hacia la izquierda de quien lo mira. */
  const puntosDe = (frente: Omit<Frente, 'mira'>, color: number) => {
    const malla = new Malla();
    const tramos = buscarTramos(contorno, 'norte');
    ponerPisos(malla, tramos, { mira: 'norte', ...frente }, { altura: 8, libre: 7.6 }, estilo);
    return Array.from({ length: malla.posiciones.length / 3 }, (_, i) => ({
      x: malla.posiciones[i * 3] ?? 0,
      y: malla.posiciones[i * 3 + 1] ?? 0,
      color: Math.round((malla.colores[i * 3 + 2] ?? 0) * 255),
    })).filter((punto) => punto.color === color);
  };
  const mayor = (puntos: { y: number }[]) => Math.max(...puntos.map(({ y }) => y));

  test.each(['puerta', 'ventana', 'balcon', 'arco'] as const)('el alero no corta: %s', (vano) => {
    for (const pisos of [1, 2, 4]) {
      const lista = Array.from({ length: pisos }, () => ({ vano, cantidad: 2 }));
      expect(mayor(puntosDe({ pisos: lista }, NEGRO))).toBeLessThanOrEqual(7.45 + 1e-9);
    }
  });

  test('la viga queda bajo el alero y los arcos bajo la viga', () => {
    const frente = {
      pisos: [
        { vano: 'puerta', cantidad: 2 },
        { vano: 'arco', cantidad: 2 },
      ],
      columnas: { cantidad: 3, pisos: 2 },
    } as const;
    expect(mayor(puntosDe(frente, MURO))).toBeCloseTo(7.6);
    expect(mayor(puntosDe(frente, NEGRO))).toBeLessThan(7.6 - 0.55);
  });
});

test('un edificio completo no genera números inválidos y respeta su altura', () => {
  const estilo: Estilo = {
    pisosPorDefecto: 2,
    alturaPiso: 4,
    colores: {
      cielo: 0,
      suelo: 0,
      via: 0,
      muro: 0,
      techo: 0,
      carpinteria: 0,
      hierro: 0,
      piedra: 0,
    },
  };
  const edificio: Edificio = {
    id: 'casa',
    contorno: [
      [0, 0],
      [0.0002, 0],
      [0.0002, 0.0002],
      [0, 0.0002],
    ],
    altura: 8,
    fachada: {
      techo: 'plano',
      frentes: [
        {
          mira: 'norte',
          pisos: [
            { vano: 'puerta', cantidad: 3 },
            { vano: 'balcon', cantidad: 4 },
          ],
          columnas: { cantidad: 4, pisos: 1 },
        },
      ],
    },
  };
  const malla = new Malla();
  ponerEdificio(malla, edificio, estilo, crearProyeccion([0, 0]));
  expect(malla.posiciones.every(Number.isFinite)).toBe(true);
  expect(malla.normales).toHaveLength(malla.posiciones.length);
  const alturas = malla.posiciones.filter((_, i) => i % 3 === 1);
  expect(Math.max(...alturas)).toBeCloseTo(8, 5);
  expect(Math.min(...alturas)).toBe(0);
});

test('una casa con receta simple se sigue dibujando igual', () => {
  const colores = {
    cielo: 0,
    suelo: 0,
    via: 0,
    muro: 1,
    techo: 2,
    carpinteria: 3,
    hierro: 4,
    piedra: 5,
  };
  const casa: Edificio = {
    id: 'casa',
    contorno: [
      [0, 0],
      [0.0002, 0],
      [0.0002, 0.0002],
      [0, 0.0002],
    ],
    fachada: {
      techo: 'teja',
      frentes: [
        {
          mira: 'norte',
          pisos: [
            { vano: 'puerta', cantidad: 4 },
            { vano: 'balcon', cantidad: 4 },
          ],
          columnas: { cantidad: 5, pisos: 1 },
        },
      ],
    },
  };
  const malla = new Malla();
  ponerEdificio(
    malla,
    casa,
    { pisosPorDefecto: 2, alturaPiso: 4, colores },
    crearProyeccion([0, 0]),
  );
  const suma = (valores: readonly number[]) =>
    valores.reduce((total, valor, i) => total + valor * ((i % 97) + 1), 0);
  // Medido antes de que existieran los cuerpos y los detalles.
  expect(malla.posiciones.length / 9).toBe(1086);
  expect(suma(malla.posiciones)).toBeCloseTo(-1260965.93615, 3);
  expect(suma(malla.normales)).toBeCloseTo(-14413.70125, 3);
  expect(suma(malla.colores)).toBeCloseTo(1646.83137, 3);
});
