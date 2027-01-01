import { crearAzar } from '../azar/azar.ts';
import { esPeaton } from './cruzar.ts';
import type { Caminante, Persona } from './persona.ts';
import type { Ocupante } from './sitio.ts';

export type Alguien = Caminante | Ocupante;

/** Qué parte de la gente debe estar, de 0 a 1. */
export interface CuantaGente {
  /** Quienes caminan por parques y plazas. */
  readonly gente: number;
  /** Quienes están en un sitio. */
  readonly quietos: number;
  /** Quienes van por andenes y cebras. */
  readonly andenes: number;
}

/** Quiénes están en la ciudad en este momento, de todos los que podrían estar. */
export interface Presencia {
  /** Llegan más que se tienen en cuenta. Cada uno está o no desde ya, porque todavía nadie los ve. */
  agregar(personas: readonly Alguien[], zona: keyof CuantaGente): void;
  /**
   * Acerca la gente que hay a la que debe haber. Solo cambian aquellos a los que nadie ve, y un grupo
   * cambia completo. Sin `seVe`, cambian todos de una. Dice si alguien llegó o se fue.
   */
  ajustar(cuanta: CuantaGente, seVe?: (persona: Alguien) => boolean): boolean;
  esta(persona: Alguien): boolean;
}

/**
 * A cada grupo le toca un turno fijo, de 0 a 1, y está cuando la parte pedida lo pasa. Por eso a la misma hora
 * salen los mismos, y quien está con poca gente también está con mucha.
 */
export function crearPresencia(semilla: number, inicial: CuantaGente): Presencia {
  interface Unidad {
    readonly quienes: Alguien[];
    readonly turno: number;
    readonly zona: keyof CuantaGente;
    esta: boolean;
  }
  const unidades = new Map<string, Unidad>();
  const suya = new Map<Persona, Unidad>();
  let cuanta = inicial;
  /** Si a alguien le falta llegar o irse. */
  let pendientes = false;
  const debe = ({ turno, zona }: Unidad) => turno < cuanta[zona];
  return {
    agregar(personas, zona) {
      for (const persona of personas) {
        const id = unidadDe(persona);
        let unidad = unidades.get(id);
        if (!unidad) {
          const atiende = 'atiende' in persona && persona.atiende === true;
          const turno = atiende ? -1 : crearAzar(semilla, 'presencia', id)();
          unidad = { quienes: [], turno, zona, esta: false };
          unidad.esta = debe(unidad);
          unidades.set(id, unidad);
        }
        unidad.quienes.push(persona);
        suya.set(persona, unidad);
      }
    },
    ajustar(nueva, seVe) {
      const iguales =
        nueva.gente === cuanta.gente &&
        nueva.quietos === cuanta.quietos &&
        nueva.andenes === cuanta.andenes;
      if (iguales && !pendientes) return false;
      cuanta = nueva;
      pendientes = false;
      let cambio = false;
      for (const unidad of unidades.values()) {
        if (unidad.esta === debe(unidad)) continue;
        if (seVe && unidad.quienes.some(seVe)) {
          pendientes = true;
          continue;
        }
        unidad.esta = !unidad.esta;
        cambio = true;
      }
      return cambio;
    },
    esta: (persona) => suya.get(persona)?.esta ?? true,
  };
}

/** Con quién llega y se va: los que caminan juntos, los que conversan y los que bailan. */
export function unidadDe(persona: Alguien): string {
  if (esPeaton(persona)) return persona.id;
  if ('velocidad' in persona) return persona.grupo ?? persona.id;
  return persona.charla?.grupo ?? persona.baile?.id ?? persona.id;
}
