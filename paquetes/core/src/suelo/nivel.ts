import type { Punto } from '../mapa/proyeccion.ts';
import type { ParteDeSuelo } from './repartir.ts';

/** Metros. Más angostas solo repiten los mismos lados en más franjas. */
const ANCHO_DE_FRANJA = 2;

/** Un lado de un anillo y el puesto de su parte en la lista. */
interface Orilla {
  readonly a: Punto;
  readonly b: Punto;
  readonly cual: number;
}

/**
 * Los lados de todas las partes, repartidos en franjas de sur a norte y en el orden de la lista. Se pregunta
 * por miles de puntos, y la línea que se traza desde cada uno solo cruza los lados de su franja.
 */
interface Franjas {
  readonly desde: number;
  readonly orillas: readonly (readonly Orilla[])[];
}

/** Las partes no cambian: basta con repartirlas una vez. */
const repartidas = new WeakMap<readonly ParteDeSuelo[], Franjas>();

function repartirEnFranjas(partes: readonly ParteDeSuelo[]): Franjas {
  const todas = partes.flatMap(({ anillos }, cual) =>
    anillos.flatMap((anillo) =>
      anillo.flatMap((b, i): Orilla[] => {
        const a = anillo.at(i - 1);
        // Un lado de oriente a occidente nunca cambia si un punto está adentro.
        return a && a.z !== b.z ? [{ a, b, cual }] : [];
      }),
    ),
  );
  const desde = todas.reduce((menor, { a }) => Math.min(menor, a.z), Number.POSITIVE_INFINITY);
  const franjaDe = (z: number) => Math.floor((z - desde) / ANCHO_DE_FRANJA);
  const orillas: Orilla[][] = [];
  for (const orilla of todas) {
    const [una, otra] = [franjaDe(orilla.a.z), franjaDe(orilla.b.z)];
    for (let i = Math.min(una, otra); i <= Math.max(una, otra); i++) {
      orillas[i] ??= [];
      orillas[i]?.push(orilla);
    }
  }
  return { desde, orillas };
}

/** La primera parte que tiene el punto adentro: la que un rayo hacia el oriente cruza un número impar de veces. */
export function parteEn(
  partes: readonly ParteDeSuelo[],
  { x, z }: Punto,
): ParteDeSuelo | undefined {
  let franjas = repartidas.get(partes);
  if (!franjas) {
    franjas = repartirEnFranjas(partes);
    repartidas.set(partes, franjas);
  }
  let adentro = false;
  let actual = 0;
  for (const { a, b, cual } of franjas.orillas[Math.floor((z - franjas.desde) / ANCHO_DE_FRANJA)] ??
    []) {
    if (cual !== actual) {
      if (adentro) break;
      actual = cual;
    }
    if (a.z > z !== b.z > z && x < a.x + ((z - a.z) / (b.z - a.z)) * (b.x - a.x)) {
      adentro = !adentro;
    }
  }
  return adentro ? partes[actual] : undefined;
}

/** Altura del piso sobre el terreno en ese punto, en metros. */
export const nivelEn = (partes: readonly ParteDeSuelo[], punto: Punto): number =>
  parteEn(partes, punto)?.nivel ?? 0;
