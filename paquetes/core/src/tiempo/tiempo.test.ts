import { expect, test } from 'vitest';
import { asentar, type EstadoDelTiempo, pasarTiempo, type Tiempo } from './tiempo.ts';

const seco: Tiempo = { nublado: 0, lluvia: 0, viento: 0 };
const aguacero: Tiempo = { nublado: 1, lluvia: 1, viento: 0.6 };
const pasar = (desde: EstadoDelTiempo, pedido: Tiempo, segundos: number) => {
  const estados = [desde];
  for (let i = 0; i < segundos * 10; i++) {
    estados.push(pasarTiempo(estados.at(-1) ?? desde, pedido, 0.1));
  }
  return estados;
};

test('se nubla antes de llover, y llega al tiempo pedido', () => {
  const estados = pasar(asentar(seco), aguacero, 120);
  for (const { nublado, lluvia } of estados) if (lluvia > 0) expect(nublado).toBeGreaterThan(0.7);
  expect(estados.at(-1)).toEqual(asentar(aguacero));
});

test('escampa antes de despejar, y el piso se seca de último', () => {
  const estados = pasar(asentar(aguacero), seco, 240);
  for (const { nublado, lluvia } of estados) if (lluvia > 0) expect(nublado).toBe(1);
  const escampo = estados.findIndex(({ lluvia }) => lluvia === 0);
  const seSeco = estados.findIndex(({ mojado }) => mojado === 0);
  expect(escampo).toBeGreaterThan(0);
  expect(seSeco).toBeGreaterThan(escampo + 600);
  expect(estados.at(-1)).toEqual(asentar(seco));
});

test('nada salta: en un cuadro cambia muy poco', () => {
  const estados = [...pasar(asentar(seco), aguacero, 120), ...pasar(asentar(aguacero), seco, 240)];
  for (const [i, estado] of estados.entries()) {
    const antes = estados[i - 1];
    if (!antes || i === 1201) continue;
    for (const cual of ['nublado', 'lluvia', 'viento', 'mojado'] as const) {
      expect(Math.abs(estado[cual] - antes[cual])).toBeLessThan(0.01);
    }
  }
});

test('ya llegado es el mismo dato, y con lluvia el cielo está cubierto aunque no se pida', () => {
  const quieto = asentar(aguacero);
  expect(pasarTiempo(quieto, aguacero, 1)).toBe(quieto);
  expect(asentar({ nublado: 0, lluvia: 0.3, viento: 0 }).nublado).toBe(1);
});
