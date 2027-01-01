import type { Punto } from '@popatown/core';
import { FASES } from '../suelo/avenida.ts';
import { type CORRIDAS, diezMinutosEn } from './diez-minutos.ts';

/** Al doblar a la derecha desde la avenida, a veces la trompa de uno toca medio segundo la cola del otro. */
export const ROCES = 1;

/**
 * Diez minutos parado en un andén de la avenida, en metros desde el parque. Cuando las filas se llenan toca esperar
 * varios `cambios` de semáforo: solo quien espera más de esos está trancado.
 */
export function enLaAvenida(sitio: Punto, corrida: (typeof CORRIDAS)[number], cambios: number) {
  const { problemas } = diezMinutosEn(sitio, corrida, FASES.ciclo * cambios);
  const roces = problemas.filter((problema) => problema.endsWith('encimados'));
  return { roces, graves: problemas.filter((problema) => !roces.includes(problema)) };
}
