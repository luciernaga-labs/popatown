import { crearProyeccion } from '@popatown/core';
import { expect, test } from 'vitest';
import { popayan } from '../index.ts';
import { senalesDeLasCalles } from './pavimento.ts';

const { aMetros } = crearProyeccion(popayan.origen);
const senales = senalesDeLasCalles(popayan.vias);

test('solo la carrera 3 es de concreto', () => {
  const deConcreto = popayan.vias.filter(({ pavimento }) => pavimento === 'concreto');
  expect(new Set(deConcreto.map(({ nombre }) => nombre))).toEqual(new Set(['Carrera 3']));
});

test('ninguna señal se sale de su calzada', () => {
  const ejes = popayan.vias
    .filter(({ transito }) => transito)
    .map(({ trazado, ancho }) => ({ puntos: trazado.map(aMetros), ancho }));
  const afuera = senales.flatMap(({ id, contorno }) =>
    contorno.map(aMetros).flatMap(({ x, z }) => {
      const cabe = ejes.some(({ puntos, ancho }) =>
        puntos.slice(1).some((b, i) => {
          const a = puntos[i] ?? b;
          const [dx, dz] = [b.x - a.x, b.z - a.z];
          const t = Math.min(
            Math.max(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0),
            1,
          );
          return Math.hypot(a.x + dx * t - x, a.z + dz * t - z) < ancho / 2 - 0.15;
        }),
      );
      return cabe ? [] : [`${id} en ${x.toFixed(1)}, ${z.toFixed(1)}`];
    }),
  );
  expect(afuera).toEqual([]);
});

test('la flecha de la calle 4 apunta hacia donde van los carros', () => {
  const via = popayan.vias.find(({ id }) => id === 'via-673991252');
  const [desde, hasta] = (via?.trazado ?? []).map(aMetros);
  const [punta, cuello] = (senales.find(({ id }) => id === 'flecha-calle-4-1')?.contorno ?? []).map(
    aMetros,
  );
  if (!desde || !hasta || !punta || !cuello) throw new Error('Falta la calle o su flecha');
  const avance =
    (punta.x - cuello.x) * (hasta.x - desde.x) + (punta.z - cuello.z) * (hasta.z - desde.z);
  expect(via?.transito?.sentido).toBe('ida');
  expect(avance).toBeGreaterThan(0);
});
