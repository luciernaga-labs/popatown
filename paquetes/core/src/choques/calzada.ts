import { ladosDe } from '../malla/planos.ts';
import { sinHilos, unir } from '../malla/poligonos.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { type Choques, crearChoques, juntarChoques } from './choques.ts';

/**
 * Lo mismo que frena a quien camina y, además, el borde de la calzada. Es solo para repartir los parqueados: quien
 * juega sí se puede subir al andén.
 */
export function crearChoquesDeCalzada(
  { partes }: Pick<Relieve, 'partes'>,
  choques: Choques,
): Choques {
  const calzada = partes.filter(({ superficie, cota }) => superficie === 'calzada' && !cota);
  const muros = sinHilos(unir(calzada.flatMap(({ anillos }) => anillos))).flatMap(ladosDe);
  return juntarChoques(crearChoques({ muros, postes: [] }), choques);
}
