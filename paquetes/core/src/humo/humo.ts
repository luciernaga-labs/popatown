import { crearAzar } from '../azar/azar.ts';
import type { Ciudad, FuenteDeHumo } from '../ciudad/contrato.ts';
import type { Proyeccion } from '../mapa/proyeccion.ts';
import { nivelEn } from '../suelo/nivel.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';

/** Metros que sube antes de deshacerse. Más arriba casi no le llegaría la luz de los faroles. */
export const SUBE = 2.1;
/** Con menos, el hilo se ve a pedazos. */
export const BOCANADAS = 18;

/** Segundos reales que tarda en salir del todo, y en irse. */
const TARDA = 4;

/** Cuánto humo hay, de 0 a 1, tras esos segundos. */
export const avivar = (nivel: number, prendido: boolean, segundos: number): number =>
  Math.min(Math.max(nivel + ((prendido ? 1 : -1) * segundos) / TARDA, 0), 1);

/** Una fuente en su sitio, con la altura desde el nivel cero de la ciudad. */
export interface HumoPuesto {
  readonly en: readonly [x: number, y: number, z: number];
  /** Clave del negocio que debe estar abierto. Si falta, siempre hay humo. */
  readonly negocio?: string;
  readonly bocanadas: readonly Bocanada[];
}

export interface Bocanada {
  /** Metros desde el centro de la fuente. */
  readonly x: number;
  readonly z: number;
  /** De 0 a 1: por dónde va su vida cuando el reloj está en cero. */
  readonly fase: number;
  /** De 0 a 1. La hace distinta de las demás. */
  readonly azar: number;
}

export const reunirHumo = (
  { humo = [] }: Pick<Ciudad, 'humo'>,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
): HumoPuesto[] =>
  humo.map(({ id, en, altura, radio, negocio }) => {
    const pie = proyeccion.aMetros(en);
    return {
      en: [pie.x, nivelEn(suelo, pie) + altura, pie.z],
      ...(negocio === undefined ? {} : { negocio }),
      bocanadas: repartir({ id, radio }),
    };
  });

/** Salen a ritmo parejo, para que el hilo no se corte, y de cualquier punto de la fuente. */
function repartir({ id, radio }: Pick<FuenteDeHumo, 'id' | 'radio'>): Bocanada[] {
  const azar = crearAzar(0, 'bocanadas', id);
  return Array.from({ length: BOCANADAS }, (_, i) => {
    const [lejos, vuelta] = [Math.sqrt(azar()) * radio, azar() * Math.PI * 2];
    return {
      x: Math.cos(vuelta) * lejos,
      z: Math.sin(vuelta) * lejos,
      fase: i / BOCANADAS,
      azar: azar(),
    };
  });
}
