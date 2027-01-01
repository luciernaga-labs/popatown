import { giroCorto } from '../mapa/medir.ts';

/** Lo que se le pide al monopatín en un paso. */
export interface Manejo {
  /** De -1 a 1. Para atrás frena primero. */
  readonly adelante: number;
  /** Hacia dónde se mira, en radianes: el monopatín dobla hasta ir para allá. */
  readonly rumbo: number;
  /** Con toda. */
  readonly correr: boolean;
}

export interface Rodada {
  /** Metros por segundo. Negativa si va para atrás. */
  readonly velocidad: number;
  /** Hacia dónde apunta, en radianes. */
  readonly rumbo: number;
}

/** Metros por segundo. */
const NORMAL = 6;
const CON_TODA = 9;
const PARA_ATRAS = 1.2;
/** Metros por segundo al cuadrado: al arrancar, al soltar y al frenar. */
const ARRANQUE = 4;
const AL_SOLTAR = 6;
const FRENADO = 10;
/** Radianes por segundo que dobla por cada radián que le falta. */
const RESPUESTA = 10;
/** Radianes por segundo casi quieto. */
const GIRO_MAXIMO = 4;
/** Metros por segundo al cuadrado hacia el lado: a más velocidad, la curva sale más abierta. */
const AGARRE = 16;
/** Parte de la velocidad con que sale de una curva cerrada. */
const EN_CURVA = 0.25;
/** Radianes. Menos ya no se nota. */
const DERECHO = 1e-4;
/** Si un golpe le deja menos de esta parte de su velocidad, fue de frente y se detiene. De lado, resbala. */
const DE_FRENTE = 0.5;

/** Radianes de un rumbo a otro por el lado más corto. */
export const girarHacia = (desde: number, hasta: number) => giroCorto(hasta - desde);

/** Velocidad y rumbo tras unos segundos, sin mirar si algo estorba. */
export function rodar(
  { velocidad, rumbo }: Rodada,
  { adelante, rumbo: mira, correr }: Manejo,
  segundos: number,
): Rodada {
  const falta = girarHacia(rumbo, mira);
  const puede = Math.min(GIRO_MAXIMO, AGARRE / Math.max(Math.abs(velocidad), 0.1));
  const gira = Math.min(Math.max(falta * RESPUESTA, -puede), puede) * segundos;
  const tope = correr ? CON_TODA : NORMAL;
  const meta =
    adelante > 0 ? adelante * tope * Math.max(Math.cos(falta), EN_CURVA) : adelante * PARA_ATRAS;
  const cambio = aceleracion(velocidad, meta, adelante) * segundos;
  return {
    velocidad: velocidad + Math.min(Math.max(meta - velocidad, -cambio), cambio),
    rumbo: Math.abs(falta) < DERECHO ? mira : rumbo + gira,
  };
}

function aceleracion(velocidad: number, meta: number, adelante: number): number {
  if (velocidad > 0 && adelante < 0) return FRENADO;
  return Math.abs(meta) > Math.abs(velocidad) ? ARRANQUE : AL_SOLTAR;
}

/** La velocidad que queda después de un paso en el que solo se alcanzó a andar esos metros. */
export function trasElGolpe(velocidad: number, andado: number, segundos: number): number {
  const real = andado / segundos;
  return real < Math.abs(velocidad) * DE_FRENTE ? Math.sign(velocidad) * real : velocidad;
}

/** Radianes. Más doblado no se vería como un manubrio. */
const DOBLA_MAXIMO = 0.5;

/** Cuánto dobla el manubrio para ir a donde se mira. */
export const doblarManubrio = (rumbo: number, mira: number) =>
  Math.min(Math.max(girarHacia(rumbo, mira) * 2, -DOBLA_MAXIMO), DOBLA_MAXIMO);
