import type { Afluencia, Dia, Franja } from '../ciudad/contrato.ts';

/** Qué parte de lo lleno hay en un momento, de 0 a 1. */
export interface Partes extends Omit<Franja, 'desde'> {
  /** De la gente de `gente`, la que está sentada o de pie en un sitio. Si llueve, es la primera que se va. */
  readonly quietos: number;
}

export const DIAS = [
  'lunes',
  'martes',
  'miercoles',
  'jueves',
  'viernes',
  'sabado',
  'domingo',
] as const satisfies readonly Dia[];

/** El día que queda a esos días de distancia. */
export const correrDia = (dia: Dia, dias: number): Dia =>
  DIAS[(((DIAS.indexOf(dia) + dias) % 7) + 7) % 7] ?? dia;

export const LLENO: Partes = { gente: 1, quietos: 1, andenes: 1, vehiculos: 1, parqueados: 1 };

/** Cuánto hay ese día a esa hora. A medianoche pasa poco a poco del último rato de un día al primero del otro. */
export function afluenciaEn({ dias, cambio }: Afluencia, dia: Dia, hora: number): Partes {
  const hoy = dias[dia];
  const cual = Math.max(
    hoy.findLastIndex(({ desde }) => desde <= hora),
    0,
  );
  const franja = hoy[cual] ?? hoy[0];
  const sigue = hoy[cual + 1];
  const medio = cambio / 2;
  const lleva = hora - franja.desde;
  const falta = (sigue?.desde ?? 24) - hora;
  if (lleva < medio) {
    const antes = hoy[cual - 1] ?? dias[correrDia(dia, -1)].at(-1) ?? franja;
    return mezclar(antes, franja, (1 + lleva / medio) / 2);
  }
  if (falta < medio) {
    return mezclar(franja, sigue ?? dias[correrDia(dia, 1)][0], (1 - falta / medio) / 2);
  }
  return mezclar(franja, franja, 0);
}

function mezclar(a: Franja, b: Franja, parte: number): Partes {
  const entre = (cual: keyof Omit<Franja, 'desde'>) => a[cual] + (b[cual] - a[cual]) * parte;
  return {
    gente: entre('gente'),
    quietos: entre('gente'),
    andenes: entre('andenes'),
    vehiculos: entre('vehiculos'),
    parqueados: entre('parqueados'),
  };
}

/** Qué parte se va con un aguacero. Quien está sentado, conversando o bailando no se queda bajo el agua. */
const SE_VA = { gente: 0.6, andenes: 0.55, quietos: 1 } as const;

/** Cuánta gente queda si llueve. Los carros siguen igual. */
export const conLluvia = (partes: Partes, lluvia: number): Partes =>
  lluvia > 0
    ? {
        ...partes,
        gente: partes.gente * (1 - SE_VA.gente * lluvia),
        andenes: partes.andenes * (1 - SE_VA.andenes * lluvia),
        // Desde una llovizna.
        quietos: partes.gente * (1 - SE_VA.quietos * Math.min(lluvia * 1.6, 1)),
      }
    : partes;
