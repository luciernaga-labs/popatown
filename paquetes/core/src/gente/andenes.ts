import type { Ciudad } from '../ciudad/contrato.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';
import { type Caminante, poblarAndenes } from './persona.ts';
import { lejosDe, partirAndenes, type TramoDeAnden } from './rutas.ts';

/** Metros. */
export interface Vecindad {
  /** Hasta aquí todos los andenes ya tienen su gente, cueste lo que cueste. */
  readonly lista: number;
  /** De ahí hasta aquí se van llenando de a uno por llamada. Quien camina nunca llega a uno vacío. */
  readonly alistar: number;
}

/** Cada tramo mide a lo sumo esto y un poco más: dos que estén más lejos no se tocan. */
const VECINOS = 80;

/**
 * Llena los andenes a medida que alguien se acerca: hacerlo con todo el centro al comienzo tardaría más
 * que armar los edificios. Cada llamada devuelve solo la gente nueva. Después nadie se va ni cambia, y
 * como su lugar sale del tiempo, da igual en qué momento se creó.
 */
export function crearAndenes(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
  semilla: number,
  { lista, alistar }: Vecindad,
  otros: readonly Caminante[],
): (punto: Punto) => readonly Caminante[] {
  let pendientes = partirAndenes(ciudad, suelo, proyeccion).map((tramo) => ({
    tramo,
    eje: ejeDe(tramo),
  }));
  const todos = [...otros];
  const llenar = ({ tramo, eje }: (typeof pendientes)[number]) => {
    const vecinos = todos.filter(({ recorrido }) => lejosDe(eje, recorrido.desde) < VECINOS);
    const nuevos = poblarAndenes(ciudad, tramo.trazar(), semilla, vecinos);
    todos.push(...nuevos);
    return nuevos;
  };
  return (punto) => {
    const cerca = pendientes
      .map((uno) => ({ uno, lejos: lejosDe(uno.eje, punto) }))
      .filter(({ lejos }) => lejos < alistar)
      .sort((a, b) => a.lejos - b.lejos);
    const urgentes = cerca.filter(({ lejos }) => lejos < lista);
    const turno = urgentes.length > 0 ? urgentes : cerca.slice(0, 1);
    if (turno.length === 0) return [];
    const hechos = new Set(turno.map(({ uno }) => uno));
    pendientes = pendientes.filter((uno) => !hechos.has(uno));
    return turno.flatMap(({ uno }) => llenar(uno));
  };
}

const ejeDe = ({ desde, hasta }: TramoDeAnden) => ({
  tipo: 'ruta' as const,
  desde,
  hasta,
  largo: Math.hypot(hasta.x - desde.x, hasta.z - desde.z),
  nivel: 0,
});
