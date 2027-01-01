import type { Dia, Fecha } from '../ciudad/contrato.ts';

const UN_DIA = 86_400_000;

export const DIAS = [
  'lunes',
  'martes',
  'miercoles',
  'jueves',
  'viernes',
  'sabado',
  'domingo',
] as const satisfies readonly Dia[];

/** El mes va de 1 a 12. */
export const aFecha = (ano: number, mes: number, dia: number): Fecha =>
  Date.UTC(ano, mes - 1, dia) / UN_DIA;

export function deFecha(fecha: Fecha) {
  const cual = new Date(fecha * UN_DIA);
  return { ano: cual.getUTCFullYear(), mes: cual.getUTCMonth() + 1, dia: cual.getUTCDate() };
}

/** El día 0, el 1 de enero de 1970, fue jueves. */
export const diaDeLaSemana = (fecha: Fecha): Dia => DIAS[(((fecha + 3) % 7) + 7) % 7] ?? 'lunes';

/** El domingo de Pascua de ese año, con el algoritmo gregoriano anónimo que recoge Meeus. */
export function pascua(ano: number): Fecha {
  const entre = (numero: number, divisor: number) => Math.floor(numero / divisor);
  const a = ano % 19;
  const [siglo, resto] = [entre(ano, 100), ano % 100];
  const corrido = siglo - entre(siglo, 4) - entre(siglo - entre(siglo + 8, 25) + 1, 3);
  const h = (19 * a + corrido + 15) % 30;
  const l = (32 + 2 * (siglo % 4) + 2 * entre(resto, 4) - h - (resto % 4)) % 7;
  const m = entre(a + 11 * h + 22 * l, 451);
  const suma = h + l - 7 * m + 114;
  return aFecha(ano, entre(suma, 31), (suma % 31) + 1);
}
