import {
  afluenciaEn,
  conLluvia,
  LLENO,
  type Partes,
  type Quienes,
  quienesEn,
} from '../afluencia/afluencia.ts';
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
import { type Calendario, crearCalendario } from '../calendario/calendario.ts';
import { type Arriba, aLasDosAlturas } from '../choques/arriba.ts';
import type { Choques } from '../choques/choques.ts';
import type { PersonaQuieta } from '../choques/reunir.ts';
import type { Afluencia, Ciudad, Fecha, Ritmo, Vehiculo } from '../ciudad/contrato.ts';
import { pasarHora } from '../luz/dia.ts';
import type { Bulto, VehiculoCerca } from '../mapa/bulto.ts';
import { type CampanaPuesta, toquesEntre } from '../mapa/campanas.ts';
import { crearProyeccion, type Punto } from '../mapa/proyeccion.ts';
import type { Vista } from '../mapa/vista.ts';
import {
  abrirNegocios,
  type Momento,
  type NegocioPuesto,
  postesAbiertos,
} from '../negocios/negocios.ts';
import { type EstadoDelTiempo, pasarTiempo, type Tiempo } from '../tiempo/tiempo.ts';
import {
  avanzarTrafico,
  type Circulacion,
  crearCirculacion,
  type Estorbo,
} from '../transito/avanzar.ts';
import type { Calles } from '../transito/calles.ts';
import { cebrasAlFrente } from '../transito/cebras.ts';
import { bordeDe, bultosCerca, rodear } from '../transito/esquivar.ts';
import { circulosDe, type Parqueado, parqueadosCerca } from '../transito/parqueados.ts';
import { ajustarParqueados, type Parqueo } from '../transito/presentes.ts';
import { ALCANCE, type Foco, MUY_CERCA } from '../transito/reparto.ts';
import { verCalle } from './compania.ts';
import {
  curvaDe,
  EN_CARRO,
  EN_MOTO,
  type Firme,
  type Marcha,
  manejar,
  type Via,
} from './manejo.ts';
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
}

export interface Jugador extends Punto {
  /** Hacia dónde va su cuerpo. Puede no ser hacia donde mira. */
  readonly rumbo: number;
  /** Si va por encima de un puente. Falta si va por el suelo. */
  readonly arriba?: true;
  /** Falta si no va en uno. Ahí va hacia donde mira y `Orden.lado` no cuenta. */
  readonly monopatin?: MonopatinPropio;
  /** El carro o la moto que maneja. Falta si no va en uno. Ahí `x`, `z` y `rumbo` son los del carro. */
  readonly carro?: CarroPropio;
}

type Cual = Pick<Parqueado, 'id' | 'vehiculo' | 'tono'>;
export interface CarroPropio extends Cual, Marcha {}
export interface MonopatinPropio extends Cual {
  /** Metros por segundo, negativa si va para atrás. */
  readonly velocidad: number;
}

/** Todo lo que cambia mientras se juega. Son solo datos: se puede guardar y seguir después. */
export interface Mundo {
  readonly paso: number;
  /** De 0 a 24, sin llegar a 24. */
  readonly hora: number;
  /** Falta si la ciudad es igual todos los días. A medianoche sigue la otra. */
  readonly fecha?: Fecha;
  /** Falta si la ciudad no tiene clima: siempre está seca. */
  readonly tiempo?: EstadoDelTiempo;
  readonly jugador: Jugador;
  readonly animales: EstadoDeAnimales;
  readonly aves: EstadoDeAves;
  /** Falta si nadie acompaña al jugador. */
  readonly companero?: EstadoDeCompanero;
  /** Claves de los negocios abiertos. No sale solo de la hora: el que abre espera a que el jugador se quite. */
  readonly abiertos: readonly string[];
  /** Los carros en la calle. Falta si la ciudad no tiene tránsito. */
  readonly circulacion?: Circulacion;
  /** Los carros, motos y monopatines quietos. El que lleva el jugador no está: vuelve a la lista donde lo deje. */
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
  /** Al sonar espantan a las palomas que tengan cerca. */
  readonly campanas?: readonly CampanaPuesta[];
  /** La gente quieta que llega y se va. */
  readonly personas?: readonly PersonaQuieta[];
  /** Si falta, a toda hora hay lo mismo. */
  readonly afluencia?: Afluencia | undefined;
  /** Si falta, no hay festivos. */
  readonly calendario?: Calendario | undefined;
  readonly calles?: Calles | undefined;
  /** Falta si no hay a qué subirse. */
  readonly manejo?: Manejo | undefined;
}

