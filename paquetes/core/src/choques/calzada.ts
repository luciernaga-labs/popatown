import { ladosDe } from '../malla/planos.ts';
import { sinHilos, unir } from '../malla/poligonos.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { type Choques, crearChoques, juntarChoques } from './choques.ts';

/**
 * Lo que no deja pasar a un carro: lo mismo que a pie y, además, el borde de la calzada. Así no se sube al
 * andén ni entra a una plaza o a una calle peatonal, que no son calzada aunque queden a ras.
 */
export function crearChoquesDeCarro(
  { partes }: Pick<Relieve, 'partes'>,
  choques: Choques,
): Choques {
  const calzada = partes.filter(({ superficie, cota }) => superficie === 'calzada' && !cota);
  const muros = sinHilos(unir(calzada.flatMap(({ anillos }) => anillos))).flatMap(ladosDe);
  return juntarChoques(crearChoques({ muros, postes: [] }), choques);
}
