import { type Aves, type EstadoDeAves, moverAves, SIN_AVES } from '../animales/aves.ts';
import {
  type Animales,
  type EstadoDeAnimales,
  estorbosDeAnimales,
  moverAnimales,
} from '../animales/manada.ts';
import type { Arriba } from '../choques/arriba.ts';
import type { Choques } from '../choques/choques.ts';
import type { Ciudad, Ritmo } from '../ciudad/contrato.ts';
import { pasarHora } from '../luz/dia.ts';
import { crearProyeccion, type Punto } from '../mapa/proyeccion.ts';
import { abrirNegocios, type NegocioPuesto, postesAbiertos } from '../negocios/negocios.ts';
import { avanzarTrafico, type Circulacion, crearCirculacion } from '../transito/avanzar.ts';
import type { Calles } from '../transito/calles.ts';
import { type Bulto, bultosCerca, rodear } from '../transito/esquivar.ts';
import type { Foco } from '../transito/reparto.ts';
import { girarHacia, rodar, trasElGolpe } from './monopatin.ts';

/** Lo que se le pide al jugador en un paso, venga de teclas, de dedos o de una prueba. */
export interface Orden {
  /** De -1 a 1. */
  readonly adelante: number;
  /** De -1 a 1, positivo a la derecha. */
  readonly lado: number;
  /** Hacia dónde mira, en radianes: 0 es el norte y crece hacia el oriente. */
  readonly rumbo: number;
  readonly correr: boolean;
  /** Si va en monopatín. Ahí va hacia donde mira y `lado` no cuenta. */
  readonly monopatin?: boolean;
}

export interface Jugador extends Punto {
  /** Hacia dónde va su cuerpo. Puede no ser hacia donde mira. */
  readonly rumbo: number;
  /** Si va por encima de un puente. Falta si va por el suelo. */
  readonly arriba?: true;
  /** Falta si va a pie. La velocidad es en metros por segundo, negativa si va para atrás. */
  readonly monopatin?: { readonly velocidad: number };
}

/** Todo lo que cambia mientras se juega. Son solo datos: se puede guardar y seguir después. */
export interface Mundo {
  readonly paso: number;
  /** De 0 a 24, sin llegar a 24. */
  readonly hora: number;
  readonly jugador: Jugador;
  readonly animales: EstadoDeAnimales;
  readonly aves: EstadoDeAves;
  /** Claves de los negocios abiertos. No sale solo de la hora: el que abre espera a que el jugador se quite. */
  readonly abiertos: readonly string[];
  /** Los carros en la calle. Falta si la ciudad no tiene tránsito. */
  readonly circulacion?: Circulacion;
}

/** Lo que rodea al jugador. No cambia al jugar: lo que cambia está en `Mundo`. */
export interface Entorno {
  readonly choques: Choques;
  /** Falta si la ciudad no tiene puentes. */
  readonly arriba?: Arriba | undefined;
  readonly animales?: Animales;
  readonly aves?: Aves;
  readonly negocios?: readonly NegocioPuesto[];
  readonly calles?: Calles | undefined;
}

/** Lo que puede cambiar de un cuadro a otro sin ser parte del mundo. */
export interface Condiciones {
  /** Sin él, la hora se queda donde está. */
  readonly ritmo?: readonly Ritmo[] | undefined;
  /** El equipo pide menos movimiento. */
  readonly quietos?: boolean;
  /** Alrededor de dónde andan los carros. Si falta, alrededor del jugador. */
  readonly foco?: Foco | undefined;
}

/** Segundos de cada paso. Es fijo para que en un equipo lento y en uno rápido se llegue al mismo sitio. */
export const PASO = 1 / 60;
/** Más pasos en un cuadro serían un salto, como al volver a la pestaña. */
const PASOS_POR_CUADRO = 5;
/** Metros. */
export const RADIO_JUGADOR = 0.35;
/** Los carros se mueven cada tantos pasos: son lo más costoso y al dibujar no se nota. */
export const PASOS_POR_CARRO = 2;
/** Metros a los que se mira si un carro estorba. */
const CARROS_CERCA = 3;
const MEDIODIA = 12;
/** Metros por segundo, como en Bogotown. */
const CAMINANDO = 1.7;
const CORRIENDO = 5.25;
const SIN_ANIMALES: Animales = { bandadas: [], perros: [], inicio: {} };

