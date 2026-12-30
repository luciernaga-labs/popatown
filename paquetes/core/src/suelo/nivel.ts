import { type Caja, cajaDe } from '../malla/cajas.ts';
import { type Anillo, rodea } from '../malla/poligonos.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { ParteDeSuelo } from './repartir.ts';

/** Se pregunta por miles de puntos y casi todos quedan lejos de cada anillo: su caja se mide una sola vez. */
const cajas = new WeakMap<Anillo, Caja>();

function loRodea(anillo: Anillo, punto: Punto): boolean {
  let caja = cajas.get(anillo);
  if (!caja) {
    caja = cajaDe(anillo);
    cajas.set(anillo, caja);
  }
  const { x, z } = punto;
  if (x < caja.x0 || x > caja.x1 || z < caja.z0 || z > caja.z1) return false;
  return rodea(anillo, punto);
}

export const parteEn = (partes: readonly ParteDeSuelo[], punto: Punto) =>
  partes.find(({ anillos }) => {
    let adentro = false;
    for (const anillo of anillos) if (loRodea(anillo, punto)) adentro = !adentro;
    return adentro;
  });

/** Altura del piso sobre el terreno en ese punto, en metros. */
export const nivelEn = (partes: readonly ParteDeSuelo[], punto: Punto): number =>
  parteEn(partes, punto)?.nivel ?? 0;
