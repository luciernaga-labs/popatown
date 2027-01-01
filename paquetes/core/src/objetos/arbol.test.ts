import { describe, expect, test } from 'vitest';
import type { Arbol, Especie, Porte } from '../ciudad/contrato.ts';
import { levantarArbol } from './arbol.ts';
import { repartirDetalle, triangulosVisibles } from './detalle.ts';
import { PORTES } from './portes.ts';

const especieDe = (porte: Porte): Especie => ({
  porte,
  colores: { tronco: 0x5a4c3f, hojas: [0x1f2f17, 0x54702f] },
});
const mediano: Arbol = {
  id: 'uno',
  especie: 'x',
  en: [0, 0],
  altura: 24,
  radioCopa: 5,
  alturaLibre: 8,
  radioTronco: 0.4,
};

describe.each(Object.keys(PORTES) as Porte[])('porte %s', (porte) => {
  // La copa de una palma empieza casi en la punta.
  const arbol = porte === 'palma' ? { ...mediano, alturaLibre: 20.5 } : mediano;
  const follaje = levantarArbol(arbol, especieDe(porte));
  const puntos = Array.from({ length: follaje.posiciones.length / 3 }, (_, i) => {
    const [x = 0, y = 0, z = 0] = follaje.posiciones.slice(i * 3, i * 3 + 3);
    return { x, y, z };
  });

  test('el mismo id da el mismo árbol y otro id da otro', () => {
    expect(levantarArbol(arbol, especieDe(porte))).toEqual(follaje);
    expect(levantarArbol({ ...arbol, id: 'dos' }, especieDe(porte))).not.toEqual(follaje);
  });

  test('respeta sus medidas', () => {
    const tope = Math.max(...puntos.map(({ y }) => y));
    const ancho = Math.max(...puntos.map(({ x, z }) => Math.hypot(x, z)));
    expect(tope).toBeGreaterThan(arbol.altura * 0.85);
    expect(tope).toBeLessThan(arbol.altura * 1.1);
    expect(ancho).toBeGreaterThan(arbol.radioCopa * 0.75);
    expect(ancho).toBeLessThan(arbol.radioCopa * 1.45);
    expect(Math.min(...puntos.map(({ y }) => y))).toBeGreaterThan(-0.2);
  });

  test('todos sus números sirven y las hojas van por turnos', () => {
    const { normales, colores, hojas } = follaje;
    expect([...follaje.posiciones, ...hojas].every(Number.isFinite)).toBe(true);
    for (let i = 0; i < normales.length; i += 3) {
      const [x = 0, y = 0, z = 0] = normales.slice(i, i + 3);
      expect(Math.hypot(x, y, z)).toBeCloseTo(1);
    }
    expect(colores.every((valor) => valor >= 0 && valor <= 1)).toBe(true);
    const turnos = Array.from(hojas).filter((_, i) => i % 4 === 3);
    expect(turnos).toEqual([...turnos].sort((a, b) => a - b));
    // La escena guarda la distancia al centro de la hoja en un formato que llega hasta 8 m.
    expect(Math.max(...hojas.map(Math.abs))).toBeLessThan(8);
  });
});

test('las ramas que cuelgan del domo dejan ver y pasar por debajo', () => {
  const arbol = { ...mediano, altura: 26, radioCopa: 6, alturaLibre: 5 };
  const { posiciones } = levantarArbol(arbol, especieDe('domo'));
  const alturas: number[] = [];
  for (let i = 0; i < posiciones.length; i += 3) {
    const [x = 0, y = 0, z = 0] = posiciones.slice(i, i + 3);
    if (Math.hypot(x, z) > arbol.radioTronco * 2) alturas.push(y);
  }
  expect(Math.min(...alturas)).toBeGreaterThan(arbol.alturaLibre / 2);
});

test('el musgo cuelga en tiras desiguales y no le roza la cabeza a nadie', () => {
  const arbol = { ...mediano, alturaLibre: 4 };
  const pelado = levantarArbol(arbol, especieDe('frondoso'));
  const color = 0xff0000;
  const { posiciones, colores, triangulosDeHojas } = levantarArbol(arbol, {
    ...especieDe('frondoso'),
    musgo: color,
  });
  expect(triangulosDeHojas).toBeGreaterThan(pelado.triangulosDeHojas + 300);
  const largos: number[] = [];
  for (let i = 0; i < posiciones.length; i += 9) {
    // Solo el musgo es rojo puro.
    if (colores[i + 1] !== 0 || colores[i + 2] !== 0) continue;
    const alturas = [1, 4, 7].map((y) => posiciones[i + y] ?? 0);
    expect(Math.min(...alturas)).toBeGreaterThan(2.5);
    largos.push(Math.max(...alturas) - Math.min(...alturas));
  }
  expect(Math.max(...largos)).toBeGreaterThan(2.5);
  expect(Math.min(...largos)).toBeLessThan(0.6);
});

describe('repartirDetalle', () => {
  const tamanos = Array.from({ length: 40 }, (_, i) => ({
    triangulosDeMadera: 100,
    triangulosDeHojas: 1000 + i * 50,
  }));
  const total = (partes: readonly number[]) =>
    tamanos.reduce((suma, tamano, i) => suma + triangulosVisibles(tamano, partes[i] ?? 0), 0);
  const lejanias = (x: number) => tamanos.map((_, i) => Math.abs(i * 3 - x));

  test('nunca pasa del tope, se mire desde donde se mire', () => {
    for (let x = -100; x < 250; x += 3) {
      expect(total(repartirDetalle(tamanos, lejanias(x), 30_000))).toBeLessThanOrEqual(30_000);
    }
  });

  test('sin apuro, lo cercano se ve completo y lo lejano no', () => {
    const [cerca, lejos] = repartirDetalle(tamanos.slice(0, 2), [10, 300], 1e6);
    expect(cerca).toBe(1);
    expect(lejos).toBeLessThan(0.3);
  });

  test('al mover la cámara cambia de a poco', () => {
    let antes = repartirDetalle(tamanos, lejanias(-50), 30_000);
    for (let x = -50; x < 200; x += 0.1) {
      const ahora = repartirDetalle(tamanos, lejanias(x), 30_000);
      for (const [i, parte] of ahora.entries()) {
        expect(Math.abs(parte - (antes[i] ?? 0))).toBeLessThan(0.05);
      }
      antes = ahora;
    }
  });
});
