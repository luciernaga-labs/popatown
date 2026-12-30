import { rodea } from '../malla/poligonos.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { ParteDeSuelo } from './repartir.ts';

export const parteEn = (partes: readonly ParteDeSuelo[], punto: Punto) =>
  partes.find(({ anillos }) => anillos.filter((anillo) => rodea(anillo, punto)).length % 2 === 1);

/** Altura del piso sobre el terreno en ese punto, en metros. */
export const nivelEn = (partes: readonly ParteDeSuelo[], punto: Punto): number =>
  parteEn(partes, punto)?.nivel ?? 0;
