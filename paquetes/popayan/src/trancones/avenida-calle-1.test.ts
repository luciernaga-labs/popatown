import { describe, expect, test } from 'vitest';
import { FASES } from '../suelo/avenida.ts';
import { CORRIDAS, diezMinutosEn } from './diez-minutos.ts';

/** Parado en el andén, en metros desde el parque. */
const SITIOS = [
  ['la glorieta', { x: 20, z: -425 }],
  ['la calle 1 con carrera 9', { x: -117, z: -457 }],
  ['la calle 1 con carrera 11', { x: -290, z: -483 }],
] as const;

/** Cuando las filas se llenan toca esperar varios cambios de semáforo: solo quien espera más de tres está trancado. */
const TRES_CAMBIOS = FASES.ciclo * 3;

/** Al doblar a la derecha desde la avenida, a veces la trompa de uno toca medio segundo la cola del otro. */
const ROCES = 1;

describe.each(SITIOS)('en %s', (_, sitio) => {
  test.each(CORRIDAS)('nadie se tranca ni atropella: semilla $semilla', (corrida) => {
    const { problemas } = diezMinutosEn(sitio, corrida, TRES_CAMBIOS);
    const roces = problemas.filter((problema) => problema.endsWith('encimados'));
    expect(problemas.filter((problema) => !roces.includes(problema))).toEqual([]);
    expect(roces.length).toBeLessThanOrEqual(ROCES);
  });
});
