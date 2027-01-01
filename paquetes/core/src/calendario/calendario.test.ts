import { expect, test } from 'vitest';
import { crearCalendario, esFestivo } from './calendario.ts';
import { aFecha, DIAS, deFecha, diaDeLaSemana, pascua } from './fecha.ts';

test('sabe qué día de la semana cae una fecha', () => {
  expect(diaDeLaSemana(aFecha(2026, 12, 31))).toBe('jueves');
  expect(diaDeLaSemana(aFecha(1969, 12, 31))).toBe('miercoles');
  const semana = DIAS.map((_, i) => diaDeLaSemana(aFecha(2027, 1, 4) + i));
  expect(semana).toEqual(DIAS);
});

test('calcula la Pascua, también en los años raros', () => {
  const casos = [
    [1981, 4, 19],
    [2000, 4, 23],
    [2024, 3, 31],
    [2025, 4, 20],
    [2026, 4, 5],
    [2027, 3, 28],
    [2038, 4, 25],
    [2049, 4, 18],
  ] as const;
  for (const [ano, mes, dia] of casos) expect(deFecha(pascua(ano))).toEqual({ ano, mes, dia });
});

test('un festivo se comporta como domingo y los demás días como ellos mismos', () => {
  const calendario = crearCalendario([{ mes: 1, dia: 1 }]);
  expect(calendario(aFecha(2027, 1, 1))).toBe('domingo');
  expect(calendario(aFecha(2027, 1, 2))).toBe('sabado');
  expect(calendario(aFecha(2027, 1, 1))).toBe('domingo');
});

test('uno que se corre al lunes puede pasar al otro año, y antes de empezar no existe', () => {
  const festivos = [{ mes: 12, dia: 30, alLunes: true, desde: 2026 }];
  expect(esFestivo(festivos, aFecha(2027, 1, 4))).toBe(true);
  expect(esFestivo(festivos, aFecha(2026, 12, 30))).toBe(false);
  expect(esFestivo(festivos, aFecha(2024, 12, 30))).toBe(false);
});
