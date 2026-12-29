import { rodea } from '../malla/poligonos.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { ParteDeSuelo } from './repartir.ts';

/** Altura del piso en ese punto, en metros. */
export function nivelEn(partes: readonly ParteDeSuelo[], punto: Punto): number {
  const debajo = partes.find(
    ({ anillos }) => anillos.filter((anillo) => rodea(anillo, punto)).length % 2 === 1,
  );
  return debajo?.nivel ?? 0;
}
