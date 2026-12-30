import { expect, test } from 'vitest';
import { CORRIDAS, diezMinutosEn } from './diez-minutos.ts';

test.each(CORRIDAS)(
  'la calle 3 con carrera 3, con semilla $semilla y calles corridas $milimetros mm',
  (corrida) => {
    const { problemas, pasan, motos } = diezMinutosEn({ x: 388, z: -41 }, corrida);
    expect(problemas).toEqual([]);
    expect(pasan).toBeGreaterThan(160);
    expect(motos).toBeGreaterThan(0.6);
  },
);
