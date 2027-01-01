import { expect, test } from 'vitest';
import type { Ciudad } from '../ciudad/contrato.ts';
import { inventariar } from './inventario.ts';

const caja = { forma: 'caja', color: 0xffffff, centro: [0, 0, 0], medidas: [1, 1, 1] } as const;
const ciudad: Ciudad = {
  id: 'pesos',
  nombre: 'Pesos',
  origen: [0, 0],
  estilo: {
    pisosPorDefecto: 1,
    alturaPiso: 4,
    colores: {
      cielo: 0,
      suelo: 1,
      via: 2,
      muro: 3,
      techo: 4,
      carpinteria: 5,
      hierro: 6,
      piedra: 7,
    },
  },
  edificios: [],
  vias: [],
  creditos: [],
  modelos: { caja: { piezas: [caja] } },
};
const conCajas = (cuantas: number) =>
  inventariar({
    ...ciudad,
    objetos: Array.from({ length: cuantas }, (_, i) => ({
      id: `caja-${i}`,
      modelo: 'caja',
      en: [0, i / 10_000] as const,
      giro: 0,
    })),
  });

test('cada copia de un objeto suma triángulos, pero no megas', async () => {
  const [una, tres] = [(await conCajas(1)).partes, (await conCajas(3)).partes];
  expect(una['objetos']?.triangulos).toBeGreaterThan(0);
  expect(tres['objetos']?.triangulos).toBe((una['objetos']?.triangulos ?? 0) * 3);
  expect(tres['objetos']?.megas).toBe(una['objetos']?.megas);
});
