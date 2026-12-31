import {
  ALCANCE_DE_LA_VISTA,
  armar,
  crearProyeccion,
  type Punto,
  ponerEn,
  rodea,
} from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';

const { aMetros } = crearProyeccion(popayan.origen);
const limite = (popayan.paseo?.limite ?? []).map(aMetros);
/** Todo lo que se dibuja y por donde se camina. */
const mapa: readonly Punto[] = [
  ...limite,
  ...popayan.edificios.flatMap(({ contorno }) => contorno.map(aMetros)),
  ...popayan.vias.flatMap(({ trazado }) => trazado.map(aMetros)),
];
const lomas = (popayan.objetos ?? [])
  .filter(({ modelo }) => modelo.startsWith('loma-'))
  .map(({ id, modelo, en, giro, escala = 1 }) => {
    const { posiciones } = armar(popayan.modelos?.[modelo]?.piezas ?? []);
    const puntos = Array.from({ length: posiciones.length / 3 }, (_, i) => {
      const [x = 0, y = 0, z = 0] = posiciones.slice(i * 3, i * 3 + 3).map((uno) => uno * escala);
      return { ...ponerEn(aMetros(en), giro, [x, z]), y };
    });
    return { id, puntos };
  });
const lejania = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.z - b.z);
/** Grados sobre el horizonte que tapa una loma. */
const altoDesde = (ojo: Punto, puntos: (typeof lomas)[number]['puntos']) =>
  Math.max(...puntos.map((p) => (Math.atan2(p.y, lejania(ojo, p)) * 180) / Math.PI));

test('están las dos lomas', () => {
  expect(lomas.map(({ id }) => id)).toEqual(['loma-pelada', 'loma-con-arboles']);
});

describe.each(lomas)('$id', ({ puntos }) => {
  test('queda por fuera del mapa', () => {
    const falda = envolver(puntos);
    for (const punto of mapa) expect(rodea(falda, punto)).toBe(false);
  });

  test('se ve lejos desde todo lo que se camina', () => {
    const desdeElParque = altoDesde({ x: 0, z: 0 }, puntos);
    for (const borde of limite) {
      expect(altoDesde(borde, puntos)).toBeLessThan(desdeElParque * 1.6);
      expect(Math.min(...puntos.map((p) => lejania(p, borde)))).toBeGreaterThan(500);
    }
  });

  test('alcanza a dibujarse desde la otra punta', () => {
    for (const borde of limite) {
      expect(Math.max(...puntos.map((p) => lejania(p, borde)))).toBeLessThan(ALCANCE_DE_LA_VISTA);
    }
  });
});

test('desde el parque se ven del tamaño y en la dirección de siempre', () => {
  // Medido con las lomas donde estaban antes de alejarse, a 987 y 966 m del parque.
  const antes = [
    [4.633, 76.527],
    [6.736, 92.073],
  ];
  const vistas = lomas.map(({ puntos }) => {
    const cima = puntos.reduce((alta, p) => (p.y > alta.y ? p : alta));
    return [altoDesde({ x: 0, z: 0 }, puntos), (Math.atan2(cima.x, -cima.z) * 180) / Math.PI];
  });
  for (const [i, vista] of vistas.entries()) {
    for (const [k, uno] of vista.entries()) expect(uno).toBeCloseTo(antes[i]?.[k] ?? 0, 2);
  }
});

/** El contorno que encierra todos los puntos. */
function envolver(puntos: readonly Punto[]): Punto[] {
  const orden = [...puntos].sort((a, b) => a.x - b.x || a.z - b.z);
  const mitad = (lista: readonly Punto[]) => {
    const borde: Punto[] = [];
    for (const p of lista) {
      for (;;) {
        const [a, b] = borde.slice(-2);
        if (!a || !b || (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x) > 0) break;
        borde.pop();
      }
      borde.push(p);
    }
    return borde.slice(0, -1);
  };
  return [...mitad(orden), ...mitad(orden.reverse())];
}
