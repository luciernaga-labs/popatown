import { expect, test } from 'vitest';
import type { Gente } from '../ciudad/contrato.ts';
import { vestir } from './aspecto.ts';
import type { Caminante, Persona } from './persona.ts';

const gente: Gente = {
  personajes: {
    ana: {
      altura: 1.6,
      colores: { piel: [1, 2], pelo: [3], arriba: [4, 5, 6], abajo: [7, 8, 9] },
      falda: true,
      peso: 1,
    },
  },
  densidad: 1,
  alcance: 100,
  semilla: 5,
};
/** Nueve personas en senderos seguidos: justo las combinaciones de ropa que hay. */
const crear = (separacion: number) =>
  Array.from(
    { length: 9 },
    (_, i): Caminante => ({
      id: `persona-${i}`,
      personaje: 'ana',
      recorrido: {
        tipo: 'ruta',
        desde: { x: 0, z: i * separacion },
        hasta: { x: 20, z: i * separacion },
        largo: 20,
        nivel: 0,
      },
      velocidad: 1.2,
      fase: 0,
    }),
  );
const contarRopas = (personas: readonly Persona[]) =>
  new Set(vestir(gente, personas).map(({ arriba, abajo }) => `${arriba} ${abajo}`)).size;

test('quienes pueden cruzarse llevan ropa distinta', () => {
  expect(contarRopas(crear(2).slice(0, 6))).toBe(6);
  // Lejos unos de otros sí se puede repetir.
  expect(contarRopas(crear(50))).toBeLessThan(9);
});

test('la misma semilla viste igual, y los cuerpos cambian poco', () => {
  const personas = crear(2);
  const aspectos = vestir(gente, personas);
  expect(vestir(gente, personas)).toEqual(aspectos);
  expect(vestir({ ...gente, semilla: 6 }, personas)).not.toEqual(aspectos);
  expect(new Set(aspectos.map(({ altura }) => altura)).size).toBe(9);
  for (const { altura, falda, peinado } of aspectos) {
    expect(Math.abs(altura / 1.6 - 1)).toBeLessThanOrEqual(0.056);
    expect([falda, peinado]).toEqual([true, 'corto']);
  }
});

test('cada quien lleva solo lo que su personaje dice, y no todos lo mismo', () => {
  const { ana } = gente.personajes;
  if (!ana) throw new Error('Falta el personaje');
  const peinados = ['crespo', 'mono', 'trenzas'] as const;
  const ropa = ['camisa', 'saco'] as const;
  const zapatos = [0xffffff, 0x101010];
  const vestirCon = (gorra: number) =>
    vestir(
      {
        ...gente,
        personajes: {
          ana: {
            ...ana,
            peinados,
            ropa,
            zapatos,
            gafas: 0.5,
            bigote: 0.3,
            barba: 0.3,
            ...(gorra ? { gorra: { parte: gorra, colores: [1] } } : {}),
          },
        },
      },
      Array.from({ length: 8 }, () => crear(50)).flatMap((nueve, i) =>
        nueve.map((persona) => ({ ...persona, id: `${persona.id}-${i}` })),
      ),
    );
  const aspectos = vestirCon(0);
  const distintos = <Dato>(sacar: (uno: (typeof aspectos)[number]) => Dato) =>
    new Set(aspectos.map(sacar));
  expect(distintos(({ peinado }) => peinado)).toEqual(new Set(peinados));
  expect(distintos(({ ropa: suya }) => suya)).toEqual(new Set(ropa));
  expect(distintos(({ zapatos: suyos }) => suyos)).toEqual(new Set(zapatos));
  expect(distintos(({ gafas }) => gafas).size).toBe(2);
  expect(distintos(({ vello }) => vello).size).toBe(3);
  // Quien camina no va mirando el celular.
  expect(distintos(({ celular }) => celular)).toEqual(new Set([false]));
  // Un crespo o una moña no caben debajo de una gorra.
  const conGorra = new Set(vestirCon(1).map(({ peinado }) => peinado));
  expect(conGorra).toEqual(new Set(['corto', 'cola', 'trenzas']));
});
