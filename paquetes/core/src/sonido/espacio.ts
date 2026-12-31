import type { Fuerzas } from '../ciudad/contrato.ts';
import { entreHoras } from '../luz/horas.ts';
import type { Punto } from '../mapa/proyeccion.ts';

/** Cómo llega algo a los oídos. */
export interface Llega {
  /** De 0 a 1. */
  readonly fuerza: number;
  /** De -1, a la izquierda, a 1. */
  readonly lado: number;
  /** Hz: lo más agudo que alcanza a pasar. */
  readonly brillo: number;
}

export const distancia = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.z - b.z);

/** De 1 a 0. Hasta `cerca` se oye completo; de ahí baja a la mitad cada vez que se dobla, y en `alcance` ya es cero. */
export function atenuar(metros: number, cerca: number, alcance: number): number {
  if (metros >= alcance) return 0;
  const falta = 1 - Math.max(0, metros - cerca) / (alcance - cerca);
  return (cerca / Math.max(metros, cerca)) * Math.min(1, falta * 2);
}

/** Hz. Lo más agudo que tienen las ondas. */
const TODO = 11_000;
/** Metros en que el aire se traga la mitad de los agudos. */
const AIRE = 60;
/** Nunca queda en un solo oído, ni salta de uno al otro al pasarle por encima. */
const LADO = 0.8;
const ENCIMA = 4;
/** Lo que queda detrás suena un poco más opaco: así se distingue de lo de adelante. */
const DETRAS = 0.4;
/** Detrás de una casa llega por encima de los techos: menos y sin agudos. */
const MURO = { fuerza: 0.35, brillo: 650 } as const;

export function llegar(
  de: Punto,
  { en, mira }: { readonly en: Punto; readonly mira: number },
  cerca: number,
  alcance: number,
  tapado = false,
): Llega {
  const metros = distancia(de, en);
  const angulo = Math.atan2(de.x - en.x, en.z - de.z) - mira;
  const encima = metros / (metros + ENCIMA);
  const detras = Math.max(0, -Math.cos(angulo)) * encima;
  const brillo = (TODO / (1 + metros / AIRE)) * (1 - DETRAS * detras);
  return {
    fuerza: atenuar(metros, cerca, alcance) * (tapado ? MURO.fuerza : 1),
    lado: Math.sin(angulo) * LADO * encima,
    brillo: tapado ? Math.min(brillo, MURO.brillo) : brillo,
  };
}

/** El punto más cercano de una línea, o el único si es uno solo. */
export function masCercano(trazado: readonly Punto[], en: Punto): Punto {
  let mejor = trazado[0] ?? en;
  for (const [i, b] of trazado.entries()) {
    const a = trazado[i - 1] ?? b;
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const parte = ((en.x - a.x) * dx + (en.z - a.z) * dz) / (dx * dx + dz * dz || 1);
    const t = Math.min(Math.max(parte, 0), 1);
    const punto = { x: a.x + dx * t, z: a.z + dz * t };
    if (distancia(punto, en) < distancia(mejor, en)) mejor = punto;
  }
  return mejor;
}

export function fuerzaA(fuerzas: Fuerzas | undefined, hora: number): number {
  if (!fuerzas) return 1;
  const { antes, despues, parte } = entreHoras(fuerzas, hora);
  return antes.fuerza + (despues.fuerza - antes.fuerza) * parte;
}

/**
 * Los que suenan si no caben todos: los más fuertes. Quien ya sonaba conserva el puesto si el otro no es
 * claramente más fuerte; si no, dos parejos se lo pasarían a cada rato.
 */
export function repartirVoces<Uno extends { readonly clave: string; readonly fuerza: number }>(
  todos: readonly Uno[],
  sonaban: ReadonlySet<string>,
  tope: number,
): Uno[] {
  const peso = ({ clave, fuerza }: Uno) => fuerza * (sonaban.has(clave) ? VENTAJA : 1);
  return todos.toSorted((a, b) => peso(b) - peso(a)).slice(0, tope);
}
const VENTAJA = 1.4;
