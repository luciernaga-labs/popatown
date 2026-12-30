import { Group, Mesh } from 'three';
import type { Ciudad, Edificio } from '../ciudad/contrato.ts';
import { type Apoyos, subir } from '../edificio/apoyo.ts';
import { type Gasto, medirGasto } from '../edificio/desgaste.ts';
import { ponerEdificio } from '../edificio/edificio.ts';
import { cajaDe } from '../malla/cajas.ts';
import { Malla } from '../malla/malla.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { aGeometria, crearMaterial } from './geometria.ts';
import { envejecer, ponerGasto } from './muros.ts';

/** Metros. Con cuadros más chicos se descartan más triángulos, pero cada uno suma una llamada. */
const LADO_DEL_CUADRO = 75;

/**
 * Una malla por cuadro de la ciudad: Three.js solo descarta mallas enteras, así que con una sola se
 * dibujaría toda en cada cuadro de la pantalla y en cada sombra. Todas comparten el material.
 */
export function crearEdificios(
  { edificios, estilo }: Ciudad,
  proyeccion: Proyeccion,
  { terrenoEn }: Pick<Relieve, 'terrenoEn'>,
  apoyos: Apoyos,
): Group {
  const material = crearMaterial();
  if (estilo.desgaste) envejecer(material, estilo.desgaste);
  const grupo = new Group();
  for (const vecinos of repartirEnCuadros(edificios, proyeccion)) {
    const malla = new Malla();
    const gasto: Gasto = { largo: [], alto: [], parte: [] };
    for (const edificio of vecinos) {
      const desde = malla.posiciones.length;
      ponerEdificio(malla, edificio, estilo, proyeccion);
      const apoyo = apoyos(edificio.id);
      subir(malla, desde, apoyo);
      if (!estilo.desgaste) continue;
      // Sobre una zona de altura fija, el piso es ella y no el terreno que tapa.
      const pisoEn = apoyo.pie === apoyo.base ? () => apoyo.base : terrenoEn;
      medirGasto(gasto, malla, edificio.fachada?.desgaste ?? 1, pisoEn);
    }
    const geometria = aGeometria(malla);
    if (estilo.desgaste) ponerGasto(geometria, gasto);
    grupo.add(new Mesh(geometria, material));
  }
  return grupo;
}

/** Cada edificio va entero al cuadro donde cae su centro. */
function repartirEnCuadros(
  edificios: readonly Edificio[],
  proyeccion: Proyeccion,
): Iterable<readonly Edificio[]> {
  const cuadros = new Map<string, Edificio[]>();
  for (const edificio of edificios) {
    const { x0, x1, z0, z1 } = cajaDe(edificio.contorno.map(proyeccion.aMetros));
    const clave = [x0 + x1, z0 + z1].map((doble) => Math.floor(doble / 2 / LADO_DEL_CUADRO)).join();
    const vecinos = cuadros.get(clave);
    if (vecinos) vecinos.push(edificio);
    else cuadros.set(clave, [edificio]);
  }
  return cuadros.values();
}
