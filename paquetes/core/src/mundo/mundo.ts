import { type Aves, type EstadoDeAves, moverAves, SIN_AVES } from '../animales/aves.ts';
import {
  type Acompanante,
  type EstadoDeCompanero,
  moverCompanero,
  traerCompanero,
} from '../animales/companero.ts';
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
import {
  avanzarTrafico,
  type Circulacion,
  crearCirculacion,
  type Estorbo,
} from '../transito/avanzar.ts';
import type { Calles } from '../transito/calles.ts';
import { cebrasAlFrente } from '../transito/cebras.ts';
import { type Bulto, bordeDe, bultosCerca, rodear } from '../transito/esquivar.ts';
import { type Parqueado, parqueadosCerca } from '../transito/parqueados.ts';
import type { Foco } from '../transito/reparto.ts';
import { verCalle } from './compania.ts';
import { type Marcha, manejar } from './manejo.ts';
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
  /** El carro que maneja. Falta si no va en uno. Ahí `x`, `z` y `rumbo` son los del carro. */
  readonly carro?: CarroPropio;
}

export interface CarroPropio extends Pick<Parqueado, 'id' | 'vehiculo' | 'tono'>, Marcha {}

/** Todo lo que cambia mientras se juega. Son solo datos: se puede guardar y seguir después. */
export interface Mundo {
  readonly paso: number;
  /** De 0 a 24, sin llegar a 24. */
  readonly hora: number;
  readonly jugador: Jugador;
  readonly animales: EstadoDeAnimales;
  readonly aves: EstadoDeAves;
  /** Falta si nadie acompaña al jugador. */
  readonly companero?: EstadoDeCompanero;
  /** Claves de los negocios abiertos. No sale solo de la hora: el que abre espera a que el jugador se quite. */
  readonly abiertos: readonly string[];
  /** Los carros en la calle. Falta si la ciudad no tiene tránsito. */
  readonly circulacion?: Circulacion;
  /** Los carros quietos. El que maneja el jugador no está: vuelve a la lista donde lo deje. */
  readonly parqueados: readonly Parqueado[];
}

/** Lo que rodea al jugador. No cambia al jugar: lo que cambia está en `Mundo`. */
export interface Entorno {
  readonly choques: Choques;
  /** Falta si la ciudad no tiene puentes. */
  readonly arriba?: Arriba | undefined;
  readonly animales?: Animales;
  readonly aves?: Aves;
  readonly companero?: Acompanante | undefined;
  readonly negocios?: readonly NegocioPuesto[];
  readonly calles?: Calles | undefined;
  /** Falta si no hay a qué carro subirse. */
  readonly manejo?: Manejo | undefined;
}

export interface Manejo {
  /** Los de un carro: no se sale de la calzada. */
  readonly choques: Choques;
  /** Cómo están los carros parqueados al empezar. */
  readonly inicio: readonly Parqueado[];
}

