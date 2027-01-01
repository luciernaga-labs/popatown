import type { Afluencia, Mezcla, Pesos } from '@popatown/core';

/**
 * Quién se ve a cada hora. Todo es estimado: no hay conteos ni nadie lo ha confirmado. Los números se comparan con
 * los `peso` de `gente.ts`, que suman 13,8 y son los de quien no aparece aquí: 3,5 es lo de un adulto cualquiera.
 * No cuenta las vacaciones de los colegios.
 */
type Mezclas = readonly [Mezcla, ...Mezcla[]];

const sinColegio: Pesos = { colegial: 0, colegiala: 0 };
const pocosMayores: Pesos = { mayor: 0.3, 'mayor-sombrero': 0.1, 'mujer-mayor': 0.2 };
const mayoresEnLasBancas: Pesos = { mayor: 7, 'mayor-sombrero': 2.5, 'mujer-mayor': 4.5 };
const jovenes: Pesos = { estudiante: 7, bailarina: 1.5, bailarin: 1.5 };
/** Los niños caminan con alguien. En las bancas solo están los que ya tienen su puesto junto a un adulto. */
const ninos = (peso: number): Pesos => ({ nino: peso, nina: peso });
const SIN_NINOS = ninos(0);

const deNoche = { ...sinColegio, ...pocosMayores, estudiante: 3 };

const habil: Mezclas = [
  { desde: 0, pesos: deNoche },
  // A estudiar y a trabajar.
  {
    desde: 5,
    pesos: {
      ...pocosMayores,
      colegial: 5,
      colegiala: 5,
      estudiante: 6,
      oficinista: 1.5,
      'mujer-oficinista': 1.5,
    },
  },
  {
    desde: 8.5,
    pesos: { colegial: 0.1, colegiala: 0.1, estudiante: 1.5, mayor: 2.5, 'mujer-mayor': 1.8 },
    sentados: mayoresEnLasBancas,
  },
  // Salen a almorzar, y salen los colegios de la mañana.
  {
    desde: 11.75,
    pesos: {
      colegial: 2.5,
      colegiala: 2.5,
      estudiante: 2.5,
      oficinista: 6,
      'mujer-oficinista': 6,
      mayor: 0.8,
      'mujer-mayor': 0.5,
    },
  },
  {
    desde: 14,
    pesos: { colegial: 0.2, colegiala: 0.2, mayor: 2, 'mujer-mayor': 1.5 },
    sentados: mayoresEnLasBancas,
  },
  // La salida de la tarde.
  {
    desde: 16.75,
    pesos: {
      ...pocosMayores,
      colegial: 2.5,
      colegiala: 2.5,
      estudiante: 6,
      oficinista: 2.5,
      'mujer-oficinista': 2.5,
    },
  },
  { desde: 18.5, pesos: { ...sinColegio, ...pocosMayores, ...jovenes } },
  { desde: 22, pesos: deNoche },
];

/** Sábados, domingos y festivos: sin colegio ni oficina. */
const deDescanso: Mezclas = [
  { desde: 0, pesos: deNoche },
  { desde: 5, pesos: { ...sinColegio, estudiante: 1, mayor: 3, 'mujer-mayor': 3 } },
  // Familias.
  {
    desde: 9,
    pesos: { ...sinColegio, ...ninos(6), estudiante: 1 },
    sentados: { ...mayoresEnLasBancas, ...SIN_NINOS },
  },
  {
    desde: 14,
    pesos: { ...sinColegio, ...ninos(8), estudiante: 1.2 },
    sentados: { mayor: 3, 'mujer-mayor': 2.5, ...SIN_NINOS },
  },
  {
    desde: 18.5,
    pesos: { ...sinColegio, ...pocosMayores, ...jovenes, ...ninos(1) },
    sentados: SIN_NINOS,
  },
  { desde: 21, pesos: deNoche },
];

export const mezcla: NonNullable<Afluencia['mezcla']> = {
  lunes: habil,
  martes: habil,
  miercoles: habil,
  jueves: habil,
  viernes: habil,
  sabado: deDescanso,
  domingo: deDescanso,
};
