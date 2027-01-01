import { campo, lista, numero } from './campo.ts';
import type { Lectura } from './clima.ts';

/**
 * Milímetros en una hora desde los que cuenta como lluvia, y cuánto llueve en el juego. Con menos de 0,5 el modelo dice
 * que llueve muchas veces en que el aeropuerto ve seco: 81 en quince días, contra 16.
 */
const ESCALA = [
  { desde: 7.6, lluvia: 1 },
  { desde: 2.5, lluvia: 0.65 },
  { desde: 0.5, lluvia: 0.3 },
] as const;
/** Kilómetros por hora con que el viento del juego llega a 1. */
const VENDAVAL = 46;

export const pedirModelo = (latitud: number, longitud: number): string =>
  `https://api.open-meteo.com/v1/forecast?latitude=${latitud}&longitude=${longitud}` +
  '&hourly=precipitation,cloud_cover,wind_speed_10m&forecast_hours=2&timeformat=unixtime';

/** Traduce lo calculado para la hora que va corriendo. */
export function leerModelo(respuesta: unknown, ahora: number): Lectura | undefined {
  const horas = campo(respuesta, 'hourly');
  // Cada hora trae la lluvia de los sesenta minutos anteriores: la que va corriendo es la que sigue.
  const cual = lista(campo(horas, 'time')).findIndex((hora) => {
    const falta = (numero(hora) ?? 0) * 1000 - ahora;
    return falta > 0 && falta <= 3_600_000;
  });
  const dato = (nombre: string) => numero(lista(campo(horas, nombre))[cual]);
  const milimetros = dato('precipitation');
  const nubes = dato('cloud_cover');
  if (milimetros === undefined || nubes === undefined) return undefined;
  const lluvia = ESCALA.find(({ desde }) => milimetros >= desde)?.lluvia ?? 0;
  const nublado = lluvia > 0 ? 1 : Math.min(Math.max(nubes / 100, 0), 1);
  const viento = Math.min((dato('wind_speed_10m') ?? 0) / VENDAVAL, 1);
  return { hora: ahora, tiempo: { nublado, lluvia, viento } };
}
