import {
  circulosDe,
  crearCalles,
  crearChoques,
  crearChoquesDeCalzada,
  crearProyeccion,
  crearRelieve,
  parquear,
  ponerALaMano,
  reunirEstorbos,
  turnarParqueados,
} from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from '../index.ts';
import { aMetrosDelLote, ENTRADAS, type EnElLote } from '../suelo/parqueadero-anarkos.ts';
import { trafico, vehiculos } from '../vehiculos.ts';
import { parqueadosEnElAnarkos } from './parqueadero-anarkos.ts';

const proyeccion = crearProyeccion(popayan.origen);
const relieve = crearRelieve(popayan, proyeccion);
const choques = crearChoques(reunirEstorbos(popayan, relieve, proyeccion));
const deCarro = crearChoquesDeCalzada(relieve, choques);
const guardados = ponerALaMano({ ...trafico, aLaMano: parqueadosEnElAnarkos }, proyeccion, 0);
const ocupan = guardados.map(({ vehiculo, ...pose }) => {
  const { largo = 0, ancho = 0 } = vehiculos[vehiculo] ?? {};
  return { radio: ancho / 2, circulos: circulosDe(pose, largo, ancho) };
});

test('cada uno cabe en su puesto, sin tocar la cerca ni a los demás', () => {
  expect(guardados.length).toBeGreaterThan(30);
  for (const [i, { radio, circulos }] of ocupan.entries()) {
    expect(circulos.every((en) => deCarro.cabe(en, radio))).toBe(true);
    for (const otro of ocupan.slice(i + 1)) {
      const lejos = circulos.flatMap((a) =>
        otro.circulos.map((b) => Math.hypot(a.x - b.x, a.z - b.z)),
      );
      expect(Math.min(...lejos)).toBeGreaterThan(radio + otro.radio);
    }
  }
});

test('un carro atraviesa el lote de la calle 6 a la 7 sin chocar', () => {
  const { calle6, calle7 } = ENTRADAS;
  const recorrido: readonly EnElLote[] = [
    [calle6, -2],
    [calle6, 9.5],
    [calle7, 9.5],
    [calle7, 92],
  ];
  const puntos = recorrido.map(aMetrosDelLote).map(([x, z]) => ({ x, z }));
  for (const [i, hasta] of puntos.slice(1).entries()) {
    const desde = puntos[i] ?? hasta;
    const metros = Math.hypot(hasta.x - desde.x, hasta.z - desde.z);
    expect(deCarro.alcance(desde, hasta, 0.9)).toBeCloseTo(metros, 1);
    for (const { radio, circulos } of ocupan) {
      for (const { x, z } of circulos) {
        const t =
          ((x - desde.x) * (hasta.x - desde.x) + (z - desde.z) * (hasta.z - desde.z)) / metros ** 2;
        const en = Math.min(1, Math.max(0, t));
        const lejos = Math.hypot(
          desde.x + (hasta.x - desde.x) * en - x,
          desde.z + (hasta.z - desde.z) * en - z,
        );
        expect(lejos).toBeGreaterThan(radio + 0.9);
      }
    }
  }
});

test('nadie parquea en las dos entradas', () => {
  const calles = crearCalles(popayan, proyeccion);
  if (!calles) throw new Error('Popayán se quedó sin calles');
  const { calle6, calle7 } = ENTRADAS;
  const entradas: readonly EnElLote[] = [
    [calle6, 1],
    [calle7, 88],
  ];
  const enLaCalle = parquear(calles, trafico, deCarro);
  expect(enLaCalle.length).toBeGreaterThan(150);
  for (const [x, z] of entradas.map(aMetrosDelLote)) {
    const cerca = enLaCalle.filter((uno) => Math.hypot(uno.x - x, uno.z - z) < 5);
    expect(cerca).toEqual([]);
  }
});

test('de madrugada queda casi vacío', () => {
  const { turnos } = turnarParqueados(guardados, trafico.semilla);
  const quedan = guardados.filter(({ id }) => (turnos.get(id) ?? 1) < 0.25);
  expect(quedan.length).toBeGreaterThan(0);
  expect(quedan.length).toBeLessThan(guardados.length / 2);
});
