import { esTela } from '../ciudad/tela.ts';
import type { Malla, Vector } from '../malla/malla.ts';
import { armar } from '../objetos/modelo.ts';
import { type Tramo, ubicar } from './tramo.ts';
import type { De } from './trazo.ts';

/** Copia las piezas en el muro, menos las telas al viento: esas van en su propia malla. */
export function ponerAdorno(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  adorno: De<'adorno'>,
): void {
  const quietas = adorno.piezas.filter((pieza) => !esTela(pieza));
  copiarEnMuro(malla, tramo, centro, adorno, armar(quietas));
}

/** Lleva un modelo ya armado al muro. Su frente, +z, queda hacia la calle. */
export function copiarEnMuro(
  malla: Malla,
  tramo: Tramo,
  centro: number,
  { base, separacion = 0 }: Pick<De<'adorno'>, 'base' | 'separacion'>,
  { posiciones, normales, colores, bloques }: Malla,
): void {
  const { u, n } = tramo;
  // `u` va hacia la izquierda de quien mira, y la `x` de las piezas hacia su derecha.
  const llevar = ([x, y, z]: Vector) => ubicar(tramo, centro - x, base + y, separacion + z);
  for (const [abajo, arriba] of bloques) {
    malla.bloques.push([abajo.map(llevar), arriba.map(llevar)]);
  }
  for (let i = 0; i < posiciones.length; i += 3) {
    const x = posiciones[i] ?? 0;
    const y = posiciones[i + 1] ?? 0;
    const z = posiciones[i + 2] ?? 0;
    const en = llevar([x, y, z]);
    malla.posiciones.push(en[0], en[1], en[2]);
    const nx = normales[i] ?? 0;
    const nz = normales[i + 2] ?? 0;
    malla.normales.push(n.x * nz - u.x * nx, normales[i + 1] ?? 0, n.z * nz - u.z * nx);
  }
  for (const color of colores) malla.colores.push(color);
}
