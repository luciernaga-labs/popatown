import { expect, test } from 'vitest';
import { CORRIDAS, diezMinutosEn } from './diez-minutos.ts';

test.each(CORRIDAS)(
  'la carrera 6 con calle 4, con semilla $semilla y calles corridas $milimetros mm',
  (corrida) => {
    const { problemas, pasan, motos } = diezMinutosEn({ x: 75, z: -30 }, corrida);
    expect(problemas).toEqual([]);
    expect(pasan).toBeGreaterThan(120);
    expect(motos).toBeGreaterThan(0.6);
  },
);
