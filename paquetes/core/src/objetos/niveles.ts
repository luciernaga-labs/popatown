import type { Modelo } from '../ciudad/contrato.ts';
import { armar } from './modelo.ts';

/** En celular las versiones simples empiezan más cerca. */
const RECORTE_EN_CELULAR = 0.7;

/** Qué versión se dibuja a esa distancia: 0 es la completa. */
export function escogerNivel({ lejos = [] }: Modelo, distancia: number, tactil: boolean): number {
  const recorte = tactil ? RECORTE_EN_CELULAR : 1;
  // Sin listas de paso: se pregunta por cada objeto de la ciudad en cada cuadro.
  let nivel = 0;
  for (const { desde } of lejos) if (distancia >= desde * recorte) nivel++;
  return nivel;
}

/** De la versión completa a la más simple. */
export const versionesDe = ({ piezas, lejos = [] }: Modelo) => [
  piezas,
  ...lejos.map((version) => version.piezas),
];

export const triangulosPorNivel = (modelo: Modelo): number[] =>
  versionesDe(modelo).map((piezas) => armar(piezas).posiciones.length / 9);
