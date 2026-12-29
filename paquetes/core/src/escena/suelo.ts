import { Mesh } from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';
import { ponerSuelo } from '../suelo/suelo.ts';
import { aGeometria, crearMaterial } from './geometria.ts';
import { pintarPisos } from './pisos.ts';

export function crearSuelo(
  partes: readonly ParteDeSuelo[],
  { estilo, dibujos = {} }: Ciudad,
): Mesh {
  const malla = new Malla();
  const tendido = ponerSuelo(malla, partes, estilo, dibujos);
  const [geometria, material] = [aGeometria(malla), crearMaterial()];
  pintarPisos(geometria, material, tendido, Object.values(dibujos));
  return new Mesh(geometria, material);
}
