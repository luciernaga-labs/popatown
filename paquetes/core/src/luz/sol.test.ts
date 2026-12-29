import { describe, expect, test } from 'vitest';
import { ubicarSol } from './sol.ts';

const CERCA_DEL_ECUADOR = [-76.60631, 2.44187] as const;
const en = (diaDelAno: number, hora: number) =>
  ubicarSol(CERCA_DEL_ECUADOR, { utc: -5, diaDelAno }, hora);
const JUNIO = 172;
const DICIEMBRE = 355;

describe('posición del sol', () => {
  // Alturas y azimuts calculados aparte con el método largo de Meeus.
  test.each([
    ['21 de junio, 9:00', JUNIO, 9, 39.9, 61.1],
    ['21 de junio, 16:30', JUNIO, 16.5, 23.5, 294.6],
    ['21 de junio, 17:30', JUNIO, 17.5, 9.8, 293.4],
    ['21 de diciembre, 9:00', DICIEMBRE, 9, 38.2, 122.7],
  ])('%s', (_, dia, hora, altura, azimut) => {
    const sol = en(dia, hora);
    expect(Math.abs(sol.altura - altura)).toBeLessThan(0.5);
    expect(Math.abs(sol.azimut - azimut)).toBeLessThan(0.5);
  });

  test('al mediodía está al norte en junio y al sur en diciembre', () => {
    expect(en(JUNIO, 12).hacia[2]).toBeLessThan(-0.3);
    expect(en(DICIEMBRE, 12).hacia[2]).toBeGreaterThan(0.3);
  });

  test('sale por el oriente y de noche está bajo el horizonte', () => {
    expect(en(JUNIO, 7).hacia[0]).toBeGreaterThan(0.8);
    expect(en(JUNIO, 19.5).altura).toBeLessThan(-15);
  });

  test('la dirección mide uno', () => {
    expect(Math.hypot(...en(JUNIO, 9).hacia)).toBeCloseTo(1, 9);
  });
});
