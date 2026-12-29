import { expect, test } from 'vitest';
import type { Coordenada, Edificio } from '../ciudad/contrato.ts';
import { crearProyeccion } from '../mapa/proyeccion.ts';
import { abrirCalles } from './abrir-calles.ts';

const ORIGEN: Coordenada = [0, 0];
const { aCoordenada, aMetros } = crearProyeccion(ORIGEN);
const en = (x: number, z: number) => aCoordenada({ x, z });
const casa = (id: string, desde: number, hasta: number): Edificio => ({
  id,
  contorno: [en(0, desde), en(10, desde), en(10, hasta), en(0, hasta)],
});
const calle = { ancho: 8, trazado: [en(-20, 0), en(30, 0)] };
const bordes = (edificio?: Edificio) => {
  const sures = (edificio?.contorno ?? []).map((punto) => aMetros(punto).z);
  return [Math.min(...sures), Math.max(...sures)];
};

test('recorta cada casa justo donde empieza la calle', () => {
  const [norte, sur] = abrirCalles([casa('norte', -12, -3), casa('sur', 2, 12)], [calle], ORIGEN);
  expect(bordes(norte)).toEqual([expect.closeTo(-12, 2), expect.closeTo(-4, 2)]);
  expect(bordes(sur)).toEqual([expect.closeTo(4, 2), expect.closeTo(12, 2)]);
});

test('termina donde termina la calle: no muerde la casa que sigue', () => {
  const siguiente: Edificio = {
    id: 'siguiente',
    contorno: [en(30.5, -10), en(40, -10), en(40, 10), en(30.5, 10)],
  };
  expect(abrirCalles([siguiente], [calle], ORIGEN)[0]).toBe(siguiente);
});

test('no cambia las casas fijas ni las que no estorban', () => {
  const casas = [casa('fija', 2, 12), casa('lejos', 4, 12)];
  const abiertas = abrirCalles(casas, [calle], ORIGEN, new Set(['fija']));
  expect(abiertas[0]).toBe(casas[0]);
  expect(abiertas[1]).toBe(casas[1]);
});
