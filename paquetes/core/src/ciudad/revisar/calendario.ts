import type { Afluencia, Ciudad, Festivo, Gente } from '../contrato.ts';
import { entre, type Revision } from './revision.ts';

export function revisarCalendario(ciudad: Ciudad, { problemas }: Revision): void {
  for (const [i, festivo] of (ciudad.festivos ?? []).entries()) {
    if (!existe(festivo)) problemas.push(`festivos: el ${i + 1} no existe.`);
  }
  if (ciudad.fecha !== undefined && !Number.isInteger(ciudad.fecha)) {
    problemas.push('fecha: debe ser un número entero de días.');
  }
  if (ciudad.afluencia)
    revisarAfluencia(ciudad.afluencia, ciudad.gente?.personajes ?? {}, problemas);
}

/** El 29 de febrero vale: los años que no lo tienen pasan al otro día. */
export function existe(festivo: Festivo): boolean {
  if ('trasPascua' in festivo) return Number.isInteger(festivo.trasPascua);
  const { mes, dia } = festivo;
  const bisiesto = new Date(Date.UTC(2024, mes - 1, dia));
  return bisiesto.getUTCMonth() === mes - 1 && bisiesto.getUTCDate() === dia;
}

function revisarAfluencia(
  { cambio, dias, mezcla }: Afluencia,
  personajes: Gente['personajes'],
  problemas: string[],
): void {
  if (!(cambio > 0)) problemas.push('afluencia: el cambio debe ser mayor que 0.');
  for (const [dia, franjas] of Object.entries(dias)) {
    if (franjas[0].desde !== 0) problemas.push(`afluencia: ${dia} debe empezar a las 0.`);
    franjas.forEach(({ desde, ...partes }, i) => {
      // Con un cambio más largo que la franja se saltaría de una cantidad a otra.
      if (!((franjas[i + 1]?.desde ?? 24) - desde >= cambio)) {
        problemas.push(`afluencia: ${dia} a las ${desde} dura menos que el cambio.`);
      }
      if (!Object.values(partes).every((parte) => entre(parte, 0, 1))) {
        problemas.push(`afluencia: ${dia} a las ${desde} tiene partes por fuera de 0 a 1.`);
      }
    });
  }
  for (const [dia, mezclas] of Object.entries(mezcla ?? {})) {
    const horas = mezclas.map(({ desde }) => desde);
    if (horas[0] !== 0 || horas.some((hora, i) => hora >= (horas[i + 1] ?? 24))) {
      problemas.push(`mezcla: ${dia} debe empezar a las 0 e ir en orden de hora.`);
    }
    for (const { desde, pesos, sentados = {} } of mezclas) {
      for (const [clave, peso] of [...Object.entries(pesos), ...Object.entries(sentados)]) {
        if (!Object.hasOwn(personajes, clave)) {
          problemas.push(`mezcla: el personaje ${clave} no existe.`);
        }
        if (!(peso >= 0 && Number.isFinite(peso))) {
          problemas.push(`mezcla: ${dia} a las ${desde}, el peso de ${clave} no es válido.`);
        }
      }
    }
  }
}
