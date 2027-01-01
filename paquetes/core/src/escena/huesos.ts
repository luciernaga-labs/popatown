import { type Matrix4, Vector3 } from 'three';
import type { Hueso } from '../gente/andar.ts';

// Corre en cada cuadro por cada hueso: se usan siempre los mismos tres.
const lado = new Vector3();
const arriba = new Vector3();
const frente = new Vector3();

/** Gira la matriz como el hueso y la deja en el origen. Endereza el frente, que no siempre va en ángulo recto. */
export function orientarHueso(matriz: Matrix4, hueso: Hueso): Matrix4 {
  arriba.set(...hueso.arriba);
  lado.crossVectors(arriba, frente.set(...hueso.frente)).normalize();
  frente.crossVectors(lado, arriba);
  return matriz.makeBasis(lado, arriba, frente);
}
