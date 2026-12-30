import { expect, test } from 'vitest';
import { crearAvance } from './avance.ts';

test('empieza en 0, nunca baja y termina en 1', () => {
  const partes: number[] = [];
  const avanzar = crearAvance({ suelo: 30, casas: 50, pintar: 20 }, (parte) => partes.push(parte));
  avanzar('suelo', 0.5);
  avanzar('suelo');
  avanzar('casas', 0.5);
  avanzar('suelo');
  avanzar('casas');
  avanzar('pintar');
  expect(partes).toEqual([0, 0.15, 0.3, 0.55, 0.8, 1]);
});
