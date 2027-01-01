import type { Tiempo } from '@popatown/core';
import { horaLocal } from '../src/hora.ts';

/** Lo que dice una fuente, y de qué momento es. */
export interface Lectura {
  readonly tiempo: Tiempo;
  /** En milisegundos, como `Date.now()`. */
  readonly hora: number;
}

/** Lo que responde `/tiempo`. */
export interface Clima extends Tiempo {
  readonly de: Fuente | 'nadie';
  /** De cuándo es el dato, en la forma `2026-12-31T23:00:00.000Z`. */
  readonly hora: string;
}

export type Fuente = 'aeropuerto' | 'open-meteo';

/** Responde sin lectura si lo que encontró no sirve, y falla si no pudo preguntar. */
export type Preguntar = () => Promise<Lectura | undefined>;

const MINUTO = 60_000;
/** Un dato con más tiempo ya no dice cómo está la ciudad. */
const VENCE = 90 * MINUTO;
/** Horas en que alguien mira el cielo en el aeropuerto. Las demás, el reporte sale solo y no informa la lluvia. */
const DE_DIA = { desde: 6, hasta: 20 } as const;

export const vigente = (hora: number, ahora: number): boolean => ahora - hora < VENCE;

function esDeDia(ahora: number, utc: number): boolean {
  const hora = horaLocal(new Date(ahora), utc);
  return hora >= DE_DIA.desde && hora < DE_DIA.hasta;
}

/** De día manda el aeropuerto y de noche el modelo. Si una fuente no sirve va la otra; si ninguna, lo último que se supo. */
export async function averiguarClima(
  ahora: number,
  utc: number,
  fuentes: Readonly<Record<Fuente, Preguntar>>,
  ultimo?: Clima,
): Promise<Clima> {
  const orden: readonly Fuente[] = esDeDia(ahora, utc)
    ? ['aeropuerto', 'open-meteo']
    : ['open-meteo', 'aeropuerto'];
  for (const de of orden) {
    const lectura = await fuentes[de]().catch(() => undefined);
    if (lectura && vigente(lectura.hora, ahora)) {
      return { ...lectura.tiempo, de, hora: new Date(lectura.hora).toISOString() };
    }
  }
  if (ultimo && vigente(Date.parse(ultimo.hora), ahora)) return ultimo;
  return { nublado: 0, lluvia: 0, viento: 0, de: 'nadie', hora: new Date(ahora).toISOString() };
}
