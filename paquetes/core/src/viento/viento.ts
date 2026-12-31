import type { Viento } from '../ciudad/contrato.ts';
import { entreHoras } from '../luz/horas.ts';

/** Segundos que tarda el viento en repetirse. */
export const VUELTA = 64;

/** Cuánto sopla a esa hora, de 0 a 1. Con mal tiempo sopla al menos `minimo`. */
export function fuerzaDelViento(
  { fuerzas }: Pick<Viento, 'fuerzas'>,
  hora: number,
  minimo = 0,
): number {
  const { antes, despues, parte } = entreHoras(fuerzas, hora);
  return Math.max(antes.fuerza + (despues.fuerza - antes.fuerza) * parte, minimo);
}

/**
 * Por dónde va la vuelta, de 0 a 1, después de esos segundos reales. Un número que creciera sin fin
 * perdería precisión en la tarjeta gráfica; este vuelve a cero sin salto si cada onda cabe entera.
 */
export const pasarVuelta = (vuelta: number, segundos: number): number =>
  (vuelta + segundos / VUELTA) % 1;
