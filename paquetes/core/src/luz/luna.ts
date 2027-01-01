import type { Coordenada, Fecha } from '../ciudad/contrato.ts';
import type { PosicionDelSol } from './sol.ts';

export interface PosicionDeLaLuna extends Pick<PosicionDelSol, 'altura' | 'hacia'> {
  /** Desde ella, hacia dónde está el sol, con largo 1. Por ese lado se ve encendida. */
  readonly haciaElSol: PosicionDelSol['hacia'];
  /** Qué parte se ve encendida, de 0, luna nueva, a 1, luna llena. */
  readonly parte: number;
}

const GRADO = Math.PI / 180;
/** El mediodía universal del 1 de enero de 2000: desde ahí cuentan las series. */
const EPOCA = 10957.5;
/** Inclinación del eje de la Tierra, en grados. Cambia tan poco que aquí queda fija. */
const INCLINACION = 23.436;
/** A cuántos radios de la Tierra está, en promedio. */
const DISTANCIA = 60.27;

const sen = (grados: number) => Math.sin(grados * GRADO);
const cos = (grados: number) => Math.cos(grados * GRADO);

/**
 * Dónde está la luna y cómo la alumbra el sol. Usa los términos más grandes de las series de Meeus, «Astronomical
 * Algorithms», capítulos 25 y 47. Sale y se pone a pocos minutos de lo que publica el Observatorio Naval de
 * Estados Unidos.
 */
export function ubicarLuna(
  [longitud, latitud]: Coordenada,
  utc: number,
  fecha: Fecha,
  hora: number,
): PosicionDeLaLuna {
  const dias = fecha + (hora - utc) / 24 - EPOCA;
  /** Lo que se ha alejado del sol, y cuánto va de cada una de sus vueltas. En grados. */
  const aparte = 297.85 + 12.19074912 * dias;
  const anomaliaDelSol = 357.529 + 0.98560028 * dias;
  const anomalia = 134.963 + 13.06499295 * dias;
  const desdeElNodo = 93.272 + 13.22935024 * dias;

  const longitudDeLaLuna =
    218.316 +
    13.17639648 * dias +
    6.289 * sen(anomalia) +
    1.274 * sen(2 * aparte - anomalia) +
    0.658 * sen(2 * aparte) +
    0.214 * sen(2 * anomalia) -
    0.185 * sen(anomaliaDelSol) -
    0.114 * sen(2 * desdeElNodo);
  const latitudDeLaLuna =
    5.128 * sen(desdeElNodo) +
    0.281 * sen(anomalia + desdeElNodo) +
    0.278 * sen(anomalia - desdeElNodo) +
    0.173 * sen(2 * aparte - desdeElNodo);
  const longitudDelSol =
    280.466 + 0.98564736 * dias + 1.915 * sen(anomaliaDelSol) + 0.02 * sen(2 * anomaliaDelSol);

  const giroDelCielo = 280.461 + 360.98564737 * dias + longitud;
  const ver = (largo: number, ancho: number) => aLoLocal(largo, ancho, giroDelCielo, latitud);
  const [oriente, arriba, sur] = ver(longitudDeLaLuna, latitudDeLaLuna);
  const haciaElSol = ver(longitudDelSol, 0);
  // Está tan cerca que desde el suelo se ve casi un grado más baja que desde el centro de la Tierra.
  const baja = arriba - 1 / DISTANCIA;
  const largo = Math.hypot(oriente, baja, sur);
  const hacia = [oriente / largo, baja / largo, sur / largo] as const;
  const coincide = hacia[0] * haciaElSol[0] + hacia[1] * haciaElSol[1] + hacia[2] * haciaElSol[2];
  return {
    altura: Math.asin(hacia[1]) / GRADO,
    hacia,
    haciaElSol,
    parte: (1 - coincide) / 2,
  };
}

/** De la eclíptica, el camino del sol, a lo que se ve parado en la ciudad: x al oriente, y arriba, z al sur. */
function aLoLocal(largo: number, ancho: number, giro: number, latitud: number) {
  const x = cos(ancho) * cos(largo);
  const y = cos(INCLINACION) * cos(ancho) * sen(largo) - sen(INCLINACION) * sen(ancho);
  const alNorte = sen(INCLINACION) * cos(ancho) * sen(largo) + cos(INCLINACION) * sen(ancho);
  const alMeridiano = x * cos(giro) + y * sen(giro);
  const oriente = y * cos(giro) - x * sen(giro);
  return [
    oriente,
    alMeridiano * cos(latitud) + alNorte * sen(latitud),
    alMeridiano * sen(latitud) - alNorte * cos(latitud),
  ] as const;
}
