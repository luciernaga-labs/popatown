import { expect, test } from 'vitest';
import { CORRIDAS, diezMinutosEn } from './diez-minutos.ts';

test.each(CORRIDAS)(
  'la calle 5, a media cuadra, con semilla $semilla y calles corridas $milimetros mm',
  (corrida) => {
    const { problemas, pasan, motos } = diezMinutosEn({ x: 172, z: 102 }, corrida);
    expect(problemas).toEqual([]);
    expect(pasan).toBeGreaterThan(120);
    expect(motos).toBeGreaterThan(0.6);
  },
);
