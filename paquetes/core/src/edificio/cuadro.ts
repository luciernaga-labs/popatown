import type { Edificio, Estilo } from '../ciudad/contrato.ts';
import { Malla } from '../malla/malla.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { type Apoyos, subir } from './apoyo.ts';
import { type Gasto, medirGasto } from './desgaste.ts';
import { ponerEdificio } from './edificio.ts';

/** Junta en una sola malla los edificios de un cuadro de la ciudad, cada uno a su altura. */
export function levantarCuadro(
  edificios: readonly Edificio[],
  estilo: Estilo,
  proyeccion: Proyeccion,
  terrenoEn: (punto: Punto) => number,
  apoyos: Apoyos,
): { readonly malla: Malla; readonly gasto: Gasto } {
  const malla = new Malla();
  /** Queda vacío si la ciudad no tiene desgaste. */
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
  return { malla, gasto };
}
