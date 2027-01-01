// Acelerar, frenar y acercarse a un sitio sin pasarse se adaptan de Bogotown (MIT). Ver CREDITOS.md.
import { estaOcupada } from '../ciudad/cebras.ts';
import type { Cebra, Trafico } from '../ciudad/contrato.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { Calles } from './calles.ts';
import {
  type Carro,
  dondeVa,
  largoDe,
  type Pose,
  pasosEntre,
  quedaLejos,
  type Vehiculos,
} from './carro.ts';
import {
  type DeAdelante,
  elDeAdelante,
  FRENADO_SUAVE,
  HUECO,
  ubicarCuerpos,
  VISTA,
} from './cuerpos.ts';
import { buscarDesvio } from './desvio.ts';
import type { Red, Tramo } from './red.ts';
import { afuera, type Foco, haySalto, reubicar, sembrar } from './reparto.ts';
import { colorDe } from './semaforos.ts';
import {
  crucesDe,
  type EnLaCalle,
  paradaDe,
  repartirTurnos,
  soltarTurnos,
  type Turnos,
} from './turnos.ts';

type Medidas = Vehiculos[string];

/** Los carros y los turnos de los cruces. Son solo datos: se puede guardar y seguir después. */
export interface Circulacion extends Trafico {
  /** Alrededor de dónde quedaron repartidos. */
  readonly foco: Punto;
  readonly carros: readonly Carro[];
  readonly cruces: Turnos;
  /** Segundos que llevan andando: de ahí sale el color de los semáforos. */
  readonly reloj: number;
}

/** Alguien a pie, o un carro que no va en la fila. */
export interface Estorbo extends Punto {
  /** Los puntos del borde, si es un carro. */
  readonly borde?: readonly Punto[];
  /** Metros por segundo, si alguien lo maneja. Si va por una calle con prioridad, se le cede el paso. */
  readonly marcha?: number;
}

/** Lo que rodea a los carros en un paso. */
export interface Alrededor {
  readonly foco: Foco;
  /** Ante quienes se frena, como el jugador. */
  readonly estorbos?: readonly Estorbo[];
  /** Nadie se mueve, pero al que se aleja se le busca otro sitio. */
  readonly quietos?: boolean;
  /** Cuántos debe haber frente a los de `Trafico`, de 0 a 1. Si falta, todos. */
  readonly parte?: number | undefined;
  /** Las cebras por las que está cruzando gente en estos días y horas. Si falta, por todas. */
  readonly cruzan?: ReadonlySet<string> | undefined;
}

/** Todo en metros. */
/** Hasta dónde mira si va a tocar un carro con el costado, cada cuánto, y lo que deja entre los dos. */
const BARRE = 5;
const BARRIDO = 0.25;
const AL_BARRER = 0.1;
/** Hasta dónde busca gente a pie: al triple de lo que tarda en frenar. */
const VISTA_DE_ESTORBO = 24;
/** A cada lado del carro, cuánto se respeta a quien está a pie. */
const RESPETO = 0.65;
/** Lo mismo ante otro carro, y cuánto puede medir del centro a una punta. */
const RESPETO_A_UN_CARRO = 0.1;
const MEDIO_CARRO = 4;
/** Del estorbo a la trompa. */
const FRENTE_AL_ESTORBO = 1.4;
/** Del estorbo a la trompa, lo más cerca que llega aunque no alcance a frenar. */
const PEGADO = 0.45;
/** Segundos de ventaja que se le guardan al de adelante. */
const REACCION = 0.45;
/** Metros por segundo al doblar una esquina recta, sin afán y con afán. */
const AL_DOBLAR = 3.5;
const DOBLANDO_DE_AFAN = 5;
/** Metros por segundo. Por debajo está quieto, y hasta el otro apenas arranca. */
const DETENIDO = 0.1;
const ARRANCANDO = 1;
/** Metros. Quien se pasó por menos sigue parado ante la cebra. */
const EN_LA_RAYA = 0.3;
/** Coseno del giro que ya pide frenar. */
const CURVA_SUAVE = 0.9;

/** A qué velocidad acercarse a un sitio que está a esos metros para llegar a él a `final`. */
const aproximacion = (metros: number, final = 0) =>
  metros <= 0.045
    ? final
    : Math.max(final, Math.min(Math.sqrt(final ** 2 + 2 * FRENADO_SUAVE * metros), metros * 1.74));

