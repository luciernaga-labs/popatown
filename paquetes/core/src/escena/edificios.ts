import { Mesh } from 'three';
import type { Ciudad } from '../ciudad/contrato.ts';
import { type Apoyos, subir } from '../edificio/apoyo.ts';
import { type Gasto, medirGasto } from '../edificio/desgaste.ts';
import { ponerEdificio } from '../edificio/edificio.ts';
import { Malla } from '../malla/malla.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { aGeometria, crearMaterial } from './geometria.ts';
import { envejecer } from './muros.ts';

/** Une todos los edificios en una malla. */
export function crearEdificios(
  { edificios, estilo }: Ciudad,
  proyeccion: Proyeccion,
  { terrenoEn }: Pick<Relieve, 'terrenoEn'>,
  apoyos: Apoyos,
): Mesh {
  const malla = new Malla();
  const gasto: Gasto = { largo: [], alto: [], parte: [] };
  for (const edificio of edificios) {
    const desde = malla.posiciones.length;
    ponerEdificio(malla, edificio, estilo, proyeccion);
    const apoyo = apoyos(edificio.id);
    subir(malla, desde, apoyo);
    if (!estilo.desgaste) continue;
    // Sobre una zona de altura fija, el piso es ella y no el terreno que tapa.
    const pisoEn = apoyo.pie === apoyo.base ? () => apoyo.base : terrenoEn;
    medirGasto(gasto, malla, edificio.fachada?.desgaste ?? 1, pisoEn);
  }
  const [geometria, material] = [aGeometria(malla), crearMaterial()];
  if (estilo.desgaste) envejecer(geometria, material, gasto, estilo.desgaste);
  return new Mesh(geometria, material);
}
