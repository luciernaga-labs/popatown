import { crearAzar } from '../azar/azar.ts';
import type { Arbol, Especie } from '../ciudad/contrato.ts';
import { type Follaje, Taller } from './follaje.ts';
import { PORTES } from './portes.ts';

/** Levanta un árbol con el pie en el cero. El mismo id da siempre el mismo árbol. */
export function levantarArbol(arbol: Arbol, especie: Especie): Follaje {
  const taller = new Taller();
  const azar = crearAzar(0, 'arbol', arbol.id);
  PORTES[especie.porte]({ taller, medidas: arbol, especie, azar });
  return taller.terminar(crearAzar(0, 'hojas', arbol.id));
}
