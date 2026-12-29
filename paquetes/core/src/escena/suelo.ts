import type { Mesh } from 'three';
import type { Estilo } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';
import { ponerSuelo } from '../suelo/suelo.ts';
import { aMesh } from './geometria.ts';

export function crearSuelo(partes: readonly ParteDeSuelo[], estilo: Estilo): Mesh {
  const malla = new Malla();
  ponerSuelo(malla, partes, estilo);
  return aMesh(malla);
}
