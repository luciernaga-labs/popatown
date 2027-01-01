import { expect, test } from 'vitest';
import { crearChoques } from '../choques/choques.ts';
import type { Transito, Via } from '../ciudad/contrato.ts';
import { lejosDelBulto } from '../mapa/bulto.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { enElCarril } from './carro.ts';
import { circulosDe, parquear } from './parqueados.ts';
import { crearRed } from './red.ts';

const proyeccion = crearProyeccion([0, 0]);
const compacto = { largo: 4, ancho: 1.7 };
const vehiculos = { compacto } as unknown as Parameters<typeof parquear>[0]['vehiculos'];
const trafico = {
  densidad: 1,
  semilla: 1,
  parqueados: [{ ocupacion: 1, vehiculos: ['compacto'] }],
};
const ANCHO = 14;

function repartir(transito: Transito, conCebra = false) {
  const en = (x: number, z: number) => proyeccion.aCoordenada({ x, z });
  const via: Via = {
    id: 'via',
    nombre: 'calle',
    ancho: ANCHO,
    trazado: [en(-150, 0), en(150, 0)],
    transito,
  };
  const cebra = {
    id: 'cebra',
    desde: en(0, ANCHO / 2),
    hasta: en(0, -ANCHO / 2),
    ancho: 3,
    turno: { ciclo: 40, desde: 0 },
    gente: 2,
  };
  const red = crearRed({ vias: [via], cebras: conCebra ? [cebra] : [] }, proyeccion);
  const muros = [-ANCHO / 2, ANCHO / 2].map(
    (z) =>
      [
        { x: -200, z },
        { x: 200, z },
      ] as const,
  );
  const choques = crearChoques({ muros, postes: [] });
  return { red, puestos: parquear({ red, vehiculos }, trafico, choques) };
}

test('con dos filas, ninguno queda encima de un carril', () => {
  const { red, puestos } = repartir({ sentido: 'ida', velocidad: 8, filas: 2 });
  expect(red.tramos[0]?.dosFilas).toBe(true);
  expect(puestos.length).toBeGreaterThan(10);
  for (const uno of puestos) {
    for (const izquierda of [true, false]) {
      const { z } = enElCarril(red, 0, uno.x + 150, izquierda);
      expect(lejosDelBulto({ x: uno.x, z }, { ...uno, ...compacto })).toBeGreaterThan(1.05);
    }
  }
});

test('deja libres las cebras y las calles con prioridad', () => {
  const { puestos } = repartir({ sentido: 'ida', velocidad: 8 }, true);
  expect(puestos.length).toBeGreaterThan(10);
  const puntas = puestos.flatMap((uno) => circulosDe(uno, compacto.largo, compacto.ancho));
  for (const { x } of puntas) expect(Math.abs(x)).toBeGreaterThan(1.5 + 5);
  expect(repartir({ sentido: 'ida', velocidad: 8, prioridad: true }).puestos).toEqual([]);
});
