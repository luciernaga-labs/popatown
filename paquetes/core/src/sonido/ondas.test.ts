import { describe, expect, test } from 'vitest';
import type { Ciudad } from '../ciudad/contrato.ts';
import { EFICAZ, eficazDe, type Onda, PICO, picoDe } from './ondas.ts';
import { crearRecetas } from './recetas.ts';

const ciudad: Pick<Ciudad, 'sonidos'> = {
  sonidos: {
    campanas: [{ id: 'una', en: [0, 0], tono: 500, alcance: 200, toques: [] }],
    cantos: {
      ave: { cada: [5, 9], notas: [{ dura: 0.2, tonos: [2000, 3000, 2500], ronca: 0.3 }] },
    },
  },
};
const ondas = [...crearRecetas(ciudad)].map(([nombre, fabricar]) => ({
  nombre,
  fabricar,
  onda: fabricar(),
}));
const BUCLES =
  /^(murmullo|agua|hojas|lluvia|grillos|calle|rodadura|monopatin|pito)$|-(ralenti|marcha|gas|suelta)$/;

/** El cambio más grande entre dos muestras seguidas. */
const mayorSalto = (onda: Onda) =>
  onda.reduce(
    (mayor, valor, i) => (i ? Math.max(mayor, Math.abs(valor - (onda[i - 1] ?? 0))) : 0),
    0,
  );

describe.each(ondas)('La onda $nombre', ({ nombre, fabricar, onda }) => {
  test('No satura ni tiene huecos', () => {
    expect(onda.every(Number.isFinite)).toBe(true);
    expect(picoDe(onda)).toBeLessThan(0.9);
    expect(picoDe(onda)).toBeGreaterThan(0.1);
  });

  if (BUCLES.test(nombre)) {
    test('Vuelve a empezar sin que se note', () => {
      expect(Math.abs((onda[0] ?? 0) - (onda.at(-1) ?? 0))).toBeLessThanOrEqual(mayorSalto(onda));
      expect(eficazDe(onda)).toBeCloseTo(EFICAZ, 1);
    });
  } else {
    test('Entra y sale en silencio', () => {
      expect(onda[0]).toBe(0);
      expect(Math.abs(onda.at(-1) ?? 1)).toBeLessThan(0.02);
      expect(picoDe(onda)).toBeLessThanOrEqual(PICO);
    });
  }

  test('Siempre sale igual', () => {
    expect(fabricar().every((valor, i) => valor === onda[i])).toBe(true);
  });
});
