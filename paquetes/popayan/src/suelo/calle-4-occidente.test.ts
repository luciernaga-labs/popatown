import { restar } from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from '../index.ts';
import { andenDeLaCalle4, senalesDeLaCalle4 } from './calle-4-occidente.ts';
import { aMetros, area, parteEn } from './en-que-queda.ts';
import { recorrer } from './pintura.ts';

const anden = andenDeLaCalle4(popayan.vias);
const contornoDe = (id: string) =>
  (anden.find((suelo) => suelo.id === `anden-calle-4-${id}`)?.contorno ?? []).map(aMetros);
test('la guía para ciegos no se mete a la calzada ni se corta en el cruce de la carrera 10', () => {
  for (const id of ['guia-1', 'guia-2', 'guia-ancha', 'guia-sur']) {
    const contorno = contornoDe(id);
    expect(contorno.length).toBeGreaterThan(3);
    expect(parteEn(contorno, 'calzada', 'bordillo')).toBeLessThan(0.05);
  }
});

test('la guía es de una baldosa de ancho en las dos cuadras', () => {
  const contorno = contornoDe('guia-2');
  const mitad = contorno.length / 2;
  for (const [i, punto] of contorno.slice(0, mitad).entries()) {
    const enfrente = contorno[contorno.length - 1 - i];
    expect(enfrente && Math.hypot(enfrente.x - punto.x, enfrente.z - punto.z)).toBeCloseTo(0.4, 1);
  }
});

test('en el sur la guía queda por fuera de las casas', () => {
  const casas = popayan.edificios.map(({ contorno }) => contorno.map(aMetros));
  const guia = contornoDe('guia-sur');
  expect(area(restar([guia], casas)) / area([guia])).toBeGreaterThan(0.99);
});

test('ninguna señal de esa calle se sale de la calzada', () => {
  for (const { id, contorno } of senalesDeLaCalle4(popayan.vias)) {
    expect(parteEn(contorno.map(aMetros), 'calzada'), id).toBeGreaterThan(0.97);
  }
});

test('la flecha apunta hacia donde van los carros', () => {
  const via = popayan.vias.find(({ id }) => id === 'via-172705870/2');
  const calle = recorrer((via?.trazado ?? []).map(aMetros));
  const flecha = senalesDeLaCalle4(popayan.vias).find(({ id }) => id.startsWith('flecha'));
  const [punta, cuello] = (flecha?.contorno ?? []).map(aMetros);
  const [a, b] = [calle.en([0, 0]), calle.en([10, 0])];
  if (!punta || !cuello) throw new Error('Falta la flecha');
  expect(via?.transito?.sentido).toBe('ida');
  expect((punta.x - cuello.x) * (b.x - a.x) + (punta.z - cuello.z) * (b.z - a.z)).toBeGreaterThan(
    0,
  );
});
