import type { Ciudad } from '../ciudad/contrato.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { parteEn } from './nivel.ts';
import type { ParteDeSuelo } from './parte.ts';
import { type PuentePuesto, ponerPuentes } from './puentes.ts';
import { abrirPiso } from './recortado.ts';
import { repartirSuelo } from './repartir.ts';
import { crearTerreno, type TerrenoPuesto } from './terreno.ts';

/** El piso de la ciudad y a qué altura queda. Nadie más la calcula: así nada se hunde ni flota. */
export interface Relieve extends TerrenoPuesto {
  readonly partes: readonly ParteDeSuelo[];
  readonly puentes: readonly PuentePuesto[];
  /**
   * Metros sobre el origen a los que se paran los pies: el terreno y el escalón, o la altura fija de la zona.
   * Con `arriba`, el piso del puente que pase por ahí.
   */
  alturaEn(punto: Punto, arriba?: boolean): number;
}

export function crearRelieve(ciudad: Ciudad, proyeccion: Proyeccion): Relieve {
  const partes = ciudad.piso
    ? abrirPiso(ciudad.piso, ciudad, proyeccion)
    : repartirSuelo(ciudad, proyeccion);
  const terreno = crearTerreno(ciudad.terreno, proyeccion);
  const puentes = ponerPuentes(ciudad.puentes ?? [], proyeccion);
  return {
    ...terreno,
    partes,
    puentes,
    alturaEn(punto, arriba = false) {
      if (arriba) {
        for (const puente of puentes) {
          const altura = puente.alturaEn(punto);
          if (altura !== undefined) return altura;
        }
      }
      const parte = parteEn(partes, punto);
      return parte?.cota?.(punto) ?? terreno.terrenoEn(punto) + (parte?.nivel ?? 0);
    },
  };
}

/**
 * A qué altura va el pie de un árbol: en el terreno, o en su piso si está más abajo. En lo más alto se queda en el
 * terreno, con el tronco enterrado, y en el agua también: ahí el árbol es de la orilla.
 */
export function pieDeArbol(
  { partes, alturaEn, terrenoEn }: Pick<Relieve, 'partes' | 'alturaEn' | 'terrenoEn'>,
  punto: Punto,
): number {
  const terreno = terrenoEn(punto);
  const parte = parteEn(partes, punto);
  return !parte || parte.superficie === 'agua' ? terreno : Math.min(terreno, alturaEn(punto));
}
