import { expect, test } from 'vitest';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { avivar, BOCANADAS, reunirHumo } from './humo.ts';

const proyeccion = crearProyeccion([0, 0]);
const plano = { alturaEn: () => 0 };
const fuente = { id: 'parrilla', en: [0, 0], altura: 0.9, radio: 0.3 } as const;

test('el humo nace en su sitio, dentro de la fuente, y siempre igual', () => {
  const [parrilla] = reunirHumo({ humo: [fuente] }, plano, proyeccion);
  expect(parrilla?.en[1]).toBeCloseTo(0.9);
  expect(parrilla?.bocanadas).toHaveLength(BOCANADAS);
  for (const { x, z } of parrilla?.bocanadas ?? []) {
    expect(Math.hypot(x, z)).toBeLessThanOrEqual(0.3);
  }
  expect(reunirHumo({ humo: [fuente] }, plano, proyeccion)[0]).toEqual(parrilla);
});

test('las bocanadas salen a ritmo parejo y dos fuentes no son iguales', () => {
  const [una, otra] = reunirHumo({ humo: [fuente, { ...fuente, id: 'otra' }] }, plano, proyeccion);
  const fases = una?.bocanadas.map(({ fase }) => fase) ?? [];
  fases.forEach((fase, i) => {
    expect(fase).toBeCloseTo(i / BOCANADAS);
  });
  expect(otra?.bocanadas).not.toEqual(una?.bocanadas);
});

test('crece y se va poco a poco, a la misma velocidad con pocos o con muchos cuadros', () => {
  const correr = (nivel: number, prendido: boolean, cuadros: number) => {
    for (let i = 0; i < cuadros; i++) nivel = avivar(nivel, prendido, 1 / cuadros);
    return nivel;
  };
  expect(correr(0, true, 60)).toBeGreaterThan(0);
  expect(correr(0, true, 60)).toBeLessThan(0.5);
  expect(correr(0, true, 60)).toBeCloseTo(correr(0, true, 15));
  expect(correr(1, false, 60)).toBeCloseTo(1 - correr(0, true, 60));
  expect([avivar(0.9, true, 60), avivar(0.1, false, 60)]).toEqual([1, 0]);
});

test('una ciudad sin humo no tiene fuentes', () => {
  expect(reunirHumo({}, plano, proyeccion)).toEqual([]);
});
