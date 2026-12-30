import type { Ciudad } from '../ciudad/contrato.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { parteEn } from './nivel.ts';
import { type PuentePuesto, ponerPuentes } from './puentes.ts';
import { type ParteDeSuelo, repartirSuelo } from './repartir.ts';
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
  const partes = repartirSuelo(ciudad, proyeccion);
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
