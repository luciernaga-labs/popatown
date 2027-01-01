import type { Festivo } from '@popatown/core';

/**
 * Los festivos de Colombia: la Ley 51 de 1983 y, desde 2026, la Virgen de Chiquinquirá (Ley 2578 de 2026, artículo
 * 6). Esa ley está demandada ante la Corte Constitucional: si la tumban, se quita su renglón.
 */
export const festivos: readonly Festivo[] = [
  { mes: 1, dia: 1 },
  { mes: 1, dia: 6, alLunes: true },
  { mes: 3, dia: 19, alLunes: true },
  // Jueves y Viernes Santo.
  { trasPascua: -3 },
  { trasPascua: -2 },
  { mes: 5, dia: 1 },
  // Ascensión, Corpus Christi y Sagrado Corazón: ya van corridos al lunes.
  { trasPascua: 43 },
  { trasPascua: 64 },
  { trasPascua: 71 },
  { mes: 6, dia: 29, alLunes: true },
  { mes: 7, dia: 9, alLunes: true, desde: 2026 },
  { mes: 7, dia: 20 },
  { mes: 8, dia: 7 },
  { mes: 8, dia: 15, alLunes: true },
  { mes: 10, dia: 12, alLunes: true },
  { mes: 11, dia: 1, alLunes: true },
  { mes: 11, dia: 11, alLunes: true },
  { mes: 12, dia: 8 },
  { mes: 12, dia: 25 },
];
