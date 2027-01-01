import type { ColorDeSemaforo, Semaforo } from '../ciudad/contrato.ts';

type Tiempos = Pick<Semaforo, 'ciclo' | 'verde' | 'ambar' | 'rojoConAmbar'>;

/** Segundos desde que se puso en verde. */
const desdeElVerde = ({ ciclo, verde }: Tiempos, reloj: number) =>
  (((reloj - verde.desde) % ciclo) + ciclo) % ciclo;

/** De qué color está a los `reloj` segundos, para quien tiene que obedecerlo. */
export function colorDe(semaforo: Tiempos, reloj: number): ColorDeSemaforo {
  const { verde, ambar } = semaforo;
  const van = desdeElVerde(semaforo, reloj);
  if (van < verde.dura) return 'verde';
  return van < verde.dura + ambar ? 'ambar' : 'rojo';
}

/** Si al rojo lo acompaña el ámbar: está por cambiar. */
export const estaPorCambiar = (semaforo: Tiempos, reloj: number): boolean =>
  desdeElVerde(semaforo, reloj) >= semaforo.ciclo - (semaforo.rojoConAmbar ?? 0);