export interface Manejo {
  /** Falta si todo el piso es plano y parejo. */
  readonly firme?: Firme | undefined;
  /** Todos los que puede haber quietos. */
  readonly inicio: readonly Parqueado[];
  /** Cuáles se quedan cuando hay menos. Si falta, están todos siempre. */
  readonly parqueo?: Parqueo | undefined;
}

/** Lo que puede cambiar de un cuadro a otro sin ser parte del mundo. */
export interface Condiciones {
  /** Sin él, la hora se queda donde está. */
  readonly ritmo?: readonly Ritmo[] | undefined;
  /** El que viene. Se llega a él poco a poco. */
  readonly tiempo?: Tiempo | undefined;
  /** El equipo pide menos movimiento. */
  readonly quietos?: boolean;
  /** Alrededor de dónde andan los carros. Si falta, alrededor del jugador. */
  readonly foco?: Foco | undefined;
  /** Dónde va quien camina cerca. Solo hace falta al manejar. */
  readonly gente?: readonly Punto[] | undefined;
  /** Lo que alcanza a ver quien juega. Si falta, se supone por la distancia y los edificios. */
  readonly vista?: Vista | undefined;
  /** De la gente que llega y se va, quiénes están: los quietos, y las cebras por las que alguien cruza. */
  readonly presentes?:
    | { readonly quietos: ReadonlySet<string>; readonly cebras: ReadonlySet<string> }
    | undefined;
}

/** Segundos de cada paso. Es fijo para que en un equipo lento y en uno rápido se llegue al mismo sitio. */
export const PASO = 1 / 60;
/** Más pasos en un cuadro serían un salto, como al volver a la pestaña. */
const PASOS_POR_CUADRO = 5;
/** Metros. */
export const RADIO_JUGADOR = 0.35;
/** Los carros se mueven cada tantos pasos: son lo más costoso y al dibujar no se nota. */
export const PASOS_POR_CARRO = 2;
/** Cada cuántos pasos llegan y se van los carros parqueados. */
const PASOS_POR_PARQUEADO = 30;
/** Metros a los que un puesto o un parqueado ya no se distingue. */
const SE_PIERDE = 400;
/** Metros. Aunque queden a la espalda, más cerca no llega ni se va un carro. */
const A_LA_ESPALDA = 25;
/** Metros a los que alguien quieto le puede estorbar a quien juega, a su carro o a quien lo acompaña. */
const ESTORBA = 30;
/** Metros a los que se mira si un carro estorba. */
const CARROS_CERCA = 3;
/** Metros desde el centro del carro. Con toda frena en menos. */
const VE_LA_CEBRA = 20;
const MEDIODIA = 12;
/** Metros por segundo, como en Bogotown. */
const CAMINANDO = 1.7;
const CORRIENDO = 5.25;
const SIN_FESTIVOS = crearCalendario();
const SIN_ANIMALES: Animales = { bandadas: [], perros: [], inicio: {} };

export function crearMundo(
  {
    origen,
    paseo,
    luz,
    trafico,
    afluencia,
    fecha,
    festivos,
  }: Pick<Ciudad, 'origen' | 'paseo' | 'luz' | 'trafico' | 'afluencia' | 'fecha' | 'festivos'>,
  {
    animales = SIN_ANIMALES,
    aves = SIN_AVES,
    companero,
    negocios = [],
    calles,
    manejo,
    calendario = crearCalendario(festivos),
  }: Omit<Entorno, 'choques'> = {},
  tiempo?: EstadoDelTiempo,
): Mundo {
  const punto = crearProyeccion(origen).aMetros(paseo?.desde ?? origen);
  const hora = luz?.entrada ?? MEDIODIA;
  const jugador: Jugador = {
    ...punto,
    rumbo: ((paseo?.giro ?? 0) * Math.PI) / 180,
    ...(paseo?.arriba && { arriba: true }),
  };
  const momento = { hora, ...(fecha !== undefined && { fecha }), ...(tiempo && { tiempo }) };
  const partes = partesDe(momento, { afluencia, calendario });
  const { inicio = [], parqueo } = manejo ?? {};
  return {
    paso: 0,
    ...momento,
    jugador,
    animales: animales.inicio,
    aves: aves.inicio,
    ...(companero && { companero: traerCompanero(jugador, companero) }),
    abiertos: abrirNegocios(
      negocios,
      [],
      diasDe(momento, calendario),
      { ...punto, radio: RADIO_JUGADOR },
      undefined,
      tiempo?.lluvia,
    ),
    parqueados: parqueo ? ajustarParqueados(parqueo, inicio, partes.parqueados) : inicio,
    ...(calles && trafico
      ? { circulacion: crearCirculacion(calles, trafico, punto, partes.vehiculos) }
      : {}),
  };
}

