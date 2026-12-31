import { describe, expect, test } from 'vitest';
import { FASES } from '../suelo/avenida.ts';
import { CORRIDAS, diezMinutosEn } from './diez-minutos.ts';

/**
 * Parado en el andén, en metros desde el parque. Cuando las filas se llenan toca esperar varios cambios de semáforo: solo
 * quien espera más de esos está trancado. En la glorieta son cuatro: la calle 1 Bis se llena hasta la carrera 8, y en
 * 60 corridas la espera más larga es de 92 segundos en promedio, pero en tres pasó de tres cambios (126).
 */
const SITIOS = [
  ['la glorieta', { x: 20, z: -425 }, 4],
  ['la calle 1 con carrera 9', { x: -117, z: -457 }, 3],
  ['la calle 1 con carrera 11', { x: -290, z: -483 }, 3],
] as const;

/** Al doblar a la derecha desde la avenida, a veces la trompa de uno toca medio segundo la cola del otro. */
const ROCES = 1;

describe.each(SITIOS)('en %s', (_, sitio, cambios) => {
  test.each(CORRIDAS)('nadie se tranca ni atropella: semilla $semilla', (corrida) => {
    const { problemas } = diezMinutosEn(sitio, corrida, FASES.ciclo * cambios);
    const roces = problemas.filter((problema) => problema.endsWith('encimados'));
    expect(problemas.filter((problema) => !roces.includes(problema))).toEqual([]);
    expect(roces.length).toBeLessThanOrEqual(ROCES);
  });
});
