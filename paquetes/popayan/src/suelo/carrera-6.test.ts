import { restar } from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from '../index.ts';
import { relieve } from '../pruebas/ciudad.ts';
import { aMetros, area, parteEn } from '../pruebas/piso.ts';
import { andenDeLaCarrera6, DETRAS_DE_LA_EMPALIZADA } from './carrera-6.ts';

test('las tapas y la rampa quedan en el andén', () => {
  const piezas = andenDeLaCarrera6(popayan.vias).filter(({ id }) => !id.startsWith('anden'));
  expect(piezas.length).toBeGreaterThan(20);
  for (const { id, contorno } of piezas) {
    expect(parteEn(contorno.map(aMetros), 'anden'), id).toBeGreaterThan(0.95);
  }
});

test('la losa del parque llega hasta la esquina y de ahí sigue el concreto', () => {
  const concretos = andenDeLaCarrera6(popayan.vias).filter(({ id }) => id.startsWith('anden'));
  expect(concretos.map(({ dibujo }) => dibujo?.cual)).toEqual([
    'concreto-con-juntas',
    'concreto-con-juntas',
  ]);
});

test('detrás de la empalizada el concreto no se acaba en la mitad del paso', () => {
  const concretos = relieve.partes
    .filter(({ dibujo }) => dibujo?.cual === 'concreto-con-juntas')
    .flatMap(({ anillos }) => anillos);
  const paso = DETRAS_DE_LA_EMPALIZADA.map(([x, z]) => ({ x, z }));
  expect(area(restar([paso], concretos)) / area([paso])).toBeLessThan(0.01);
});
