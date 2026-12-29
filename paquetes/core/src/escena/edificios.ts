import { Mesh } from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import { type Gasto, medirGasto } from '../edificio/desgaste.ts';
import { ponerEdificio } from '../edificio/edificio.ts';
import { Malla } from '../malla/malla.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { aGeometria, crearMaterial } from './geometria.ts';
import { envejecer } from './muros.ts';

/** Une todos los edificios en una malla. */
export function crearEdificios({ edificios, estilo }: Ciudad, proyeccion: Proyeccion): Mesh {
  const malla = new Malla();
  const gasto: Gasto = { largo: [], parte: [] };
  for (const edificio of edificios) {
    ponerEdificio(malla, edificio, estilo, proyeccion);
    if (estilo.desgaste) medirGasto(gasto, malla, edificio.fachada?.desgaste ?? 1);
  }
  const [geometria, material] = [aGeometria(malla), crearMaterial()];
  if (estilo.desgaste) envejecer(geometria, material, gasto, estilo.desgaste);
  return new Mesh(geometria, material);
}