/** Qué parte de la gente y de los vehículos debe haber en ese momento. */
export const partesDe = (
  { fecha, hora, tiempo }: Pick<Mundo, 'fecha' | 'hora' | 'tiempo'>,
  { afluencia, calendario = SIN_FESTIVOS }: Pick<Entorno, 'afluencia' | 'calendario'>,
): Partes =>
  conLluvia(
    afluencia && fecha !== undefined ? afluenciaEn(afluencia, calendario, fecha, hora) : LLENO,
    tiempo?.lluvia ?? 0,
  );

/** Quiénes deben salir en ese momento. Falta si son siempre los mismos. */
export const quienesDe = (
  { fecha, hora }: Pick<Mundo, 'fecha' | 'hora'>,
  { afluencia, calendario = SIN_FESTIVOS }: Pick<Entorno, 'afluencia' | 'calendario'>,
): Quienes | undefined =>
  afluencia && fecha !== undefined ? quienesEn(afluencia, calendario, fecha, hora) : undefined;

const diasDe = ({ fecha, hora }: Pick<Mundo, 'fecha' | 'hora'>, calendario: Calendario): Momento =>
  fecha === undefined ? { hora } : { hora, hoy: calendario(fecha), ayer: calendario(fecha - 1) };

/**
 * Lleva el mundo a una hora del mismo día, con los negocios que abren a esa hora. Con `seVe`, los que están a la
 * vista esperan.
 */