export function crearMundo(
  { origen, paseo, luz, trafico }: Pick<Ciudad, 'origen' | 'paseo' | 'luz' | 'trafico'>,
  {
    animales = SIN_ANIMALES,
    aves = SIN_AVES,
    negocios = [],
    calles,
  }: Omit<Entorno, 'choques'> = {},
): Mundo {
  const punto = crearProyeccion(origen).aMetros(paseo?.desde ?? origen);
  const hora = luz?.entrada ?? MEDIODIA;
  return {
    paso: 0,
    hora,
    jugador: { ...punto, rumbo: ((paseo?.giro ?? 0) * Math.PI) / 180 },
    animales: animales.inicio,
    aves: aves.inicio,
    abiertos: abrirNegocios(negocios, [], hora, { ...punto, radio: RADIO_JUGADOR }),
    ...(calles && trafico ? { circulacion: crearCirculacion(calles, trafico, punto) } : {}),
  };
}

/** Lleva el mundo a una hora, con los negocios que abren a esa hora. */
export function ponerHora(
  mundo: Mundo,
  hora: number,
  negocios: readonly NegocioPuesto[] = [],
): Mundo {
  const jugador = { ...mundo.jugador, radio: RADIO_JUGADOR };
  return { ...mundo, hora, abiertos: abrirNegocios(negocios, mundo.abiertos, hora, jugador) };
}

/** Un paso. A pie arranca y frena de una, sin resbalar: así se siente suelto. */
export function avanzar(
  mundo: Mundo,
  orden: Orden,
  { choques, arriba, animales = SIN_ANIMALES, aves = SIN_AVES, negocios = [], calles }: Entorno,
  { ritmo, quietos = false, foco }: Condiciones = {},
): Mundo {
  const paso = mundo.paso + 1;
  const hora = ritmo ? pasarHora(mundo.hora, PASO, ritmo) : mundo.hora;
  // Abren antes de que el jugador se mueva: así choca con ellos desde este mismo paso.
  const { abiertos } = ponerHora(mundo, hora, negocios);
  const puestos = postesAbiertos(negocios, abiertos);
  const { circulacion } = mundo;
  const tocaMoverlos = paso % PASOS_POR_CARRO === 0;
  const enLaCalle =
    calles && circulacion && !mundo.jugador.arriba && seMueve(mundo.jugador, orden)
      ? bultosCerca(circulacion, calles, mundo.jugador, CARROS_CERCA)
      : [];
  const movido =
    arriba && mundo.jugador.arriba
      ? moverJugador(mundo.jugador, orden, arriba.choques, [], enLaCalle)
      : moverJugador(
          mundo.jugador,
          orden,
          choques,
          [...estorbosDeAnimales(animales, mundo.animales), ...puestos],
          enLaCalle,
        );
  const jugador = arriba ? ubicar(movido, arriba) : movido;
  // Animales y carros van después: así miran dónde quedó de verdad quien camina, y nunca se le meten encima.
  const visita = { ahora: jugador, radio: RADIO_JUGADOR, segundos: PASO, quietos, hora };
  return {
    ...mundo,
    paso,
    hora,
    jugador,
    animales: moverAnimales(animales, mundo.animales, visita),
    aves: moverAves(aves, mundo.aves, visita),
    abiertos,
    ...(calles &&
      circulacion &&
      tocaMoverlos && {
        circulacion: avanzarTrafico(
          circulacion,
          calles,
          { foco: foco ?? jugador, estorbos: jugador.arriba ? [] : [jugador], quietos },
          PASO * PASOS_POR_CARRO,
        ),
      }),
  };
}

/** Anota si quedó por encima de un puente o por el suelo. */
function ubicar({ arriba: iba, ...jugador }: Jugador, arriba: Arriba): Jugador {
  return arriba.quedaArriba(jugador, iba === true) ? { ...jugador, arriba: true } : jugador;
}

