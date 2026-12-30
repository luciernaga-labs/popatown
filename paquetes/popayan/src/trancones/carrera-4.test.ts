import { expect, test } from 'vitest';
import { CORRIDAS, diezMinutosEn } from './diez-minutos.ts';

test.each(CORRIDAS)(
  'la carrera 4 con calle 4, con semilla $semilla y calles corridas $milimetros mm',
  (corrida) => {
    const { problemas, pasan, motos } = diezMinutosEn({ x: 262, z: 30 }, corrida);
    expect(problemas).toEqual([]);
    expect(pasan).toBeGreaterThan(160);
    expect(motos).toBeGreaterThan(0.6);
  },
);