/**
 * A qué velocidad seguir a otro que va a `suya`, con esos metros libres. Se fía de que no frena en seco:
 * si guardara campo para parar del todo, las filas quedarían ralas y por cada esquina pasarían pocos.
 */
function alSeguir(metros: number, marcha: number, suya: number): number {
  const libres = Math.max(0, metros);
  const holgura = libres - marcha * REACCION;
  const sinAfan = holgura > 0 ? Math.sqrt(suya ** 2 + 2 * FRENADO_SUAVE * holgura) : suya * 0.85;
  return Math.min(sinAfan, suya * Math.min(1, libres) + aproximacion(libres));
}

/** Reparte los carros por las calles cercanas, ya en camino. */
export function crearCirculacion(
  calles: Calles,
  { densidad, semilla }: Trafico,
  foco: Punto,
  parte?: number,
): Circulacion {
  const carros = sembrar(calles, semilla, densidad, foco, [], [], parte);
  return { semilla, densidad, foco: { x: foco.x, z: foco.z }, carros, cruces: {}, reloj: 0 };
}

/**
 * Un paso de `dt` segundos. Los carros siempre andan cerca del foco: ver `reubicar`. En cada cruce
 * pasan a la vez los que no se estorban, y solo entra quien cabe al otro lado. Si no cabe y lleva rato
 * esperando, coge por otra calle: así no se trancan.
 */
export function avanzarTrafico(
  antes: Circulacion,
  calles: Calles,
  { foco, estorbos = [], quietos = false, parte, cruzan }: Alrededor,
  dt: number,
): Circulacion {
  const { semilla, densidad } = antes;
  const { red, vehiculos, semaforos = [], cebras = [] } = calles;
  const usada = (id: string) => cruzan?.has(id) ?? true;
  const reloj = quietos ? antes.reloj : antes.reloj + dt;
  const nuevo = { semilla, densidad, foco: { x: foco.x, z: foco.z }, reloj };
  if (haySalto(antes.foco, foco)) {
    const carros = sembrar(calles, semilla, densidad, foco, antes.carros, estorbos, parte);
    return { ...nuevo, carros, cruces: {} };
  }
  const carros = reubicar(antes.carros, calles, semilla, densidad, foco, dt, estorbos, parte);
  if (quietos) return { ...nuevo, carros, cruces: soltarTurnos(antes.cruces, carros) };

  const cuerpos = ubicarCuerpos(red, vehiculos, carros);
  const enLaCalle = carros.flatMap((carro): EnLaCalle[] => {
    const vehiculo = vehiculos[carro.vehiculo];
    if (!vehiculo || carro.espera > 0) return [];
    const { largo, adelanta = false } = vehiculo;
    return [{ carro, largo, adelanta, cruces: crucesDe(red, carro, largo, adelanta) }];
  });
  const cerrado = (tramo: number) => {
    const semaforo = semaforos[red.tramos[tramo]?.semaforo ?? -1];
    return semaforo !== undefined && colorDe(semaforo, reloj) !== 'verde';
  };
  const vigentes = soltarTurnos(antes.cruces, carros);
  const turnos = repartirTurnos(
    red,
    enLaCalle,
    cuerpos,
    vigentes,
    cerrado,
    estorbos.filter(({ marcha = 0 }) => marcha > ARRANCANDO),
  );
  const desvios = new Map(
    enLaCalle.flatMap((uno) => {
      const ruta = buscarDesvio(red, semilla, uno, cuerpos, turnos);
      return ruta ? [[uno.carro.id, { ...uno.carro, ruta }] as const] : [];
    }),
  );
  const paradas = new Map(enLaCalle.map((uno) => [uno.carro.id, paradaDe(uno, turnos)]));
  const siguientes = carros.map((viejo): Carro => {
    const carro = desvios.get(viejo.id) ?? viejo;
    const { id, ruta, avance, marcha, quieto, espera } = carro;
    const vehiculo = vehiculos[carro.vehiculo];
    if (!vehiculo || espera > 0) return carro;
    const libre = alEstorbo(red, carro, vehiculo, estorbos);
    const adelante = elDeAdelante(red, carro, vehiculo.adelanta ?? false, cuerpos);
    const hastaEl = (adelante?.trasera ?? Number.POSITIVE_INFINITY) - avance - vehiculo.largo / 2;
    const tope = Math.min(
      topeDe(red, carro, vehiculo, adelante, paradas.get(id)),
      aproximacion(libre - FRENTE_AL_ESTORBO),
      aproximacion(hastaLaCebra(red, carro, vehiculo.largo, cebras, reloj, adelante, usada)),
    );
    const nueva = Math.min(
      marcha + vehiculo.aceleracion * dt,
      Math.max(tope, marcha - vehiculo.frenado * dt),
      // Si alguien se le atraviesa de golpe, se clava: es peor verlo pasar por encima.
      libre >= 0 ? Math.max(0, libre - PEGADO) / dt : Number.POSITIVE_INFINITY,
      Math.max(0, hastaEl - PEGADO) / dt,
    );
    const llega = avance + nueva * dt;
    if (llega >= largoDe(red, ruta)) return afuera(carro);
    return { ...carro, avance: llega, marcha: nueva, quieto: esperaDe(quieto, nueva, dt) };
  });
  return { ...nuevo, carros: siguientes, cruces: soltarTurnos(turnos, siguientes) };
}

