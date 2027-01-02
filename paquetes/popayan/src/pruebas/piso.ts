import { type Punto, parteEn as parteDelPiso, restar } from '@popatown/core';
import { proyeccion, relieve } from './ciudad.ts';

// Para las pruebas: qué se pisa en cada punto y en qué termina una zona después de repartir el piso.

export const { aMetros } = proyeccion;
const { partes } = relieve;
export const pisoEn = (en: Punto) => parteDelPiso(partes, en);
export const area = (anillos: readonly (readonly Punto[])[]) =>
  Math.abs(
    anillos.reduce(
      (total, anillo) =>
        total +
        anillo.reduce((suma, a, i) => {
          const b = anillo[(i + 1) % anillo.length] ?? a;
          return suma + (a.x * b.z - b.x * a.z) / 2;
        }, 0),
      0,
    ),
  );
/** Qué parte de una zona termina en esas superficies. */
export const parteEn = (contorno: readonly Punto[], ...superficies: readonly string[]) => {
  const suyas = partes
    .filter(({ superficie }) => superficies.includes(superficie))
    .flatMap(({ anillos }) => anillos);
  return 1 - area(restar([contorno], suyas)) / area([contorno]);
};
