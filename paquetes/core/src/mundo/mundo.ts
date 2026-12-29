import type { Choques } from '../choques/choques.ts';
import type { Ciudad, Ritmo } from '../ciudad/contrato.ts';
import { pasarHora } from '../luz/dia.ts';
import { crearProyeccion, type Punto } from '../mapa/proyeccion.ts';

/** Lo que se le pide al jugador en un paso, venga de teclas, de dedos o de una prueba. */
export interface Orden {
  /** De -1 a 1. */
  readonly adelante: number;
  /** De -1 a 1, positivo a la derecha. */
  readonly lado: number;
  /** Hacia dónde mira, en radianes: 0 es el norte y crece hacia el oriente. */
  readonly rumbo: number;
  readonly correr: boolean;
}

export interface Jugador extends Punto {
  /** Hacia dónde va su cuerpo. Puede no ser hacia donde mira. */
  readonly rumbo: number;
}

/** Todo lo que cambia mientras se juega. Son solo datos: se puede guardar y seguir después. */
export interface Mundo {
  readonly paso: number;
  /** De 0 a 24, sin llegar a 24. */
  readonly hora: number;
  readonly jugador: Jugador;
}

/** Segundos de cada paso. Es fijo para que en un equipo lento y en uno rápido se llegue al mismo sitio. */
export const PASO = 1 / 60;
/** Más pasos en un cuadro serían un salto, como al volver a la pestaña. */
const PASOS_POR_CUADRO = 5;
/** Metros. */
export const RADIO_JUGADOR = 0.35;
const MEDIODIA = 12;
/** Metros por segundo, como en Bogotown. */
const CAMINANDO = 1.7;
const CORRIENDO = 5.25;

export function crearMundo({
  origen,
  paseo,
  luz,
}: Pick<Ciudad, 'origen' | 'paseo' | 'luz'>): Mundo {
  const punto = crearProyeccion(origen).aMetros(paseo?.desde ?? origen);
  return {
    paso: 0,
    hora: luz?.entrada ?? MEDIODIA,
    jugador: { ...punto, rumbo: ((paseo?.giro ?? 0) * Math.PI) / 180 },
  };
}

/**
 * Un paso. Arranca y frena de una, sin resbalar: así se siente suelto. Sin `ritmo`, la hora se queda
 * donde está.
 */
export function avanzar(
  mundo: Mundo,
  orden: Orden,
  choques: Choques,
  ritmo?: readonly Ritmo[],
): Mundo {
  const { jugador } = mundo;
  const paso = mundo.paso + 1;
  const hora = ritmo ? pasarHora(mundo.hora, PASO, ritmo) : mundo.hora;
  const { adelante, lado, rumbo, correr } = orden;
  // En diagonal no se va más rápido.
  const fuerza = Math.max(1, Math.hypot(adelante, lado));
  const metros = ((correr ? CORRIENDO : CAMINANDO) * PASO) / fuerza;
  const [sen, cos] = [Math.sin(rumbo), Math.cos(rumbo)];
  const dx = (adelante * sen + lado * cos) * metros;
  const dz = (lado * sen - adelante * cos) * metros;
  if (dx === 0 && dz === 0) return { paso, hora, jugador };
  const { x, z } = jugador;
  const llega = choques.mover({ x, z }, { x: x + dx, z: z + dz }, RADIO_JUGADOR);
  return { paso, hora, jugador: { x: llega.x, z: llega.z, rumbo: Math.atan2(dx, -dz) } };
}

/** Cuántos pasos caben en el tiempo que pasó y cuánto sobra para el próximo cuadro. */
export function repartirTiempo(guardado: number, transcurrido: number) {
  const total = guardado + transcurrido;
  // La milésima perdona el redondeo de sumar cuadros de un sesentavo.
  const caben = Math.floor(total / PASO + 0.001);
  if (caben > PASOS_POR_CUADRO) return { pasos: PASOS_POR_CUADRO, guardado: 0 };
  return { pasos: caben, guardado: Math.max(total - caben * PASO, 0) };
}
