import { Group, Mesh } from 'three';
import type { Ciudad, Edificio } from '../ciudad/contrato.ts';
import type { Apoyos } from '../edificio/apoyo.ts';
import { empezarCuadro } from '../edificio/cuadro.ts';
import type { Estimar } from '../estimadas/estimar.ts';
import { type Caja, cajaDe } from '../malla/cajas.ts';
import { Malla } from '../malla/malla.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { aGeometria, crearMaterial } from './geometria.ts';
import { crearHojas } from './hojas.ts';
import { envejecer, ponerGasto } from './muros.ts';
import { compartirPuntas } from './puntas.ts';

/** Metros. Con cuadros más chicos se descartan más triángulos, pero cada uno suma una llamada. */
const LADO_DEL_CUADRO = 75;

export interface Edificios {
  /** Tiene la malla de todos los cuadros desde el comienzo, vacía hasta que se levanta. */
  readonly grupo: Group;
  /**
   * Levanta los cuadros que falten, o solo los que cumplan `cuales`. Un cuadro aparece cuando tiene todas sus
   * casas. Después de cada casa llama a `ceder`, con la parte que lleva.
   */
  levantar(
    ceder: (parte: number) => Promise<void>,
    cuales?: (caja: Caja) => boolean,
  ): Promise<void>;
}

/**
 * Una malla por cuadro de la ciudad: Three.js solo descarta mallas enteras, así que con una sola se
 * dibujaría toda en cada cuadro de la pantalla y en cada sombra. Todas comparten el material.
 */
export function crearEdificios(
  { edificios, estilo }: Ciudad,
  proyeccion: Proyeccion,
  { terrenoEn }: Pick<Relieve, 'terrenoEn'>,
  apoyos: Apoyos,
  estimar: Estimar = (edificio) => edificio,
): Edificios {
  const material = crearMaterial();
  const modelos = Object.values(estilo.hojas ?? {});
  const hojas = estilo.desgaste && modelos.length > 0 ? crearHojas(modelos) : undefined;
  if (estilo.desgaste) envejecer(material, estilo.desgaste, hojas);
  const grupo = new Group();
  // Vacía, pero con los mismos datos que tendrán: de eso depende el programa que arma la tarjeta.
  const vacia = aGeometria(new Malla());
  if (estilo.desgaste) ponerGasto(vacia, { largo: [], alto: [], parte: [] });
  const faltan = new Set(
    repartirEnCuadros(edificios, proyeccion).map((vecinos) => {
      const mesh = new Mesh(vacia, material);
      mesh.visible = false;
      mesh.castShadow = mesh.receiveShadow = true;
      grupo.add(mesh);
      const caja = cajaDe(vecinos.flatMap(({ contorno }) => contorno.map(proyeccion.aMetros)));
      return { vecinos, mesh, caja };
    }),
  );
  return {
    grupo,
    async levantar(ceder, cuales = () => true) {
      await hojas?.pintar(() => ceder(0));
      const ahora = [...faltan].filter(({ caja }) => cuales(caja));
      for (const [i, cuadro] of ahora.entries()) {
        const { vecinos, mesh } = cuadro;
        const avanzar = (parte: number) => ceder((i + parte) / ahora.length);
        const { malla, gasto, poner } = empezarCuadro(estilo, proyeccion, terrenoEn, apoyos);
        for (const [cual, edificio] of vecinos.entries()) {
          poner(estimar(edificio));
          await avanzar((cual + 1) / vecinos.length);
        }
        const geometria = aGeometria(malla);
        if (estilo.desgaste) ponerGasto(geometria, gasto);
        await avanzar(1);
        mesh.geometry = compartirPuntas(geometria);
        mesh.visible = true;
        faltan.delete(cuadro);
        await avanzar(1);
      }
    },
  };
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
