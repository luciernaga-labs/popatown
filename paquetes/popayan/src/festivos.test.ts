import { aFecha, crearCalendario, diaDeLaSemana } from '@popatown/core';
import { expect, test } from 'vitest';
import { festivos } from './festivos.ts';

/** Todos los festivos de cada año, comparados con calendarios publicados. El del 9 de julio empezó en 2026. */
const PUBLICADOS = {
  2024: '1-1 1-8 3-25 3-28 3-29 5-1 5-13 6-3 6-10 7-1 7-20 8-7 8-19 10-14 11-4 11-11 12-8 12-25',
  // San Pedro y el Sagrado Corazón cayeron el mismo lunes.
  2025: '1-1 1-6 3-24 4-17 4-18 5-1 6-2 6-23 6-30 7-20 8-7 8-18 10-13 11-3 11-17 12-8 12-25',
  2026: '1-1 1-12 3-23 4-2 4-3 5-1 5-18 6-8 6-15 6-29 7-13 7-20 8-7 8-17 10-12 11-2 11-16 12-8 12-25',
  2027: '1-1 1-11 3-22 3-25 3-26 5-1 5-10 5-31 6-7 7-5 7-12 7-20 8-7 8-16 10-18 11-1 11-15 12-8 12-25',
};

test.each(Object.entries(PUBLICADOS))('los festivos de %s son los de Colombia', (texto, lista) => {
  const ano = Number(texto);
  const calendario = crearCalendario(festivos);
  const fechas = lista.split(' ').map((uno) => {
    const [mes = 0, dia = 0] = uno.split('-').map(Number);
    return aFecha(ano, mes, dia);
  });
  const descansan = new Set<number>();
  for (let fecha = aFecha(ano, 1, 1); fecha < aFecha(ano + 1, 1, 1); fecha++) {
    if (calendario(fecha) === 'domingo') descansan.add(fecha);
  }
  for (const fecha of fechas) expect(descansan, `${fecha}`).toContain(fecha);
  const entreSemana = (fecha: number) => diaDeLaSemana(fecha) !== 'domingo';
  expect([...descansan].filter(entreSemana)).toEqual(fechas.filter(entreSemana));
});
