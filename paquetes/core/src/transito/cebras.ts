import { estaOcupada } from '../ciudad/cebras.ts';
import type { Cebra } from '../ciudad/contrato.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { Pose } from './carro.ts';

/** Una cebra con sus puntas en metros. */
export interface CebraPuesta extends Cebra {
  readonly a: Punto;
  readonly b: Punto;
}

/** Metros a cada lado del centro de un carro en los que se deja pasar a quien cruza. */
const MEDIO_PASO = 2;

/**
 * Dónde empiezan, siguiendo derecho, las cebras por las que está pasando gente. Es para un carro que no lleva
 * ruta: los del tráfico saben por cuáles van a pasar.
 */
export function cebrasAlFrente(
  cebras: readonly CebraPuesta[],
  { x, z, rumbo }: Pose,
  metros: number,
  reloj: number,
): Punto[] {
  const [ux, uz] = [Math.sin(rumbo), -Math.cos(rumbo)];
  return cebras.flatMap((cebra) => {
    const { a, b, ancho } = cebra;
    const largo = Math.hypot(b.x - a.x, b.z - a.z);
    const [vx, vz] = [(b.x - a.x) / largo, (b.z - a.z) / largo];
    const deTraves = ux * vz - uz * vx;
    if (Math.abs(deTraves) < 0.5) return [];
    const [dx, dz] = [a.x - x, a.z - z];
    const lejos = (dx * vz - dz * vx) / deTraves - ancho / 2 / Math.abs(deTraves);
    const pisa = (dx * uz - dz * ux) / deTraves;
    if (lejos < 0 || lejos > metros || pisa < 0 || pisa > largo) return [];
    const pedazo = { largo, desde: pisa - MEDIO_PASO, hasta: pisa + MEDIO_PASO };
    return estaOcupada(cebra, pedazo, reloj) ? [{ x: x + ux * lejos, z: z + uz * lejos }] : [];
  });
}
