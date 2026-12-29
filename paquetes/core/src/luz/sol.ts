import type { Coordenada, Luz } from '../ciudad/contrato.ts';

export interface PosicionDelSol {
  /** Grados sobre el horizonte. Negativa de noche. */
  readonly altura: number;
  /** Grados desde el norte, en el sentido del reloj. */
  readonly azimut: number;
  /** Hacia dónde está el sol, con largo 1: x al oriente, y arriba, z al sur. */
  readonly hacia: readonly [x: number, y: number, z: number];
}

const GRADO = Math.PI / 180;

/**
 * Dónde está el sol. Usa las series cortas de la NOAA, que se equivocan en menos de medio grado:
 * https://gml.noaa.gov/grad/solcalc/solareqns.PDF
 */
export function ubicarSol(
  [longitud, latitud]: Coordenada,
  { utc, diaDelAno }: Pick<Luz, 'utc' | 'diaDelAno'>,
  hora: number,
): PosicionDelSol {
  const vuelta = ((2 * Math.PI) / 365) * (diaDelAno - 1 + (hora - utc - 12) / 24);
  const [c1, s1] = [Math.cos(vuelta), Math.sin(vuelta)];
  const [c2, s2] = [Math.cos(2 * vuelta), Math.sin(2 * vuelta)];
  const [c3, s3] = [Math.cos(3 * vuelta), Math.sin(3 * vuelta)];
  /** Minutos que el sol se adelanta al reloj. */
  const adelanto =
    229.18 * (0.000075 + 0.001868 * c1 - 0.032077 * s1 - 0.014615 * c2 - 0.040849 * s2);
  /** Qué tan al norte del ecuador está el sol. */
  const declinacion =
    0.006918 -
    0.399912 * c1 +
    0.070257 * s1 -
    0.006758 * c2 +
    0.000907 * s2 -
    0.002697 * c3 +
    0.00148 * s3;

  const minutos = (hora - utc) * 60 + adelanto + 4 * longitud;
  /** Lo que falta o pasó del mediodía solar. */
  const giro = (minutos / 4 - 180) * GRADO;
  const lugar = latitud * GRADO;

  const oriente = -Math.cos(declinacion) * Math.sin(giro);
  const norte =
    Math.sin(declinacion) * Math.cos(lugar) -
    Math.cos(declinacion) * Math.cos(giro) * Math.sin(lugar);
  const arriba =
    Math.sin(declinacion) * Math.sin(lugar) +
    Math.cos(declinacion) * Math.cos(giro) * Math.cos(lugar);
  return {
    altura: Math.asin(arriba) / GRADO,
    azimut: (Math.atan2(oriente, norte) / GRADO + 360) % 360,
    hacia: [oriente, arriba, -norte],
  };
}