/** Si en este paso puede cambiar de sitio o de rumbo. */
export function seMueve({ rumbo, monopatin }: Jugador, orden: Orden): boolean {
  // Bajarse también cuenta, aunque no se mueva de ahí.
  if (!orden.monopatin) return orden.adelante !== 0 || orden.lado !== 0 || monopatin !== undefined;
  const quieto = monopatin?.velocidad === 0 && girarHacia(rumbo, orden.rumbo) === 0;
  return orden.adelante !== 0 || !quieto;
}

/** Detiene el monopatín en seco, como al salir de la página. */
export const frenar = (mundo: Mundo): Mundo =>
  mundo.jugador.monopatin
    ? { ...mundo, jugador: { ...mundo.jugador, monopatin: { velocidad: 0 } } }
    : mundo;

type Obstaculos = readonly [
  choques: Choques,
  estorbos: Parameters<Choques['mover']>[3],
  carros: readonly Bulto[],
];

function moverJugador(jugador: Jugador, orden: Orden, ...obstaculos: Obstaculos): Jugador {
  if (orden.monopatin) return moverEnMonopatin(jugador, orden, obstaculos);
  const { monopatin: _seBajo, ...aPie } = jugador;
  const { adelante, lado, rumbo, correr } = orden;
  // En diagonal no se va más rápido.
  const fuerza = Math.max(1, Math.hypot(adelante, lado));
  const metros = ((correr ? CORRIENDO : CAMINANDO) * PASO) / fuerza;
  const [sen, cos] = [Math.sin(rumbo), Math.cos(rumbo)];
  const dx = (adelante * sen + lado * cos) * metros;
  const dz = (lado * sen - adelante * cos) * metros;
  if (dx === 0 && dz === 0) return jugador.monopatin ? aPie : jugador;
  return { ...aPie, ...desplazar(jugador, dx, dz, obstaculos), rumbo: Math.atan2(dx, -dz) };
}

function moverEnMonopatin(jugador: Jugador, orden: Orden, obstaculos: Obstaculos): Jugador {
  // Al subirse apunta a donde se mira.
  const { velocidad: iba } = jugador.monopatin ?? { velocidad: 0 };
  const apunta = jugador.monopatin ? jugador.rumbo : orden.rumbo;
  const { velocidad, rumbo } = rodar({ velocidad: iba, rumbo: apunta }, orden, PASO);
  if (velocidad === 0) return { ...jugador, rumbo, monopatin: { velocidad } };
  const metros = velocidad * PASO;
  const llega = desplazar(jugador, Math.sin(rumbo) * metros, -Math.cos(rumbo) * metros, obstaculos);
  const andado = Math.hypot(llega.x - jugador.x, llega.z - jugador.z);
  return {
    ...jugador,
    ...llega,
    rumbo,
    monopatin: { velocidad: trasElGolpe(velocidad, andado, PASO) },
  };
}

/** Hasta dónde alcanza a correrse, con muros, estorbos y carros de por medio. */
function desplazar(
  { x, z }: Punto,
  dx: number,
  dz: number,
  [choques, estorbos, carros]: Obstaculos,
): Punto {
  const rodeando = rodear({ x, z }, { x: x + dx, z: z + dz }, RADIO_JUGADOR, carros);
  const llega = choques.mover({ x, z }, rodeando, RADIO_JUGADOR, estorbos);
  // Un muro puede desviarlo hacia el carro que rodea. Entre los dos no cabe: se queda.
  const cabe = llega === rodear({ x, z }, llega, RADIO_JUGADOR, carros);
  return cabe ? { x: llega.x, z: llega.z } : { x, z };
}

/** Cuántos pasos caben en el tiempo que pasó y cuánto sobra para el próximo cuadro. */
export function repartirTiempo(guardado: number, transcurrido: number) {
  const total = guardado + transcurrido;
  // La milésima perdona el redondeo de sumar cuadros de un sesentavo.
  const caben = Math.floor(total / PASO + 0.001);
  if (caben > PASOS_POR_CUADRO) return { pasos: PASOS_POR_CUADRO, guardado: 0 };
  return { pasos: caben, guardado: Math.max(total - caben * PASO, 0) };
}
