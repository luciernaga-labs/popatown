import { describe, expect, test } from 'vitest';
import { aFecha } from '../calendario/fecha.ts';
import { ubicarLuna } from './luna.ts';

/** Un sitio cualquiera cerca del ecuador, a cinco horas de la hora universal. */
const SITIO = [-74.1, 4.6] as const;
/** Cuando asoma el borde de arriba, con lo que el aire la levanta. Así lo cuenta el Observatorio Naval. */
const ASOMA = -0.83;

const minutos = (reloj: string) => {
  const [hora = 0, minuto = 0] = reloj.split(':').map(Number);
  return hora * 60 + minuto;
};
function cruces(fecha: number, sube: boolean): number[] {
  const arriba = (minuto: number) => ubicarLuna(SITIO, -5, fecha, minuto / 60).altura > ASOMA;
  return Array.from({ length: 24 * 60 }, (_, minuto) => minuto).filter(
    (minuto) => arriba(minuto) === sube && arriba(minuto - 1) !== sube,
  );
}

describe('contra lo que publica el Observatorio Naval de Estados Unidos', () => {
  // https://aa.usno.navy.mil/data/api, consultado el 31 de diciembre de 2026.
  test.each([
    [[2026, 12, 24], '18:47', '06:31'],
    [[2026, 12, 31], '00:09', '12:22'],
    [[2027, 1, 7], '05:55', '18:01'],
    [[2027, 3, 22], '18:25', '05:56'],
    [[2027, 7, 4], '06:15', '19:02'],
  ] as const)('el %j sale y se pone a su hora', ([ano, mes, dia], sale, seEsconde) => {
    const fecha = aFecha(ano, mes, dia);
    for (const [sube, reloj] of [
      [true, sale],
      [false, seEsconde],
    ] as const) {
      const [cuando = Number.NaN, ...mas] = cruces(fecha, sube);
      expect(mas).toEqual([]);
      expect(Math.abs(cuando - minutos(reloj)), reloj).toBeLessThanOrEqual(3);
    }
  });

  test.each([
    ['nueva', [2027, 1, 7], '20:24', 0],
    ['creciente', [2027, 1, 15], '20:34', 0.5],
    ['llena', [2027, 1, 22], '12:17', 1],
    ['menguante', [2027, 1, 29], '10:55', 0.5],
  ] as const)('la luna %s llega a su hora', (_, [ano, mes, dia], reloj, parte) => {
    const luna = ubicarLuna(SITIO, 0, aFecha(ano, mes, dia), minutos(reloj) / 60);
    expect(Math.abs(luna.parte - parte)).toBeLessThan(0.015);
  });
});

test('pasa de un día al otro sin saltar', () => {
  const fecha = aFecha(2027, 1, 22);
  const antes = ubicarLuna(SITIO, -5, fecha, 23.9999).hacia;
  const despues = ubicarLuna(SITIO, -5, fecha + 1, 0).hacia;
  for (const [i, valor] of antes.entries()) expect(valor).toBeCloseTo(despues[i] ?? 9, 4);
});
