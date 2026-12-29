import { describe, expect, test } from 'vitest';
import type { Vector } from '../malla/malla.ts';
import { apuntar, crearLente } from './encuadre.ts';
import { crearVuelo } from './vuelo.ts';

const rectangulo = (x0: number, z0: number, x1: number, z1: number) => [
  { x: x0, z: z0 },
  { x: x1, z: z0 },
  { x: x1, z: z1 },
  { x: x0, z: z1 },
];

describe('encuadre', () => {
  // Un bloque ancho y bajo, con una torre a un lado, visto desde el norte.
  const puntos = [
    ...rectangulo(-40, 60, 10, 90).flatMap(({ x, z }): Vector[] => [
      [x, 0, z],
      [x, 12, z],
    ]),
    [-10, 38, 80] as const,
  ];
  const desde: Vector = [30, 17, -30];
  const hacia = apuntar(desde, puntos, 5);
  const lente = crearLente(desde, hacia, puntos);

  /** Lleva un punto a la pantalla con una cuenta aparte: (0, 0) es abajo a la izquierda y (1, 1) arriba a la derecha. */
  const enPantalla = ([px, py, pz]: Vector, aspecto: number) => {
    const { campo, corrimiento } = lente(aspecto);
    const [dx, dy, dz] = [hacia[0] - desde[0], hacia[1] - desde[1], hacia[2] - desde[2]];
    const giro = Math.atan2(dx, dz);
    const picada = Math.atan2(dy, Math.hypot(dx, dz));
    const [vx, vy, vz] = [px - desde[0], py - desde[1], pz - desde[2]];
    const derecha = -(vx * Math.cos(giro) - vz * Math.sin(giro));
    const plano = vx * Math.sin(giro) + vz * Math.cos(giro);
    const fondo = plano * Math.cos(picada) + vy * Math.sin(picada);
    const arriba = vy * Math.cos(picada) - plano * Math.sin(picada);
    const alto = 2 * fondo * Math.tan((campo * Math.PI) / 360);
    return { x: 0.5 + derecha / (alto * aspecto), y: 0.5 + arriba / alto + corrimiento };
  };

  test.each([
    ['celular vertical', 375 / 812],
    ['celular horizontal', 812 / 375],
    ['cuadrada', 1],
    ['computador', 1440 / 900],
    ['muy ancha', 3440 / 1440],
  ])('todo cabe y queda centrado: %s', (_, aspecto) => {
    const vistos = puntos.map((punto) => enPantalla(punto, aspecto));
    const xs = vistos.map(({ x }) => x);
    const ys = vistos.map(({ y }) => y);
    expect(Math.min(...xs, ...ys)).toBeGreaterThan(0.02);
    expect(Math.max(...xs, ...ys)).toBeLessThan(0.98);
    expect(Math.min(...xs) + Math.max(...xs)).toBeCloseTo(1, 1);
    expect(Math.min(...ys)).toBeLessThan(0.4);
  });

  test('una pantalla normal no abre más el campo', () => {
    expect(lente(16 / 9).campo).toBeCloseTo(40);
  });

  test('apunta bien aunque lo encuadrado cruce el rumbo de 180°', () => {
    const [x, , z] = apuntar(
      [0, 10, 0],
      [
        [-50, 0, -10],
        [-50, 0, 10],
      ],
      5,
    );
    expect(x).toBeLessThan(-49);
    expect(z).toBeCloseTo(0);
  });

  test('avisa si lo encuadrado está detrás', () => {
    expect(() => crearLente([0, 10, 0], [0, 10, 50], [[0, 0, -20]])).toThrow('detrás');
  });
});

describe('vuelo', () => {
  const vuelo = crearVuelo([
    { contorno: rectangulo(0, 0, 20, 20), tope: 10 },
    { contorno: rectangulo(5, 5, 10, 10), tope: 38 },
  ]);

  test('lejos de los edificios respeta la altura pedida', () => {
    expect(vuelo({ x: 100, z: 100 }, 17)).toBe(17);
  });

  test('nunca baja del suelo', () => {
    expect(vuelo({ x: 100, z: 100 }, -30)).toBeGreaterThanOrEqual(2);
  });

  test('encima y al lado de un edificio va más alto que su techo', () => {
    for (const x of [-3, 0, 1, 10, 20, 23]) {
      expect(vuelo({ x, z: 15 }, 3)).toBeGreaterThanOrEqual(12);
    }
    expect(vuelo({ x: 7, z: 7 }, 3)).toBeGreaterThanOrEqual(40);
  });

  test('cruza la ciudad sin saltos ni quiebres', () => {
    const paso = 0.05;
    const alturas = Array.from({ length: 2400 }, (_, i) => vuelo({ x: -50 + i * paso, z: 8 }, 6));
    const subidas = alturas.slice(1).map((y, i) => (y - (alturas[i] ?? y)) / paso);
    expect(Math.max(...subidas.map(Math.abs))).toBeLessThan(2.7);
  });

  test('da lo mismo por dónde se llegó: al salir vuelve a bajar', () => {
    const antes = vuelo({ x: -60, z: 8 }, 6);
    vuelo({ x: 7, z: 7 }, 6);
    expect(vuelo({ x: -60, z: 8 }, 6)).toBe(antes);
  });
});
