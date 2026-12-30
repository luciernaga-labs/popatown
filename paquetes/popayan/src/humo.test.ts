import { crearProyeccion } from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from './index.ts';

test('el humo sale del asador de los chuzos, y el viento lo aleja de la Catedral', () => {
  const [chuzos] = popayan.humo ?? [];
  if (!chuzos) throw new Error('Falta el humo de los chuzos.');
  const asador = popayan.objetos?.find(({ modelo }) => modelo === 'asador-chuzos');
  expect([chuzos.en, chuzos.negocio]).toEqual([asador?.en, asador?.negocio]);

  const { x, z } = crearProyeccion(popayan.origen).aMetros(chuzos.en);
  const hacia = ((popayan.viento?.hacia ?? 0) * Math.PI) / 180;
  const catedral = popayan.edificios.find(({ nombre }) => nombre?.startsWith('Catedral'));
  if (!catedral) throw new Error('Falta la Catedral.');
  const lejos = (corre: number) =>
    Math.min(
      ...catedral.contorno.map((punto) => {
        const en = crearProyeccion(popayan.origen).aMetros(punto);
        return Math.hypot(x + Math.sin(hacia) * corre - en.x, z - Math.cos(hacia) * corre - en.z);
      }),
    );
  expect(lejos(2)).toBeGreaterThan(lejos(0));
});