/** Lo que puede cambiar de un cuadro a otro sin ser parte del mundo. */
export interface Condiciones {
  /** Sin él, la hora se queda donde está. */
  readonly ritmo?: readonly Ritmo[] | undefined;
  /** El equipo pide menos movimiento. */
  readonly quietos?: boolean;
  /** Alrededor de dónde andan los carros. Si falta, alrededor del jugador. */
  readonly foco?: Foco | undefined;
  /** Dónde va quien camina cerca. Solo hace falta al manejar. */
  readonly gente?: readonly Punto[] | undefined;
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
/** Metros desde el centro del carro. Con toda frena en menos. */
const VE_LA_CEBRA = 20;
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
    companero,
    negocios = [],
    calles,
    manejo,
  }: Omit<Entorno, 'choques'> = {},
): Mundo {
  const punto = crearProyeccion(origen).aMetros(paseo?.desde ?? origen);
  const hora = luz?.entrada ?? MEDIODIA;
  const jugador = { ...punto, rumbo: ((paseo?.giro ?? 0) * Math.PI) / 180 };
  return {
    paso: 0,
    hora,
    jugador,
    animales: animales.inicio,
    aves: aves.inicio,
    ...(companero && { companero: traerCompanero(jugador, companero) }),
    abiertos: abrirNegocios(negocios, [], hora, { ...punto, radio: RADIO_JUGADOR }),
    parqueados: manejo?.inicio ?? [],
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

/** Trae a quien acompaña al jugador, a su lado, o lo manda a casa. */
export function acompanar(mundo: Mundo, { companero }: Entorno, va: boolean): Mundo {
  if (va === (mundo.companero !== undefined)) return mundo;
  const { companero: _, ...solo } = mundo;
  return va && companero ? { ...solo, companero: traerCompanero(mundo.jugador, companero) } : solo;
}

/** Un paso. A pie arranca y frena de una, sin resbalar: así se siente suelto. */
export function avanzar(
  mundo: Mundo,
  orden: Orden,
  entorno: Entorno,
  { ritmo, quietos = false, foco, gente = [] }: Condiciones = {},
): Mundo {
  const { choques, arriba, animales = SIN_ANIMALES, aves = SIN_AVES } = entorno;
  const { negocios = [], calles, manejo } = entorno;
  const paso = mundo.paso + 1;
  const hora = ritmo ? pasarHora(mundo.hora, PASO, ritmo) : mundo.hora;
  // Abren antes de que el jugador se mueva: así choca con ellos desde este mismo paso.
  const { abiertos } = ponerHora(mundo, hora, negocios);
  const puestos = postesAbiertos(negocios, abiertos);
  const { circulacion } = mundo;
  const estorbos = [...estorbosDeAnimales(animales, mundo.animales), ...puestos];
  const tocaMoverlos = paso % PASOS_POR_CARRO === 0;
  const medidas = calles?.vehiculos[mundo.jugador.carro?.vehiculo ?? ''];
  const enLaCalle =
    calles && !mundo.jugador.arriba && seMueve(mundo.jugador, orden)
      ? carrosCerca(mundo, calles, CARROS_CERCA + (medidas?.largo ?? 0) / 2)
      : [];
  const mover = (): Jugador => {
    const { carro } = mundo.jugador;
    if (carro && medidas && manejo) {
      const { x, z, rumbo } = mundo.jugador;
      // Hacia atrás, el frente es la cola.
      const hacia = { x, z, rumbo: carro.velocidad < 0 ? rumbo + Math.PI : rumbo };
      const cebras = cebrasAlFrente(
        calles?.cebras ?? [],
        hacia,
        VE_LA_CEBRA,
        mundo.circulacion?.reloj ?? 0,
      );
      const via = { choques: manejo.choques, estorbos, carros: enLaCalle, gente, cebras };
      return moverCarro(mundo.jugador, carro, orden, medidas, via);
    }
    const movido =
      arriba && mundo.jugador.arriba
        ? moverJugador(mundo.jugador, orden, arriba.choques, [], enLaCalle)
        : moverJugador(mundo.jugador, orden, choques, estorbos, enLaCalle);
    return arriba ? ubicar(movido, arriba) : movido;
  };
  const jugador = mover();
  // Animales y carros van después: así miran dónde quedó de verdad quien camina, y nunca se le meten encima.
  const radio = medidas ? medidas.largo / 2 : RADIO_JUGADOR;
  const visita = { ahora: jugador, radio, segundos: PASO, quietos, hora };
  const acompana =
    entorno.companero &&
    mundo.companero &&
    moverCompanero(
      mundo.companero,
      {
        dueno: jugador,
        enCarro: jugador.carro !== undefined,
        mira: orden.rumbo,
        segundos: PASO,
        quietos,
        estorbos: jugador.arriba ? [] : estorbos,
        ...(calles && { calle: verCalle(circulacion, mundo.parqueados, calles, jugador) }),
      },
      entorno.companero,
    );
  const enElPiso = acompana && !acompana.arriba && !acompana.subido ? [acompana] : [];
  return {
    ...mundo,
    paso,
    hora,
    jugador,
    animales: moverAnimales(animales, mundo.animales, visita),
    aves: moverAves(aves, mundo.aves, visita),
    ...(acompana && { companero: acompana }),
    abiertos,
    ...(calles &&
      circulacion &&
      tocaMoverlos && {
        circulacion: avanzarTrafico(
          circulacion,
          calles,
          {
            foco: foco ?? jugador,
            estorbos: [...anteQuienFrenan(mundo, jugador, calles), ...enElPiso],
            quietos,
          },
          PASO * PASOS_POR_CARRO,
        ),
      }),
  };
}

/** Lo que ocupan los carros que andan y los parqueados, alrededor del jugador. */
export function carrosCerca(mundo: Mundo, calles: Calles, metros: number): Bulto[] {
  const { circulacion, parqueados, jugador } = mundo;
  return [
    ...(circulacion ? bultosCerca(circulacion, calles, jugador, metros) : []),
    ...parqueadosCerca(parqueados, calles.vehiculos, jugador, metros),
  ];
}

/** El carro que maneja el jugador y los que ha dejado a menos de esos metros. */
export function carrosDelJugador(
  { parqueados, jugador }: Mundo,
  calles: Calles | undefined,
  metros: number,
): Bulto[] {
  const { carro } = jugador;
  const suyos = [
    ...(carro ? [{ ...carro, ...jugador }] : []),
    ...parqueados.filter(({ movido }) => movido),
  ];
  return calles ? parqueadosCerca(suyos, calles.vehiculos, jugador, metros) : [];
}

/** El jugador, con su carro si lo lleva, y los que ha dejado por ahí. Los demás parqueados no estorban. */
const anteQuienFrenan = (mundo: Mundo, jugador: Jugador, calles: Calles): readonly Estorbo[] => [
  ...(jugador.arriba || jugador.carro ? [] : [jugador]),
  ...carrosDelJugador({ ...mundo, jugador }, calles, Number.POSITIVE_INFINITY).map((bulto, i) => ({
    ...{ x: bulto.x, z: bulto.z },
    borde: bordeDe(bulto),
    // El que maneja va de primero.
    ...(i === 0 && jugador.carro && { marcha: jugador.carro.velocidad }),
  })),
];

/** Anota si quedó por encima de un puente o por el suelo. */
function ubicar({ arriba: iba, ...jugador }: Jugador, arriba: Arriba): Jugador {
  return arriba.quedaArriba(jugador, iba === true) ? { ...jugador, arriba: true } : jugador;
}

/** Si en este paso puede cambiar de sitio o de rumbo. */
export function seMueve({ rumbo, monopatin, carro }: Jugador, orden: Orden): boolean {
  if (carro) return orden.adelante !== 0 || carro.velocidad !== 0 || carro.timon !== 0;
  // Bajarse también cuenta, aunque no se mueva de ahí.
  if (!orden.monopatin) return orden.adelante !== 0 || orden.lado !== 0 || monopatin !== undefined;
  const quieto = monopatin?.velocidad === 0 && girarHacia(rumbo, orden.rumbo) === 0;
  return orden.adelante !== 0 || !quieto;
}

/** Detiene el monopatín o el carro en seco, como al salir de la página. */
export function frenar(mundo: Mundo): Mundo {
  const { jugador } = mundo;
  if (jugador.carro) {
    return { ...mundo, jugador: { ...jugador, carro: { ...jugador.carro, velocidad: 0 } } };
  }
  return jugador.monopatin
    ? { ...mundo, jugador: { ...jugador, monopatin: { velocidad: 0 } } }
    : mundo;
}

type Obstaculos = readonly [
  choques: Choques,
  estorbos: Parameters<Choques['mover']>[3],
  carros: readonly Bulto[],
];

function moverCarro(
  jugador: Jugador,
  { velocidad, timon, ...cual }: CarroPropio,
  orden: Orden,
  medidas: Pick<Bulto, 'largo' | 'ancho'>,
  via: Parameters<typeof manejar>[3],
): Jugador {
  const { x, z, rumbo } = jugador;
  const { pose, ...marcha } = manejar(
    { pose: { x, z, rumbo }, velocidad, timon },
    orden,
    medidas,
    via,
    PASO,
  );
  return { ...pose, carro: { ...cual, ...marcha } };
}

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
