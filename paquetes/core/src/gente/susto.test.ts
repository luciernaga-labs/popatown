import { expect, test } from 'vitest';
import { lejosDelBulto, type VehiculoCerca } from '../mapa/bulto.ts';
import { asustar, crearSusto, quitarse, saltar } from './susto.ts';

const PASO = 1 / 60;
const moto: VehiculoCerca = {
  ...{ x: 0, z: 0, rumbo: 0, largo: 2, ancho: 0.8 },
  ...{ velocidad: 10, curva: 0, arriba: false },
};
/** Pasa derecho hacia el norte junto a alguien quieto en `x`, y devuelve lo más cerca que estuvo. */
const pasarPor = (x: number, cabe: (en: { x: number; z: number }) => boolean, velocidad = 10) => {
  const susto = crearSusto();
  const va = { x, z: -25 };
  let [cerca, lado] = [Number.POSITIVE_INFINITY, 0];
  for (let t = 0; t < 12; t += PASO) {
    const ahora = { ...moto, velocidad, z: -velocidad * t };
    asustar(susto, { x: va.x + susto.x, z: va.z + susto.z }, ahora, t);
    quitarse(susto, va, ahora, PASO, cabe);
    const en = { x: va.x + susto.x, z: va.z + susto.z };
    const lejos = lejosDelBulto(en, ahora);
    if (lejos < cerca) [cerca, lado] = [lejos, Math.sign(susto.x)];
  }
  return { cerca, lado, susto };
};

test('se quita hacia el lado en que ya está, y después vuelve a lo suyo', () => {
  for (const x of [-0.3, 0.3]) {
    const { cerca, lado, susto } = pasarPor(x, () => true);
    expect(cerca).toBeGreaterThan(0.3);
    expect(lado).toBe(Math.sign(x));
    expect(susto).toMatchObject({ x: 0, z: 0 });
    expect(susto.desde).toBeGreaterThan(0);
  }
});

test('si de su lado hay un muro se quita hacia el otro, y nunca se mete en él', () => {
  const { cerca, lado } = pasarPor(0.2, ({ x }) => x < 0.5);
  expect(cerca).toBeGreaterThan(0.3);
  expect(lado).toBe(-1);
});

test('si no cabe en ningún lado se queda donde está', () => {
  const { susto } = pasarPor(0, ({ x }) => Math.abs(x) < 0.1);
  expect(Math.abs(susto.x)).toBeLessThan(0.1);
});

test('despacio se corre sin asustarse, y a quien está lejos no le importa', () => {
  const despacio = pasarPor(0.2, () => true, 1.5);
  expect(despacio.susto.desde).toBe(Number.NEGATIVE_INFINITY);
  const lejos = pasarPor(4, () => true);
  expect(lejos.susto.desde).toBe(Number.NEGATIVE_INFINITY);
  expect(lejos.cerca).toBeCloseTo(3.6);
});

test('el salto es corto y termina en el piso', () => {
  const susto = { ...crearSusto(), desde: 5 };
  const altos = Array.from({ length: 60 }, (_, i) => saltar(susto, 5 + i * PASO));
  expect(Math.max(...altos)).toBeGreaterThan(0.1);
  expect(Math.max(...altos)).toBeLessThan(0.2);
  expect(altos.slice(30).every((alto) => alto === 0)).toBe(true);
});
