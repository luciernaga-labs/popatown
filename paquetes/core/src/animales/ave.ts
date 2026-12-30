import type { Aleteo } from '../ciudad/contrato.ts';
import type { Punto } from '../mapa/proyeccion.ts';

/** Cómo se ve un ave en un instante. El punto es entre los hombros. */
export interface PosturaDeAve extends Punto {
  readonly y: number;
  /** En radianes: 0 es el norte y crece hacia el oriente. */
  readonly rumbo: number;
  /** En radianes, positivo si el pico baja. */
  readonly cabeceo: number;
  /** En radianes, positivo si baja el ala derecha. */
  readonly ladeo: number;
  /** De 0, recogidas, a 1, abiertas. */
  readonly alas: number;
  /** En radianes: cuánto suben las alas. */
  readonly golpe: number;
  /** En radianes, positivo si la cabeza sube frente al cuerpo. */
  readonly cuello: number;
  /** En radianes, desde donde nace: hacia la derecha y hacia arriba. */
  readonly cola: { readonly lado: number; readonly arriba: number };
  /** Cuántas veces su tamaño real. Crece desde 0 al llegar y se encoge al irse, para que lejos no aparezca de golpe. */
  readonly tamano: number;
}

export const COLA_QUIETA = { lado: 0, arriba: 0 } as const;

/** Segundos en que toma o deja el aleteo. */
const CAMBIO = 0.25;

/** Cuánto suben las alas en ese momento. `compas` corre a cada una para que no vayan al tiempo. */
export function aletear(
  { ritmo, fuerza, tanda, parte, planeo }: Aleteo,
  segundos: number,
  compas: number,
): number {
  const va = (segundos + compas * tanda) % tanda;
  const dura = tanda * parte;
  const suelta = parte >= 1 ? 1 : Math.min(Math.max(Math.min(va, dura - va) / CAMBIO, 0), 1);
  return planeo + Math.sin((segundos + compas) * ritmo * Math.PI * 2) * fuerza * suelta;
}