export function ponerHora(
  mundo: Mundo,
  hora: number,
  negocios: readonly NegocioPuesto[] = [],
  seVe?: (centro: Punto, radio: number) => boolean,
  calendario: Calendario = SIN_FESTIVOS,
): Mundo {
  const jugador = { ...mundo.jugador, radio: RADIO_JUGADOR };
  const lluvia = mundo.tiempo?.lluvia;
  const abiertos = abrirNegocios(
    negocios,
    mundo.abiertos,
    diasDe({ ...mundo, hora }, calendario),
    jugador,
    seVe,
    lluvia,
  );
  return { ...mundo, hora, abiertos };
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
  { ritmo, tiempo: viene, quietos = false, foco, gente = [], vista, presentes }: Condiciones = {},
): Mundo {
  const { choques, arriba, animales = SIN_ANIMALES, aves = SIN_AVES } = entorno;
  const { negocios = [], campanas = [], calles, manejo, calendario } = entorno;
  const paso = mundo.paso + 1;
  const hora = ritmo ? pasarHora(mundo.hora, PASO, ritmo) : mundo.hora;
  // Un día dura minutos: a medianoche empieza el siguiente.
  const hoy =
    mundo.fecha !== undefined && hora < mundo.hora ? { ...mundo, fecha: mundo.fecha + 1 } : mundo;
  // Abren antes de que el jugador se mueva: así choca con ellos desde este mismo paso.
  const seVe = vista && ((centro: Punto, radio: number) => vista(centro, radio, SE_PIERDE));
  const { abiertos } = ponerHora(hoy, hora, negocios, seVe, calendario);
  const tiempo = viene && mundo.tiempo ? pasarTiempo(mundo.tiempo, viene, PASO) : mundo.tiempo;
  const partes = partesDe({ ...hoy, hora, ...(tiempo && { tiempo }) }, entorno);
  const { circulacion } = mundo;
  const estorbos = estorbosCerca({ ...mundo, abiertos }, entorno, presentes);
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
        (calles?.cebras ?? []).filter(({ id }) => presentes?.cebras.has(id) ?? true),
        hacia,
        VE_LA_CEBRA,
        mundo.circulacion?.reloj ?? 0,
      );
      // La trompa puede ir ya por el puente y el centro todavía no.
      const porEncima =
        arriba !== undefined &&
        circulosDe(mundo.jugador, medidas.largo, medidas.ancho).some((parte) =>
          arriba.quedaArriba(parte, mundo.jugador.arriba === true),
        );
      const via = {
        ...{ carros: enLaCalle, gente, cebras, firme: manejo.firme },
        choques: porEncima ? aLasDosAlturas(arriba, choques) : choques,
        // Lo que está debajo del puente no le estorba.
        estorbos: porEncima
          ? estorbos.filter(({ centro }) => !arriba.quedaArriba(centro, true))
          : estorbos,
        arriba: mundo.jugador.arriba === true,
      };
      const movido = moverCarro(mundo.jugador, carro, orden, medidas, via);
      return arriba?.quedaArriba(movido, porEncima) ? { ...movido, arriba: true } : movido;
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
  const acompana =
    entorno.companero &&
    mundo.companero &&
    moverCompanero(
      mundo.companero,
      {
        dueno: jugador,
        // En una moto no cabe: corre al lado, como con el monopatín.
        enCarro: jugador.carro !== undefined && medidas?.clase !== 'moto',
        mira: orden.rumbo,
        segundos: PASO,
        quietos,
        estorbos: jugador.arriba ? [] : estorbos,
        ...(calles && { calle: verCalle(circulacion, mundo.parqueados, calles, jugador) }),
      },
      entorno.companero,
    );
  const enElPiso = acompana && !acompana.arriba && !acompana.subido ? [acompana] : [];
  const visita = {
    ahora: jugador,
    radio,
    vehiculo: jugador.arriba ? undefined : vehiculoDe(jugador, calles),
    rapidez: Math.hypot(jugador.x - mundo.jugador.x, jugador.z - mundo.jugador.z) / PASO,
    companero: enElPiso[0],
    segundos: PASO,
    quietos,
    hora,
    seVe,
    campanas: toquesEntre(campanas, mundo.hora, hora).map(({ campana }) => campana),
  };
  const parqueo = paso % PASOS_POR_PARQUEADO === 0 ? manejo?.parqueo : undefined;
  const parqueados = parqueo
    ? ajustarParqueados(
        parqueo,
        mundo.parqueados,
        partes.parqueados,
        jugador.carro && { ...jugador, id: jugador.carro.id },
        (carro) => {
          const mira = foco ?? jugador;
          const lejos = Math.hypot(carro.x - mira.x, carro.z - mira.z);
          if (lejos > ALCANCE) return false;
          const largo = calles?.vehiculos[carro.vehiculo]?.largo ?? 0;
          if (vista) return lejos < A_LA_ESPALDA || vista(carro, largo / 2, ALCANCE);
          return lejos < MUY_CERCA || !(calles?.tapa?.(mira, carro) ?? false);
        },
      )
    : mundo.parqueados;
  return {
    ...hoy,
    paso,
    hora,
    ...(tiempo && { tiempo }),
    jugador,
    parqueados,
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
            parte: partes.vehiculos,
            cruzan: presentes?.cebras,
          },
          PASO * PASOS_POR_CARRO,
        ),
      }),
  };
}

/** Lo que no es un muro ni un carro: animales, puestos abiertos y gente quieta alrededor del jugador. */
export function estorbosCerca(
  { jugador, animales, abiertos }: Mundo,
  { animales: suyos = SIN_ANIMALES, negocios = [], personas = [] }: Entorno,
  presentes?: Condiciones['presentes'],
): Via['estorbos'] {
  const quietos = personas.filter(
    ({ id, centro, negocio }) =>
      Math.abs(centro.x - jugador.x) < ESTORBA &&
      Math.abs(centro.z - jugador.z) < ESTORBA &&
      (presentes?.quietos.has(id) ?? true) &&
      (negocio === undefined || abiertos.includes(negocio)),
  );
  return [
    ...estorbosDeAnimales(suyos, animales),
    ...postesAbiertos(negocios, abiertos),
    ...quietos,
  ];
}

