import { expect, test } from 'vitest';
import { CORRIDAS, diezMinutosEn } from './diez-minutos.ts';

test.each(CORRIDAS)(
  'la carrera 7 junto al teatro, con semilla $semilla y calles corridas $milimetros mm',
  (corrida) => {
    const { problemas, pasan, motos } = diezMinutosEn({ x: -15, z: -110 }, corrida);
    expect(problemas).toEqual([]);
    expect(pasan).toBeGreaterThan(80);
    expect(motos).toBeGreaterThan(0.6);
  },
);
