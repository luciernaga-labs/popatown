import type { Cebra } from './contrato.ts';

/** Metros por segundo. Todos cruzan igual de rápido: así los carros saben cuándo queda libre la calle. */
export const PASO_AL_CRUZAR = 1.45;
/** Segundos entre el primero que baja del andén y el último. */
export const ENTRE_TODOS = 1;
/** Segundos. Los carros frenan desde antes de que la persona llegue a su lado de la calle. */
export const AVISO = 2.5;

/** Un pedazo de cebra, en metros desde una de sus puntas. */
export interface PedazoDeCebra {
  readonly largo: number;
  readonly desde: number;
  readonly hasta: number;
}

/** Cada cuántos turnos se repite todo: dos de ida y dos de vuelta. */
const VUELTA = 4;

/** Si a esa hora alguien pisa ese pedazo o está por llegar. En cada turno todos cruzan hacia el mismo lado. */
export function estaOcupada(
  { turno: { ciclo, desde: sale } }: Pick<Cebra, 'turno'>,
  { largo, desde, hasta }: PedazoDeCebra,
  reloj: number,
): boolean {
  const van = reloj - sale + AVISO;
  const turno = Math.floor(van / ciclo);
  const deIda = turno - Math.floor(turno / VUELTA) * VUELTA < VUELTA / 2;
  const llega = (deIda ? desde : largo - hasta) / PASO_AL_CRUZAR;
  const deja = (deIda ? hasta : largo - desde) / PASO_AL_CRUZAR;
  const enEsteTurno = van - turno * ciclo;
  return enEsteTurno >= llega && enEsteTurno < AVISO + deja + ENTRE_TODOS;
}
