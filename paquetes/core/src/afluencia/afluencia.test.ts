import { expect, test } from 'vitest';
import type { Afluencia, Franja } from '../ciudad/contrato.ts';
import { afluenciaEn, conLluvia, correrDia, DIAS } from './afluencia.ts';

const franja = (desde: number, parte: number): Franja => ({
  desde,
  gente: parte,
  andenes: parte / 2,
  vehiculos: parte,
  parqueados: 1,
});
const habil = [franja(0, 0), franja(8, 1), franja(20, 0.4)] as const;
const afluencia: Afluencia = {
  entrada: 'lunes',
  cambio: 2,
  dias: {
    lunes: habil,
    martes: habil,
    miercoles: habil,
    jueves: habil,
    viernes: habil,
    sabado: habil,
    domingo: [franja(0, 0.2)],
  },
};
const gente = (dia: (typeof DIAS)[number], hora: number) => afluenciaEn(afluencia, dia, hora).gente;

test('en medio de una franja hay lo que ella dice, en cada cosa', () => {
  expect(afluenciaEn(afluencia, 'lunes', 12)).toEqual({
    gente: 1,
    quietos: 1,
    andenes: 0.5,
    vehiculos: 1,
    parqueados: 1,
  });
  expect(gente('lunes', 3)).toBe(0);
  expect(gente('domingo', 12)).toBe(0.2);
});

test('el cambio es poco a poco, la mitad antes y la mitad después', () => {
  expect([7, 7.5, 8, 8.5, 9].map((hora) => gente('lunes', hora))).toEqual([0, 0.25, 0.5, 0.75, 1]);
});

test('en toda la semana nunca salta, tampoco a medianoche', () => {
  const PASO = 1 / 60;
  let antes = gente('domingo', 24 - PASO);
  for (const dia of DIAS) {
    for (let minuto = 0; minuto < 24 * 60; minuto++) {
      const ahora = gente(dia, minuto * PASO);
      expect(Math.abs(ahora - antes)).toBeLessThan(0.01);
      antes = ahora;
    }
  }
});

test('los días dan la vuelta', () => {
  expect(correrDia('lunes', 1)).toBe('martes');
  expect(correrDia('domingo', 1)).toBe('lunes');
  expect(correrDia('lunes', -1)).toBe('domingo');
});

test('si llueve queda menos gente, y primero se van los que estaban quietos', () => {
  const lleno = afluenciaEn(afluencia, 'lunes', 12);
  expect(conLluvia(lleno, 0)).toBe(lleno);
  const [llovizna, aguacero] = [conLluvia(lleno, 0.3), conLluvia(lleno, 1)];
  expect(llovizna.quietos).toBeLessThan(llovizna.gente);
  expect(aguacero.quietos).toBeLessThan(0.1);
  expect(aguacero.andenes).toBeGreaterThan(0.1);
  expect(aguacero.andenes).toBeLessThan(llovizna.andenes);
  expect(aguacero.vehiculos).toBe(lleno.vehiculos);
});
