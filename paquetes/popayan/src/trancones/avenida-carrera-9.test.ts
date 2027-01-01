import { expect, test } from 'vitest';
import { enLaAvenida, ROCES } from './avenida.ts';
import { CORRIDAS } from './diez-minutos.ts';

test.each(CORRIDAS)(
  'en la calle 1 con carrera 9 nadie se tranca ni atropella: semilla $semilla',
  (corrida) => {
    const { graves, roces } = enLaAvenida({ x: -117, z: -457 }, corrida, 3);
    expect(graves).toEqual([]);
    expect(roces.length).toBeLessThanOrEqual(ROCES);
  },
);
