import { describe, expect, test } from 'vitest';
import type { Edificio, Estilo } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import { type Anillo, desplazar, orientar, triangular } from '../malla/poligonos.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { ponerEdificio } from './edificio.ts';
import { buscarTramos, repartir } from './fachada.ts';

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
            { vano: 'balcon', cantidad: 3 },
          ],
          columnas: { cantidad: 4, pisos: 1 },
          reloj: true,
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