/** Lo que ocupan los carros que andan y los parqueados, alrededor del jugador. */
export function carrosCerca(mundo: Mundo, calles: Calles, metros: number): Bulto[] {
  const { circulacion, parqueados, jugador } = mundo;
  return [
    ...(circulacion ? bultosCerca(circulacion, calles, jugador, metros) : []),
    ...parqueadosCerca(parqueados, calles.vehiculos, jugador, metros),
  ];
}

/** El que maneja el jugador: lo que ocupa y para dónde va. */
export function vehiculoDe(
  { carro, arriba, x, z, rumbo }: Jugador,
  calles: Calles | undefined,
): VehiculoCerca | undefined {
  const medidas = calles?.vehiculos[carro?.vehiculo ?? ''];
  if (!carro || !medidas) return undefined;
  const { velocidad, timon } = carro;
  const { largo, ancho } = medidas;
  const curva = curvaDe(timon, largo);
  return { x, z, rumbo, largo, ancho, velocidad, curva, arriba: arriba === true };
}

/** El carro que maneja el jugador y los que ha dejado a menos de esos metros. Los de un puente no cuentan. */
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
  if (!monopatin) return orden.adelante !== 0 || orden.lado !== 0;
  return orden.adelante !== 0 || monopatin.velocidad !== 0 || girarHacia(rumbo, orden.rumbo) !== 0;
}

/** Detiene el monopatín o el carro en seco, como al salir de la página. */
export function frenar(mundo: Mundo): Mundo {
  const { jugador } = mundo;
  if (jugador.carro) {
    return { ...mundo, jugador: { ...jugador, carro: { ...jugador.carro, velocidad: 0 } } };
  }
  return jugador.monopatin
    ? { ...mundo, jugador: { ...jugador, monopatin: { ...jugador.monopatin, velocidad: 0 } } }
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
  medidas: Omit<Vehiculo, 'modelo'>,
  via: Parameters<typeof manejar>[3],
): Jugador {
  const { x, z, rumbo } = jugador;
  const { pose, ...marcha } = manejar(
    { pose: { x, z, rumbo }, velocidad, timon },
    orden,
    medidas,
    via,
    PASO,
    medidas.clase === 'moto' ? EN_MOTO : EN_CARRO,
  );
  return { ...pose, carro: { ...cual, ...marcha } };
}

function moverJugador(jugador: Jugador, orden: Orden, ...obstaculos: Obstaculos): Jugador {
  const { monopatin } = jugador;
  if (monopatin) return moverEnMonopatin(jugador, monopatin, orden, obstaculos);
  const { adelante, lado, rumbo, correr } = orden;
  // En diagonal no se va más rápido.
  const fuerza = Math.max(1, Math.hypot(adelante, lado));
  const metros = ((correr ? CORRIENDO : CAMINANDO) * PASO) / fuerza;
  const [sen, cos] = [Math.sin(rumbo), Math.cos(rumbo)];
  const dx = (adelante * sen + lado * cos) * metros;
  const dz = (lado * sen - adelante * cos) * metros;
  if (dx === 0 && dz === 0) return jugador;
  return { ...jugador, ...desplazar(jugador, dx, dz, obstaculos), rumbo: Math.atan2(dx, -dz) };
}

function moverEnMonopatin(
  jugador: Jugador,
  monopatin: MonopatinPropio,
  orden: Orden,
  obstaculos: Obstaculos,
): Jugador {
  const iba = { velocidad: monopatin.velocidad, rumbo: jugador.rumbo };
  const { velocidad, rumbo } = rodar(iba, orden, PASO);
  if (velocidad === 0) return { ...jugador, rumbo, monopatin: { ...monopatin, velocidad } };
  const metros = velocidad * PASO;
  const llega = desplazar(jugador, Math.sin(rumbo) * metros, -Math.cos(rumbo) * metros, obstaculos);
  const andado = Math.hypot(llega.x - jugador.x, llega.z - jugador.z);
  return {
    ...jugador,
    ...llega,
    rumbo,
    monopatin: { ...monopatin, velocidad: trasElGolpe(velocidad, andado, PASO) },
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
