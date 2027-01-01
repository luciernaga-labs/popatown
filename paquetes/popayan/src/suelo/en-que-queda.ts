import { crearProyeccion, type Punto, repartirSuelo, restar } from '@popatown/core';
import { popayan } from '../index.ts';

// Para las pruebas: en qué termina una zona después de repartir el piso.

const proyeccion = crearProyeccion(popayan.origen);
export const { aMetros } = proyeccion;
const partes = repartirSuelo(popayan, proyeccion);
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
