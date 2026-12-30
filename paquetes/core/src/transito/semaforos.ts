import type { ColorDeSemaforo, Semaforo } from '../ciudad/contrato.ts';

/** De qué color está a los `reloj` segundos. */
export function colorDe(
  { ciclo, verde, ambar }: Pick<Semaforo, 'ciclo' | 'verde' | 'ambar'>,
  reloj: number,
): ColorDeSemaforo {
  const van = (((reloj - verde.desde) % ciclo) + ciclo) % ciclo;
  if (van < verde.dura) return 'verde';
  return van < verde.dura + ambar ? 'ambar' : 'rojo';
}
