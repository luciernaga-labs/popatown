import type { Horario } from '../ciudad/contrato.ts';

/** Horas que tarda una bombilla en llegar a toda su luz: un par de segundos reales. */
const CALIENTA = 0.03;

/** Cuánto alumbra a esa hora, de 0 a 1. El `turno` va de 0, el primero en prender, a 1, el último. */
export function encendido({ prende, apaga, demora }: Horario, turno: number, hora: number): number {
  const horas = (desde: number, hasta: number) => (((hasta - desde) % 24) + 24) % 24;
  const lleva = horas(prende + turno * demora, hora);
  const sube = Math.min(lleva / CALIENTA, 1);
  const baja = Math.min(Math.max((lleva - horas(prende, apaga)) / CALIENTA, 0), 1);
  return sube * (1 - baja);
}
