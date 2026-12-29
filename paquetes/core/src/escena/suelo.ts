import type { Mesh } from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { repartirSuelo } from '../suelo/repartir.ts';
import { ponerSuelo } from '../suelo/suelo.ts';
import { aMesh } from './geometria.ts';

export function crearSuelo(ciudad: Ciudad, proyeccion: Proyeccion): Mesh {
  const malla = new Malla();
  ponerSuelo(malla, repartirSuelo(ciudad, proyeccion), ciudad.estilo);
  return aMesh(malla);
}
