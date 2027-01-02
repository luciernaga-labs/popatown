import { expect, test } from 'vitest';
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

const iguales = (una: Onda, otra: Onda) =>
  una.length === otra.length && una.every((valor, i) => valor === otra[i]);

/** El cambio más grande entre dos muestras seguidas. */
const mayorSalto = (onda: Onda) =>
  onda.reduce(
    (mayor, valor, i) => (i ? Math.max(mayor, Math.abs(valor - (onda[i - 1] ?? 0))) : 0),
    0,
  );

type Hecha = (typeof ondas)[number];
const bucles = ondas.filter(({ nombre }) => BUCLES.test(nombre));
const sueltas = ondas.filter(({ nombre }) => !BUCLES.test(nombre));

test.each<[string, readonly Hecha[], (hecha: Hecha) => boolean]>([
  [
    'ninguna satura ni tiene huecos',
    ondas,
    ({ onda }) => onda.every(Number.isFinite) && picoDe(onda) < 0.9 && picoDe(onda) > 0.1,
  ],
  ['siempre salen igual', ondas, ({ fabricar, onda }) => iguales(fabricar(), onda)],
  [
    'los bucles vuelven a empezar sin que se note',
    bucles,
    ({ onda }) => Math.abs((onda[0] ?? 0) - (onda.at(-1) ?? 0)) <= mayorSalto(onda),
  ],
  [
    'los bucles quedan igual de fuertes',
    bucles,
    ({ onda }) => Math.abs(eficazDe(onda) - EFICAZ) < 0.05,
  ],
  [
    'las que suenan una vez entran y salen en silencio, sin pasar de su pico',
    sueltas,
    ({ onda }) => onda[0] === 0 && Math.abs(onda.at(-1) ?? 1) < 0.02 && picoDe(onda) <= PICO,
  ],
])('%s', (_, revisadas, estaBien) => {
  expect(revisadas.length).toBeGreaterThan(10);
  expect(revisadas.filter((hecha) => !estaBien(hecha)).map(({ nombre }) => nombre)).toEqual([]);
});
