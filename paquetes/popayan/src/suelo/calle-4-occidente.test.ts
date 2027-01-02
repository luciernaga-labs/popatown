import { metrosEntre, restar } from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from '../index.ts';
import { aMetros, area, parteEn } from '../pruebas/piso.ts';
import { andenDeLaCalle4 } from './calle-4-occidente.ts';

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
    expect(enfrente && metrosEntre(enfrente, punto)).toBeCloseTo(0.4, 1);
  }
});

test('en el sur la guía queda por fuera de las casas', () => {
  const casas = popayan.edificios.map(({ contorno }) => contorno.map(aMetros));
  const guia = contornoDe('guia-sur');
  expect(area(restar([guia], casas)) / area([guia])).toBeGreaterThan(0.99);
});
