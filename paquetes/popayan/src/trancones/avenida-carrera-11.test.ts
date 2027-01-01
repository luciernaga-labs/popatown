import { expect, test } from 'vitest';
import { enLaAvenida, ROCES } from './avenida.ts';
import { CORRIDAS } from './diez-minutos.ts';

test.each(CORRIDAS)(
  'en la calle 1 con carrera 11 nadie se tranca ni atropella: semilla $semilla',
  (corrida) => {
    const { graves, roces } = enLaAvenida({ x: -290, z: -483 }, corrida, 3);
    expect(graves).toEqual([]);
    expect(roces.length).toBeLessThanOrEqual(ROCES);
  },
);
