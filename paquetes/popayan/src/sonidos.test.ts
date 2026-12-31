import { crearProyeccion } from '@popatown/core';
import { describe, expect, test } from 'vitest';
import { popayan } from './index.ts';
import { sonidos } from './sonidos.ts';

const { aMetros } = crearProyeccion(popayan.origen);
const claves = (objeto: object | undefined) => Object.keys(objeto ?? {}).sort();

describe('Los sonidos de Popayán', () => {
  test('Cada motor, cada canto y cada ritmo es de alguien que existe, y nadie se queda mudo', () => {
    const conMotor = Object.entries(popayan.vehiculos ?? {}).filter(
      ([, { clase }]) => clase !== 'monopatin',
    );
    expect(claves(sonidos.motores)).toEqual(claves(Object.fromEntries(conMotor)));
    expect(claves(sonidos.cantos)).toEqual(popayan.aves?.map(({ id }) => id).sort());
    expect(claves(sonidos.ritmos)).toEqual(popayan.gente?.bailes?.map(({ id }) => id).sort());
  });

  test('Los compases tienen 16 casillas, y las notas caben en ellos', () => {
    for (const [id, { bombo, palmas, semillas, bajo, marimba }] of Object.entries(
      sonidos.ritmos ?? {},
    )) {
      for (const voz of [bombo, palmas, semillas]) {
        expect(voz, id).toHaveLength(bombo.length);
        for (const compas of voz) expect(compas, id).toMatch(/^[x.]{16}$/);
      }
      for (const [casilla] of [...bajo, ...marimba]) {
        expect(casilla, id).toBeLessThan(bombo.length * 16);
      }
    }
  });

  test('Los fondos y las campanas quedan en el centro', () => {
    const sitios = [
      ...(sonidos.fondos ?? []).flatMap(({ trazado }) => trazado),
      ...(sonidos.campanas ?? []).map(({ en }) => en),
    ].map(aMetros);
    for (const { x, z } of sitios) expect(Math.hypot(x, z)).toBeLessThan(900);
  });

  test('Lo que necesita el hilo que fabrica las ondas se le puede mandar', () => {
    const { gente } = popayan;
    expect(JSON.parse(JSON.stringify({ sonidos, gente }))).toEqual({ sonidos, gente });
  });
});
