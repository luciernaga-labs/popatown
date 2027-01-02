import { aFecha, crearCalendario } from '@popatown/core';
import { popayan } from '@popatown/popayan';
import { expect, test } from 'vitest';
import { decirHora, fechaLocal, horaLocal, leerFecha, leerHora } from './hora.ts';

test('lee la hora de la dirección', () => {
  expect(leerHora('17:30')).toBe(17.5);
  expect(leerHora('6')).toBe(6);
  expect(leerHora('00:00')).toBe(0);
  for (const mala of [null, '', '24', '9:75', 'tarde', '-3']) {
    expect(leerHora(mala)).toBeUndefined();
  }
});

test.each([
  [0.1, 'las 12:06 de la noche'],
  [1, 'la 1:00 de la mañana'],
  [9.05, 'las 9:03 de la mañana'],
  [12.5, 'las 12:30 de la tarde'],
  [13.25, 'la 1:15 de la tarde'],
  [18.25, 'las 6:15 de la tarde'],
  [19, 'las 7:00 de la noche'],
])('dice %s como «%s»', (hora, texto) => {
  expect(decirHora(hora)).toBe(texto);
});

test('sabe qué hora es en Popayán', () => {
  const enPopayan = (fecha: string) => horaLocal(new Date(fecha), -5);
  expect(enPopayan('2026-12-30T19:30:00Z')).toBe(14.5);
  expect(enPopayan('2026-12-31T02:15:00Z')).toBe(21.25);
  expect(enPopayan('2026-12-31T05:00:00Z')).toBe(0);
});

const calendario = crearCalendario(popayan.festivos);
/** El jueves 31 de diciembre de 2026. */
const HOY = aFecha(2026, 12, 31);
const leer = (texto: string | null, hoy = HOY) => leerFecha(texto, hoy, calendario);

test('lee el día de la dirección, con tilde o sin ella', () => {
  expect(leer('jueves')).toBe(HOY);
  expect(leer('Sábado')).toBe(aFecha(2027, 1, 2));
  expect(leer('DOMINGO')).toBe(aFecha(2027, 1, 3));
  for (const malo of [null, '', 'sab', 'sunday', '3']) expect(leer(malo)).toBeUndefined();
});

test('un día de la semana no cae en festivo, y «festivo» no cae domingo', () => {
  expect(leer('festivo')).toBe(aFecha(2027, 1, 1));
  expect(leer('viernes')).toBe(aFecha(2027, 1, 8));
  // El 8 de diciembre de 2024 fue domingo.
  expect(leer('festivo', aFecha(2024, 12, 1))).toBe(aFecha(2024, 12, 25));
});

test('lee una fecha completa, si existe', () => {
  expect(leer('2027-03-25')).toBe(aFecha(2027, 3, 25));
  for (const mala of ['2027-02-31', '2027-13-01', '27-3-25', '0000-00-00']) {
    expect(leer(mala)).toBeUndefined();
  }
});

test('sabe qué fecha es en Popayán', () => {
  const enPopayan = (fecha: string) => fechaLocal(new Date(fecha), -5);
  expect(enPopayan('2026-12-30T19:30:00Z')).toBe(aFecha(2026, 12, 30));
  // Allá todavía es 31 de diciembre aunque en la hora universal ya sea enero.
  expect(enPopayan('2027-01-01T04:59:00Z')).toBe(HOY);
  expect(enPopayan('2027-01-01T05:00:00Z')).toBe(aFecha(2027, 1, 1));
});
