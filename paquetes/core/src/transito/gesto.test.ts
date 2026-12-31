import { describe, expect, test } from 'vitest';
import { type Andado, enReposo, type Gesto, gesticular } from './gesto.ts';

const CARRO = { radio: 0.3, brazos: 5, entreEjes: 2.4, dosRuedas: false };
const MOTO = { ...CARRO, dosRuedas: true };
const CUADRO = 1 / 60;

/** Repite lo mismo durante unos cuadros, con la velocidad que toque en cada uno. */
const andar = (
  desde: Gesto,
  cuadros: number,
  velocidadEn: (i: number) => number,
  cambios: Partial<Andado> & { readonly moto?: boolean } = {},
) =>
  Array.from({ length: cuadros }).reduce<Gesto>((gesto, _, i) => {
    const velocidad = velocidadEn(i);
    const andado = { metros: velocidad * CUADRO, velocidad, timon: 0, segundos: CUADRO };
    return gesticular(gesto, { ...andado, ...cambios }, cambios.moto ? MOTO : CARRO);
  }, desde);

describe('llantas', () => {
  test('ruedan lo que el carro avanza, y al revés en reversa', () => {
    const giro = (velocidad: number) => andar(enReposo(velocidad), 10, () => velocidad).giro;
    expect(giro(3)).toBeCloseTo((3 * 10 * CUADRO) / CARRO.radio);
    expect(giro(-3)).toBeCloseTo(-giro(3));
    expect(giro(0)).toBe(0);
  });

  test('por rápido que vaya, no parecen ir al revés', () => {
    const { giro } = andar(enReposo(20), 1, () => 20);
    expect(giro).toBeGreaterThan(0);
    // Pasada la mitad de lo que separa dos brazos, el ojo lo ve devolverse.
    expect(giro).toBeLessThan(Math.PI / CARRO.brazos);
  });
});

test('en pausa no cambia nada', () => {
  const antes = andar(enReposo(8), 20, () => 8, { timon: 0.2 });
  expect(gesticular(antes, { metros: 1, velocidad: 0, timon: 0, segundos: 0 }, CARRO)).toBe(antes);
});

test('al frenar baja la trompa y prende el stop, sin parpadear, y quieto se queda prendido', () => {
  const frenando = andar(enReposo(9), 30, (i) => 9 - 6 * i * CUADRO);
  expect(frenando.cabeceo).toBeGreaterThan(0.015);
  expect(frenando.frena).toBe(true);
  expect(andar(frenando, 120, () => 0)).toMatchObject({ frena: true });
  const andando = andar(enReposo(9), 60, () => 9);
  expect(andando.frena).toBe(false);
  expect(andando.cabeceo).toBeCloseTo(0);
  expect(andar(enReposo(0), 30, (i) => 3 * i * CUADRO).cabeceo).toBeLessThan(0);
});

test('en la curva el carro se va hacia afuera y la moto se acuesta hacia adentro', () => {
  const curva = { timon: 0.2 };
  const carro = andar(enReposo(8), 60, () => 8, curva);
  const moto = andar(enReposo(8), 60, () => 8, { ...curva, moto: true });
  expect(carro.recuesto).toBeLessThan(-0.01);
  expect(carro.recuesto).toBeGreaterThan(-0.03);
  expect(moto.recuesto).toBeGreaterThan(0.2);
  expect(moto.recuesto).toBeLessThan(0.5);
});
