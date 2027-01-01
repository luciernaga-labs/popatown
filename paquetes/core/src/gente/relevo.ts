import type { Quienes } from '../afluencia/afluencia.ts';
import { crearAzar } from '../azar/azar.ts';
import type { Gente } from '../ciudad/contrato.ts';
import { esNino } from './aspecto.ts';
import { escoger } from './persona.ts';
import { type Alguien, unidadDe } from './presencia.ts';

/** Horas de la ciudad que alguien se queda en su lugar, a lo sumo, si nadie lo está viendo. */
const SE_QUEDA = 1;
/** Horas sin que lo vean antes de que llegue otro: quien voltea un momento encuentra a los mismos. */
const SIN_VERSE = 0.2;
/** Horas. Si el reloj se mueve más que esto de una vez, alguien lo cambió. */
const SALTO = 0.5;
/** Grupos que se miran y que cambian en cada cuadro, a lo sumo: así nunca se siente. */
const SE_MIRAN = 12;
const CAMBIAN = 1;

/** Alguien y quién es ahora: otro `id` para su suerte, y a veces otro personaje. */
export interface Relevado {
  readonly persona: Alguien;
  readonly ahora: Alguien;
}

/** Quién ocupa cada lugar. Los lugares no cambian: cambia la persona, según la hora y donde nadie la ve. */
export interface Relevo {
  /** Dice quién es cada uno al llegar. Los de un grupo llegan en la misma llamada. */
  agregar(personas: readonly Alguien[]): Alguien[];
  /** Los que cambian ahora, por grupos completos. A quien `seVe` u `ocupado` no le pasa nada. */
  pasar(
    quienes: Quienes,
    seVe: (persona: Alguien) => boolean,
    ocupado?: (persona: Alguien) => boolean,
  ): Relevado[][];
}

export function crearRelevo(
  { personajes, semilla }: Pick<Gente, 'personajes' | 'semilla'>,
  inicial: Quienes,
): Relevo {
  interface Unidad {
    readonly quienes: Alguien[];
    /** De 0 a 1: cada grupo cambia en otro momento de la hora. */
    readonly corrido: number;
    vuelta: number;
    /** Desde qué hora nadie los ve. */
    desde?: number | undefined;
  }
  const unidades: Unidad[] = [];
  let ahora = inicial;
  let sigue = 0;
  const vueltaDe = (corrido: number) => Math.floor(ahora.horas / SE_QUEDA + corrido);

  const encarnar = (persona: Alguien, { quienes, vuelta }: Unidad): Alguien => {
    const cambia = comoCambia(persona, quienes, personajes);
    if (!cambia) return persona;
    const id = `${persona.id}~${vuelta}`;
    if (cambia === 'ropa') return { ...persona, id };
    const { pesos, sentados } = ahora.mezcla;
    const suyos = { ...pesos, ...('velocidad' in persona ? {} : sentados) };
    const conAlguien = quienes[0] !== persona;
    const posibles = Object.entries(personajes).flatMap(([clave, personaje]) => {
      const peso = suyos[clave] ?? personaje.peso;
      return peso > 0 && (conAlguien || !esNino(personaje)) ? [[clave, { peso }] as const] : [];
    });
    const otro = escoger(Object.fromEntries(posibles), semilla, id);
    return { ...persona, id, personaje: otro || persona.personaje };
  };

  return {
    agregar(personas) {
      const nuevas = new Map<string, Unidad>();
      for (const persona of personas) {
        const clave = unidadDe(persona);
        let unidad = nuevas.get(clave);
        if (!unidad) {
          const corrido = crearAzar(semilla, 'relevo', clave)();
          unidad = { quienes: [], corrido, vuelta: vueltaDe(corrido) };
          nuevas.set(clave, unidad);
        }
        unidad.quienes.push(persona);
      }
      const suya = new Map<Alguien, Unidad>();
      for (const unidad of nuevas.values()) {
        for (const persona of unidad.quienes) suya.set(persona, unidad);
        if (unidad.quienes.some((uno) => comoCambia(uno, unidad.quienes, personajes))) {
          unidades.push(unidad);
        }
      }
      return personas.map((persona) => {
        const unidad = suya.get(persona);
        return unidad ? encarnar(persona, unidad) : persona;
      });
    },
    pasar(quienes, seVe, ocupado = () => false) {
      const salto = Math.abs(quienes.horas - ahora.horas) > SALTO;
      ahora = quienes;
      const cambios: Relevado[][] = [];
      const miran = salto ? unidades.length : Math.min(SE_MIRAN, unidades.length);
      for (let i = 0; i < miran && (salto || cambios.length < CAMBIAN); i++) {
        sigue = (sigue + 1) % unidades.length;
        const unidad = unidades[sigue];
        if (!unidad) continue;
        const vuelta = vueltaDe(unidad.corrido);
        if (vuelta === unidad.vuelta) continue;
        if (unidad.quienes.some(seVe)) {
          unidad.desde = undefined;
          continue;
        }
        unidad.desde ??= salto ? Number.NEGATIVE_INFINITY : ahora.horas;
        if (!salto && Math.abs(ahora.horas - unidad.desde) < SIN_VERSE) continue;
        // Nadie lo ve, pero puede encontrárselo después con lo que compró: cambia apenas termine.
        if (unidad.quienes.some(ocupado)) continue;
        unidad.vuelta = vuelta;
        unidad.desde = undefined;
        cambios.push(
          unidad.quienes.flatMap((persona) => {
            const otra = encarnar(persona, unidad);
            return otra === persona ? [] : [{ persona, ahora: otra }];
          }),
        );
      }
      return cambios;
    },
  };
}

/**
 * Quien trabaja o baila es siempre el mismo. De los clientes que no se mueven de su puesto y de quienes están con un niño cambia solo la persona,
 * para que ningún niño quede solo. Los demás pueden ser cualquiera.
 */
function comoCambia(
  persona: Alguien,
  grupo: readonly Alguien[],
  personajes: Gente['personajes'],
): 'ropa' | 'todo' | undefined {
  const suyo = personajes[persona.personaje];
  if (!suyo) return undefined;
  if ('velocidad' in persona) {
    return persona.empuja || persona.atiende || persona.negocio ? undefined : 'todo';
  }
  if (persona.baile || persona.rutina) return undefined;
  // Con peso 0, y sin ser un niño, es alguien de ese oficio.
  if (suyo.peso === 0 && !esNino(suyo)) return undefined;
  const conNino = grupo.some(({ personaje }) => {
    const otro = personajes[personaje];
    return otro !== undefined && esNino(otro);
  });
  const fijo = persona.negocio !== undefined && !persona.compra;
  return conNino || fijo ? 'ropa' : 'todo';
}
