import type { Estilo } from '../ciudad/contrato.ts';
import type { Malla, Vector } from '../malla/malla.ts';
import { type Anillo, triangular } from '../malla/poligonos.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import { alturaEn, repartirAguas } from './aguas.ts';

/** Metros que la teja sale de los muros. */
export const ALERO = 0.9;
const PENDIENTE = 0.42;
/** Metros desde el muro hacia adentro en que el techo deja de subir y sigue plano. */
const TOPE = 4.8;
/** Lo máximo que sube la teja sobre los muros. */
export const SUBIDA_TEJA = TOPE * PENDIENTE;
/** Lo que baja el alero, con su cara de abajo, respecto al tope de los muros. */
export const CAIDA_ALERO = ALERO * PENDIENTE + 0.02;
/** Metros que el muro queda bajo la teja, para que sus filos no se confundan. */
export const BAJO_LA_TEJA = 0.05;
const ARRIBA: Vector = [0, 1, 0];
const ABAJO: Vector = [0, -1, 0];

/**
 * Techo de teja: baja hacia la calle y hacia los patios. `alero` es hasta dónde llega, y `masAltas`
 * lo que sobresale de él: ahí no hay teja, para que no asome por dentro de una torre.
 */
export function ponerTeja(
  malla: Malla,
  muros: readonly Anillo[],
  alero: readonly Anillo[],
  altura: number,
  { colores }: Estilo,
  masAltas: readonly Anillo[],
): void {
  const borde = altura - ALERO * PENDIENTE;
  for (const { anillos: cara, plano } of repartirAguas(alero, PENDIENTE, ALERO + TOPE)) {
    const subir = (p: Punto): Vector => [p.x, borde + alturaEn(plano, p), p.z];
    for (const [a, b, c] of triangular(cara, masAltas)) {
      if (a && b && c) malla.triangulo(subir(a), subir(b), subir(c), ARRIBA, colores.techo);
    }
  }

  const y = altura - CAIDA_ALERO;
  for (const [a, b, c] of triangular(alero, [...muros, ...masAltas])) {
    if (a && b && c)
      malla.triangulo([a.x, y, a.z], [b.x, y, b.z], [c.x, y, c.z], ABAJO, colores.muro);
  }
}
