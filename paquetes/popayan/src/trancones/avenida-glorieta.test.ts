import { expect, test } from 'vitest';
import { enLaAvenida, ROCES } from './avenida.ts';
import { CORRIDAS } from './diez-minutos.ts';

// Son cuatro cambios: la calle 1 Bis se llena hasta la carrera 8, y en 60 corridas la espera más larga es de 92
// segundos en promedio, pero en tres pasó de tres cambios (126).
test.each(CORRIDAS)('en la glorieta nadie se tranca ni atropella: semilla $semilla', (corrida) => {
  const { graves, roces } = enLaAvenida({ x: 20, z: -425 }, corrida, 4);
  expect(graves).toEqual([]);
  expect(roces.length).toBeLessThanOrEqual(ROCES);
});
