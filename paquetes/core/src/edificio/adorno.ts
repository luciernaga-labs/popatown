import type { Malla, Vector } from '../malla/malla.ts';
import { armar } from '../objetos/modelo.ts';
import { type Tramo, ubicar } from './tramo.ts';
import type { De } from './trazo.ts';

/** Copia las piezas en el muro. Su frente, +z, queda hacia la calle. */
export function ponerAdorno(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  { base, separacion = 0, piezas }: De<'adorno'>,
): void {
  const { posiciones, normales, colores } = armar(piezas);
  const { u, n } = tramo;
  for (let i = 0; i < posiciones.length; i += 3) {
    const [x = 0, y = 0, z = 0] = posiciones.slice(i, i + 3);
    const [nx = 0, ny = 0, nz = 0] = normales.slice(i, i + 3);
    // `u` va hacia la izquierda de quien mira, y la `x` de las piezas hacia su derecha.
    malla.posiciones.push(...ubicar(tramo, centro - x, base + y, separacion + z));
    const normal: Vector = [n.x * nz - u.x * nx, ny, n.z * nz - u.z * nx];
    malla.normales.push(...normal);
  }
  for (const color of colores) malla.colores.push(color);
}

export const topeDelAdorno = ({ base, piezas }: De<'adorno'>): number =>
  armar(piezas).posiciones.reduce(
    (tope, valor, i) => (i % 3 === 1 ? Math.max(tope, base + valor) : tope),
    base,
  );