/**
 * Un empujón de centímetros no borra la espera. Si la borrara, quien recibe el turno y lo devuelve porque
 * se llenó la salida quedaría de último una y otra vez, y con él toda su fila.
 */
function esperaDe(quieto: number, marcha: number, dt: number): number {
  if (marcha < DETENIDO) return quieto + dt;
  return marcha < ARRANCANDO ? quieto : 0;
}

/** Lo más rápido que puede ir el carro con lo que tiene adelante. */
function topeDe(
  red: Red,
  carro: Carro,
  { largo, velocidad, adelanta = false }: Medidas,
  adelante: DeAdelante | undefined,
  parada: number | undefined,
): number {
  const { ruta, avance, marcha } = carro;
  const trompa = avance + largo / 2;
  const pasos = pasosEntre(red, ruta, avance, avance + VISTA);
  const alDoblar = adelanta ? DOBLANDO_DE_AFAN : AL_DOBLAR;
  const permitida = (tramo: Tramo | undefined) =>
    adelanta ? velocidad : (tramo?.velocidad ?? velocidad);
  const enLasEsquinas = pasos.map(({ tramo, fin }, i) => {
    const [a, b] = [red.tramos[tramo], red.tramos[pasos[i + 1]?.tramo ?? -1]];
    if (!a || !b) return Number.POSITIVE_INFINITY;
    const recto = a.rumbo.x * b.rumbo.x + a.rumbo.z * b.rumbo.z;
    const alLlegar = recto < CURVA_SUAVE ? Math.min(alDoblar, permitida(b)) : permitida(b);
    return aproximacion(fin - avance, alLlegar);
  });
  return Math.min(
    velocidad,
    permitida(red.tramos[pasos[0]?.tramo ?? -1]),
    ...enLasEsquinas,
    adelante ? alSeguir(adelante.trasera - HUECO - trompa, marcha, adelante.marcha) : velocidad,
    parada === undefined ? Number.POSITIVE_INFINITY : aproximacion(parada - avance),
  );
}

/** Metros por segundo al cuadrado: quien tendría que frenar más duro sigue de largo. */
const FRENADO_EN_LA_CEBRA = 5;

/**
 * Dónde queda la cola del de adelante, en metros de la ruta. Si todavía no deja la cebra, se cuenta lo que andaría
 * frenando sin afán: quien viene pegado a él, si espera a verlo del otro lado, ya no alcanza a parar.
 */
const dondeQueda = ({ trasera, marcha }: DeAdelante, cebra: number) =>
  trasera > cebra ? trasera : trasera + marcha ** 2 / (2 * FRENADO_SUAVE);

/** Metros hasta la cebra ante la que debe parar: alguien cruza, o quedaría encima porque adelante no hay campo. */
function hastaLaCebra(
  red: Red,
  { ruta, avance, marcha }: Carro,
  largo: number,
  cebras: readonly Cebra[],
  reloj: number,
  adelante: DeAdelante | undefined,
  usada: (id: string) => boolean,
): number {
  if (cebras.length === 0) return Number.POSITIVE_INFINITY;
  const trompa = avance + largo / 2;
  for (const { tramo, inicio } of pasosEntre(red, ruta, avance, avance + VISTA)) {
    for (const pedazo of red.tramos[tramo]?.cebras ?? []) {
      const falta = inicio + pedazo.empieza - trompa;
      if (falta < -EN_LA_RAYA || falta < marcha ** 2 / (2 * FRENADO_EN_LA_CEBRA) - EN_LA_RAYA) {
        continue;
      }
      const cebra = cebras[pedazo.cual];
      const sinCampo =
        adelante !== undefined &&
        dondeQueda(adelante, inicio + pedazo.empieza) - HUECO - largo < inicio + pedazo.termina;
      if (sinCampo || (cebra && usada(cebra.id) && estaOcupada(cebra, pedazo, reloj)))
        return Math.max(0, falta);
    }
  }
  return Number.POSITIVE_INFINITY;
}

