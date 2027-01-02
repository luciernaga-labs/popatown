import {
  avanzar,
  crearArriba,
  crearChoques,
  crearMundo,
  type Estorbos,
  type Mundo,
  metrosALinea,
  metrosEntre,
  PASO,
  type Punto,
  RADIO_JUGADOR,
  reunirEstorbos,
  rumboA,
} from '@popatown/core';
import { popayan } from '../index.ts';
import { proyeccion, relieve } from './ciudad.ts';

// Para las pruebas: lo que estorba en la calle y alguien que la camina.

export const estorbos = reunirEstorbos(popayan, relieve, proyeccion);
/** Con todos los negocios abiertos y toda la gente: es cuando más estorba la ciudad. */
export const conTodo: Estorbos = {
  muros: estorbos.muros,
  postes: [
    ...estorbos.postes,
    ...estorbos.personas,
    ...estorbos.negocios.flatMap(({ postes }) => postes),
  ],
};
export const choques = crearChoques(estorbos);
export const arriba = crearArriba(relieve);
export const entorno = { choques, arriba };
export const inicio = crearMundo(popayan);
export const MONOPATIN = { id: -1, vehiculo: 'monopatin', tono: 0, velocidad: 0 };

/** Metros que alguien se mete en el estorbo más cercano; negativo si le sobra espacio. */
export function metidoEn(en: Punto, { muros, postes }: Estorbos): number {
  let libre = Number.POSITIVE_INFINITY;
  for (const muro of muros) libre = Math.min(libre, metrosALinea(en, muro));
  for (const { centro, radio } of postes) libre = Math.min(libre, metrosEntre(en, centro) - radio);
  return RADIO_JUGADOR - libre;
}

/** Metros por segundo. */
const VELOCIDAD = { caminando: 1.7, corriendo: 5.25, monopatin: 6 };

/**
 * Va derecho de punto en punto, hasta llegar o hasta quedarse atascado. Cuenta cada paso y, por cada parada, cuántas
 * veces se demoró lo que tarda en línea recta.
 */
export function caminar(
  [salida, ...paradas]: readonly Punto[],
  { correr = true, desde = inicio, con = entorno, margen = 0.4 }: Paseo = {},
) {
  if (!salida) throw new Error('Falta de dónde sale');
  let mundo: Mundo = { ...desde, jugador: { ...desde.jugador, ...salida, rumbo: 0 } };
  const { monopatin } = mundo.jugador;
  const velocidad = VELOCIDAD[monopatin ? 'monopatin' : correr ? 'corriendo' : 'caminando'];
  const pasos = [mundo];
  const demoras: number[] = [];
  for (const parada of paradas) {
    const derecho = metrosEntre(mundo.jugador, parada) / velocidad / PASO;
    const sale = pasos.length;
    while (metrosEntre(mundo.jugador, parada) > margen) {
      if (pasos.length - sale > derecho * 1.6 + 120) return { llega: false, pasos, demoras };
      const orden = { adelante: 1, lado: 0, rumbo: rumboA(mundo.jugador, parada), correr };
      mundo = avanzar(mundo, orden, con);
      pasos.push(mundo);
    }
    demoras.push((pasos.length - sale) / derecho);
  }
  return { llega: true, pasos, demoras };
}

interface Paseo {
  readonly correr?: boolean;
  readonly desde?: Mundo;
  readonly con?: Parameters<typeof avanzar>[2];
  /** Metros a los que ya se cuenta como llegar. */
  readonly margen?: number;
}

/** A qué altura lleva los pies en cada paso. */
export const alturasDe = (pasos: readonly Mundo[]) =>
  pasos.map(({ jugador }) => relieve.alturaEn(jugador, jugador.arriba));

/** Lo que más sube o baja de una altura a la siguiente. */
export const saltoMayor = (alturas: readonly number[]) =>
  Math.max(...alturas.slice(1).map((alto, i) => Math.abs(alto - (alturas[i] ?? alto))));
