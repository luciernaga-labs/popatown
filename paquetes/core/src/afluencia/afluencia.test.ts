import { expect, test } from 'vitest';
import { crearCalendario } from '../calendario/calendario.ts';
import { DIAS } from '../calendario/fecha.ts';
import type { Afluencia, Dia, Franja } from '../ciudad/contrato.ts';
import { afluenciaEn, conLluvia } from './afluencia.ts';

const franja = (desde: number, parte: number): Franja => ({
  desde,
  gente: parte,
  andenes: parte / 2,
  vehiculos: parte,
  parqueados: 1,
});
const habil = [franja(0, 0), franja(8, 1), franja(20, 0.4)] as const;
const afluencia: Afluencia = {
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
const calendario = crearCalendario();
/** El 5 de enero de 1970 fue lunes. */
const en = (dia: Dia, hora: number) =>
  afluenciaEn(afluencia, calendario, 4 + DIAS.indexOf(dia), hora);
const gente = (dia: Dia, hora: number) => en(dia, hora).gente;

test('en medio de una franja hay lo que ella dice, en cada cosa', () => {
  expect(en('lunes', 12)).toEqual({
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

test('un festivo es como un domingo, y la víspera baja hacia él', () => {
  // El martes 6 de enero de 1970.
  const conFestivo = crearCalendario([{ mes: 1, dia: 6 }]);
  expect(afluenciaEn(afluencia, conFestivo, 5, 12).gente).toBe(0.2);
  expect(afluenciaEn(afluencia, conFestivo, 4, 23.999).gente).toBeCloseTo(0.3);
  expect(afluenciaEn(afluencia, conFestivo, 6, 12).gente).toBe(1);
});

test('si llueve queda menos gente, y primero se van los que estaban quietos', () => {
  const lleno = en('lunes', 12);
  expect(conLluvia(lleno, 0)).toBe(lleno);
  const [llovizna, aguacero] = [conLluvia(lleno, 0.3), conLluvia(lleno, 1)];
  expect(llovizna.quietos).toBeLessThan(llovizna.gente);
  expect(aguacero.quietos).toBeLessThan(0.1);
  expect(aguacero.andenes).toBeGreaterThan(0.1);
  expect(aguacero.andenes).toBeLessThan(llovizna.andenes);
  expect(aguacero.vehiculos).toBe(lleno.vehiculos);
});
