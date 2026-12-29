import type { Punto } from '../mapa/proyeccion.ts';
import type { Malla, Vector } from './malla.ts';
import { type Anillo, triangular } from './poligonos.ts';

const ARRIBA: Vector = [0, 1, 0];
const ABAJO: Vector = [0, -1, 0];

/** Un piso o, si mira hacia abajo, un cielo raso. */
export function ponerPlano(
  malla: Malla,
  anillos: readonly Anillo[],
  y: number,
  color: number,
  mira: 'arriba' | 'abajo' = 'arriba',
): void {
  const normal = mira === 'arriba' ? ARRIBA : ABAJO;
  for (const [a, b, c] of triangular(anillos, [])) {
    if (a && b && c) malla.triangulo([a.x, y, a.z], [b.x, y, b.z], [c.x, y, c.z], normal, color);
  }
}

/** Muros a lo largo del anillo. Miran hacia afuera si gira como los contornos y hacia adentro si va al revés. */
export function ponerMuros(
  malla: Malla,
  anillo: Anillo,
  alturas: readonly [abajo: number, arriba: number],
  color: number,
): void {
  for (const lado of ladosDe(anillo)) ponerMuro(malla, lado, alturas, color);
}

export function ponerMuro(
  malla: Malla,
  [a, b]: Lado,
  [abajo, arriba]: readonly [abajo: number, arriba: number],
  color: number,
): void {
  const afuera = [b.z - a.z, 0, a.x - b.x] as const;
  malla.cuadro(
    [a.x, abajo, a.z],
    [a.x, arriba, a.z],
    [b.x, arriba, b.z],
    [b.x, abajo, b.z],
    afuera,
    color,
  );
}

export type Lado = readonly [desde: Punto, hasta: Punto];

export const ladosDe = (anillo: Anillo): Lado[] =>
  anillo.map((a, i) => [a, anillo[(i + 1) % anillo.length] ?? a]);
