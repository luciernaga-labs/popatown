import { describe, expect, test } from 'vitest';
import type { Edificio } from '../ciudad/contrato.ts';
import { crearCiudad, cuadrado, proyeccion } from '../pruebas/ciudad.ts';
import { buscarBajoTecho } from './bajo-techo.ts';

const { estilo } = crearCiudad();
const casa = (id: string, ...esquinas: Parameters<typeof cuadrado>): Edificio => ({
  id,
  contorno: cuadrado(...esquinas),
});
const buscar = (...edificios: Edificio[]) => buscarBajoTecho(edificios, estilo, proyeccion);
const triangulo = (x0: number, x1: number) => [
  { x: x0, z: 1 },
  { x: x1, z: 1 },
  { x: x1, z: 9 },
];

describe('el piso bajo techo', () => {
  const bajoTecho = buscar(casa('una', 0, 0, 10, 10), casa('otra', 10, 0, 20, 10));

  test('no se pone el que tapa una casa, ni el que tapan dos pegadas', () => {
    expect(bajoTecho(triangulo(1, 9))).toBe(true);
    expect(bajoTecho(triangulo(0, 20))).toBe(true);
  });

  test('se pone el de afuera y el que se asoma', () => {
    expect(bajoTecho(triangulo(30, 40))).toBe(false);
    expect(bajoTecho(triangulo(15, 21))).toBe(false);
  });

  test('se pone el de un patio, aunque las puntas queden bajo techo', () => {
    const conPatio: Edificio = {
      ...casa('claustro', 0, 0, 30, 30),
      patios: [cuadrado(12, 4, 18, 26)],
    };
    const puntas = [
      { x: 2, z: 2 },
      { x: 28, z: 2 },
      { x: 28, z: 28 },
    ];
    expect(buscar(conPatio)(puntas)).toBe(false);
    expect(buscar(casa('maciza', 0, 0, 30, 30))(puntas)).toBe(true);
  });

  test('se pone el de un cuarto que se ve desde la calle', () => {
    const conPuerta = (cambios: { abierto?: true; fondo?: number }): Edificio => ({
      ...casa('tienda', 0, 0, 10, 10),
      fachada: {
        techo: 'teja',
        frentes: [
          {
            mira: 'norte',
            pisos: [],
            detalles: [{ tipo: 'vano', ancho: 2, alto: 2, base: 0, en: [0], ...cambios }],
          },
        ],
      },
    });
    expect(buscar(conPuerta({ fondo: 0.2 }))(triangulo(1, 9))).toBe(true);
    expect(buscar(conPuerta({ abierto: true }))(triangulo(1, 9))).toBe(false);
  });
});
