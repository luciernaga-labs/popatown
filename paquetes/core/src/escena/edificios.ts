import type { Mesh } from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import { ponerEdificio } from '../edificio/edificio.ts';
import { Malla } from '../malla/malla.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { aMesh } from './geometria.ts';

/** Une todos los edificios en una malla. */
export function crearEdificios({ edificios, estilo }: Ciudad, proyeccion: Proyeccion): Mesh {
  const malla = new Malla();
  for (const edificio of edificios) ponerEdificio(malla, edificio, estilo, proyeccion);
  return aMesh(malla);
}
