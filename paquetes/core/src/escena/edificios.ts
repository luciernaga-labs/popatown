import { Group, Mesh } from 'three';
import type { Ciudad, Edificio } from '../ciudad/contrato.ts';
import type { Apoyos } from '../edificio/apoyo.ts';
import { levantarCuadro } from '../edificio/cuadro.ts';
import { cajaDe } from '../malla/cajas.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { aGeometria, crearMaterial } from './geometria.ts';
import { envejecer, ponerGasto } from './muros.ts';

/** Metros. Con cuadros más chicos se descartan más triángulos, pero cada uno suma una llamada. */
const LADO_DEL_CUADRO = 75;

/**
 * Una malla por cuadro de la ciudad: Three.js solo descarta mallas enteras, así que con una sola se
 * dibujaría toda en cada cuadro de la pantalla y en cada sombra. Todas comparten el material. Entre un
 * cuadro y otro llama a `ceder`, con la parte que lleva.
 */
export async function crearEdificios(
  { edificios, estilo }: Ciudad,
  proyeccion: Proyeccion,
  { terrenoEn }: Pick<Relieve, 'terrenoEn'>,
  apoyos: Apoyos,
  ceder: (parte: number) => Promise<void>,
): Promise<Group> {
  const material = crearMaterial();
  if (estilo.desgaste) envejecer(material, estilo.desgaste);
  const grupo = new Group();
  const cuadros = repartirEnCuadros(edificios, proyeccion);
  for (const [i, vecinos] of cuadros.entries()) {
    const { malla, gasto } = levantarCuadro(vecinos, estilo, proyeccion, terrenoEn, apoyos);
    const geometria = aGeometria(malla);
    if (estilo.desgaste) ponerGasto(geometria, gasto);
    grupo.add(new Mesh(geometria, material));
    await ceder((i + 1) / cuadros.length);
  }
  return grupo;
}

/** Cada edificio va entero al cuadro donde cae su centro. */
function repartirEnCuadros(
  edificios: readonly Edificio[],
  proyeccion: Proyeccion,
): (readonly Edificio[])[] {
  const cuadros = new Map<string, Edificio[]>();
  for (const edificio of edificios) {
    const { x0, x1, z0, z1 } = cajaDe(edificio.contorno.map(proyeccion.aMetros));
    const clave = [x0 + x1, z0 + z1].map((doble) => Math.floor(doble / 2 / LADO_DEL_CUADRO)).join();
    const vecinos = cuadros.get(clave);
    if (vecinos) vecinos.push(edificio);
    else cuadros.set(clave, [edificio]);
  }
  return [...cuadros.values()];
}