/**
 * Metros de la trompa a quien esté en su camino. Es negativo si es alguien a pie que ya tiene al lado: ahí
 * sigue. Ante un carro nunca lo es, porque de la trompa hacia atrás no hay por dónde seguir.
 */
function alEstorbo(
  red: Red,
  { ruta, avance }: Carro,
  medidas: Medidas,
  estorbos: readonly Estorbo[],
): number {
  const alcance = VISTA_DE_ESTORBO + MEDIO_CARRO;
  if (estorbos.every((punto) => quedaLejos(red, ruta, avance, punto, alcance))) {
    return Number.POSITIVE_INFINITY;
  }
  const { largo, ancho, adelanta } = medidas;
  const aqui = dondeVa(red, ruta, avance, adelanta);
  const cerca = estorbos
    .flatMap(({ borde, ...centro }) =>
      borde
        ? borde.map((punto) => ({ ...punto, respeto: RESPETO_A_UN_CARRO, desde: 0 }))
        : [{ ...centro, respeto: RESPETO, desde: -largo / 2 }],
    )
    .filter(({ x, z }) => Math.hypot(x - aqui.x, z - aqui.z) < VISTA_DE_ESTORBO);
  if (cerca.length === 0) return Number.POSITIVE_INFINITY;
  const PASO = 0.5;
  const alDoblar = alBarrer(red, { ruta, avance }, medidas, estorbos);
  for (let metros = -largo / 2; metros < VISTA_DE_ESTORBO; metros += PASO) {
    const { x, z, rumbo } = dondeVa(red, ruta, avance + metros, adelanta);
    const [sen, cos] = [Math.sin(rumbo), Math.cos(rumbo)];
    const enElCamino = cerca.find((estorbo) => {
      if (metros < estorbo.desde) return false;
      const [dx, dz] = [estorbo.x - x, estorbo.z - z];
      const lado = Math.abs(dx * cos + dz * sen);
      return Math.abs(dx * sen - dz * cos) <= PASO && lado < ancho / 2 + estorbo.respeto;
    });
    if (enElCamino)
      return Math.min(Math.max(metros - PASO - largo / 2, enElCamino.desde), alDoblar);
  }
  return alDoblar;
}

/**
 * Metros que puede andar antes de que su costado toque un carro. Al doblar, uno largo corta la esquina por dentro: la
 * trompa pasa y el medio no. A lo que ya tenga encima no lo cuenta, para no quedarse ahí.
 */
function alBarrer(
  red: Red,
  { ruta, avance }: Pick<Carro, 'ruta' | 'avance'>,
  { largo, ancho, adelanta }: Medidas,
  estorbos: readonly Estorbo[],
): number {
  const toca = ({ x, z, rumbo }: Pose, punto: Punto) => {
    const [dx, dz] = [punto.x - x, punto.z - z];
    const [sen, cos] = [Math.sin(rumbo), Math.cos(rumbo)];
    return (
      Math.abs(dx * sen - dz * cos) < largo / 2 + AL_BARRER &&
      Math.abs(dx * cos + dz * sen) < ancho / 2 + AL_BARRER
    );
  };
  const aqui = dondeVa(red, ruta, avance, adelanta);
  const puntos = estorbos
    .flatMap(({ borde = [] }) => borde)
    .filter((punto) => Math.hypot(punto.x - aqui.x, punto.z - aqui.z) < largo + BARRE)
    .filter((punto) => !toca(aqui, punto));
  if (puntos.length === 0) return Number.POSITIVE_INFINITY;
  for (let metros = BARRIDO; metros <= BARRE; metros += BARRIDO) {
    const pose = dondeVa(red, ruta, avance + metros, adelanta);
    if (puntos.some((punto) => toca(pose, punto))) return metros - BARRIDO;
  }
  return Number.POSITIVE_INFINITY;
}
