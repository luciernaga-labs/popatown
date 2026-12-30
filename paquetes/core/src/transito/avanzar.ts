// Acelerar, frenar y acercarse a un sitio sin pasarse se adaptan de Bogotown (MIT). Ver CREDITOS.md.
import { crearAzar } from '../azar/azar.ts';
import type { Trafico } from '../ciudad/contrato.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import {
  type Carro,
  dondeVa,
  largoDe,
  pasosEntre,
  quedaLejos,
  trazarViaje,
  type Vehiculos,
} from './carro.ts';
import type { Red } from './red.ts';

type Medidas = Vehiculos[string];

/** El turno de un carro en un cruce. */
export interface Reserva {
  readonly carro: number;
  readonly viaje: number;
  /** Metros de su ruta en que lo suelta. */
  readonly hasta: number;
}

/** Los carros y los turnos de los cruces. Son solo datos: se puede guardar y seguir después. */
export interface Circulacion {
  readonly semilla: number;
  readonly carros: readonly Carro[];
  /** Por índice en `Red.nodos`. */
  readonly cruces: Readonly<Record<number, Reserva>>;
}

/** Un carro sobre un tramo, en metros desde el inicio del tramo. */
interface Cuerpo {
  readonly id: number;
  readonly centro: number;
  readonly trasera: number;
}

/** Un cruce en el camino de un carro. */
interface CruceCercano {
  readonly nodo: number;
  /** Metros de la ruta en que el centro del carro debe parar, y en que ya lo dejó libre. */
  readonly parada: number;
  readonly salida: number;
}

/** Un carro que ya entró al mapa y los cruces que tiene cerca: se buscan una sola vez por paso. */
interface EnLaCalle {
  readonly carro: Carro;
  readonly largo: number;
  readonly cruces: readonly CruceCercano[];
}

/** Todo en metros. */
const VISTA = 40;
/** Del centro de un cruce a la trompa de quien espera, y a la cola de quien ya pasó. */
const ANTES_DEL_CRUCE = 6;
const TRAS_EL_CRUCE = 4;
/** Entre dos carros detenidos. La curva de una esquina acorta el camino: con 1,5 se alcanzaban a tocar. */
const HUECO = 2.5;
/** Antes de la parada, para pedir el turno sin tener que frenar. */
const PEDIR_TURNO = 14;
/** Hasta dónde busca gente a pie: al triple de lo que tarda en frenar. */
const VISTA_DE_ESTORBO = 24;
/** A cada lado del carro, cuánto se respeta a quien está a pie. */
const RESPETO = 0.65;
/** Del estorbo a la trompa. */
const FRENTE_AL_ESTORBO = 1.4;
/** Del estorbo a la trompa, lo más cerca que llega aunque no alcance a frenar. */
const PEGADO = 0.45;
/** Metros por segundo al doblar una esquina recta. */
const AL_DOBLAR = 3.5;
/** Coseno del giro que ya pide frenar. */
const CURVA_SUAVE = 0.9;
/** Metros por segundo al cuadrado: con esto se frena sin afán. */
const FRENADO_SUAVE = 3.25;
/** Segundos fuera del mapa entre dos viajes. */
const DESCANSO = 12;
/** Segundos para volver a mirar si hay por dónde entrar. */
const REINTENTO = 0.5;

/** A qué velocidad acercarse a un sitio que está a esos metros para llegar a él a `final`. */
const aproximacion = (metros: number, final = 0) =>
  metros <= 0.045
    ? final
    : Math.max(final, Math.min(Math.sqrt(final ** 2 + 2 * FRENADO_SUAVE * metros), metros * 1.74));

/** Reparte los carros por las calles, ya en camino. */
export function crearCirculacion(
  red: Red,
  vehiculos: Vehiculos,
  { densidad, semilla }: Trafico,
): Circulacion {
  const kilometros = red.tramos.reduce((suma, { largo }) => suma + largo, 0) / 1000;
  const cantidad = red.entradas.length > 0 ? Math.round(densidad * kilometros) : 0;
  const carros: Carro[] = [];
  for (let id = 0; id < cantidad; id++) {
    const azar = crearAzar(semilla, 'salida', String(id));
    const vehiculo = escogerVehiculo(vehiculos, azar());
    const ruta = trazarViaje(red, semilla, id, 0);
    const carro = { id, vehiculo, viaje: 0, ruta, avance: 0, marcha: 0, quieto: 0, espera: 0 };
    const total = largoDe(red, ruta);
    const cuerpos = ubicarCuerpos(red, vehiculos, carros);
    const libre = Array.from({ length: 12 }, () => azar() * total).find((avance) =>
      cabe(red, vehiculos, cuerpos, { ...carro, avance }),
    );
    carros.push(
      libre === undefined
        ? { ...carro, espera: azar() * DESCANSO + REINTENTO }
        : { ...carro, avance: libre },
    );
  }
  return { semilla, carros, cruces: {} };
}

/**
 * Un paso de `dt` segundos. `estorbos` son los puntos ante los que se frena, como el jugador. Cada
 * cruce es de un solo carro a la vez, y solo entra quien cabe al otro lado: así no se trancan.
 */
export function avanzarTrafico(
  { semilla, carros, cruces }: Circulacion,
  red: Red,
  vehiculos: Vehiculos,
  estorbos: readonly Punto[],
  dt: number,
): Circulacion {
  const cuerpos = ubicarCuerpos(red, vehiculos, carros);
  const enLaCalle = carros
    .filter(({ espera }) => espera <= 0)
    .map((carro): EnLaCalle => {
      const largo = vehiculos[carro.vehiculo]?.largo ?? 0;
      return { carro, largo, cruces: crucesDe(red, carro, largo) };
    });
  const turnos = repartirTurnos(red, enLaCalle, cuerpos, cruces);
  const paradas = new Map(
    enLaCalle.map(({ carro, cruces }) => [carro.id, paradaDe(carro, cruces, turnos)]),
  );
  // Quien entra al mapa ocupa su sitio enseguida: si no, dos entrarían encima.
  const siguientes = carros.map((carro): Carro => {
    const { id, viaje, ruta, avance, marcha, quieto, espera } = carro;
    if (espera > 0) {
      if (espera > dt) return { ...carro, espera: espera - dt };
      const adentro = { ...carro, espera: 0 };
      if (!cabe(red, vehiculos, cuerpos, adentro)) return { ...carro, espera: REINTENTO };
      anotar(red, vehiculos, cuerpos, adentro);
      return adentro;
    }
    const vehiculo = vehiculos[carro.vehiculo];
    if (!vehiculo) return carro;
    const libre = alEstorbo(red, carro, vehiculo, estorbos);
    const tope = Math.min(
      topeDe(red, carro, vehiculo, cuerpos, paradas.get(id)),
      aproximacion(libre - FRENTE_AL_ESTORBO),
    );
    const nueva = Math.min(
      marcha + vehiculo.aceleracion * dt,
      Math.max(tope, marcha - vehiculo.frenado * dt),
      // Si alguien se le atraviesa de golpe, se clava: es peor verlo pasar por encima.
      libre >= 0 ? Math.max(0, libre - PEGADO) / dt : Number.POSITIVE_INFINITY,
    );
    const llega = avance + nueva * dt;
    if (llega >= largoDe(red, ruta)) {
      const azar = crearAzar(semilla, 'descanso', `${id}-${viaje}`);
      return {
        ...carro,
        viaje: viaje + 1,
        ruta: trazarViaje(red, semilla, id, viaje + 1),
        avance: 0,
        marcha: vehiculo.velocidad / 2,
        quieto: 0,
        espera: azar() * DESCANSO + REINTENTO,
      };
    }
    return { ...carro, avance: llega, marcha: nueva, quieto: nueva < 0.1 ? quieto + dt : 0 };
  });
  return { semilla, carros: siguientes, cruces: soltarTurnos(turnos, siguientes) };
}

function escogerVehiculo(vehiculos: Vehiculos, suerte: number): string {
  const todos = Object.entries(vehiculos);
  let queda = suerte * todos.reduce((suma, [, { peso }]) => suma + peso, 0);
  const cual = todos.find(([, { peso }]) => {
    queda -= peso;
    return queda < 0;
  });
  return cual?.[0] ?? todos.at(-1)?.[0] ?? '';
}

type Cuerpos = Map<number, Cuerpo[]>;

/** Qué carros pisan cada tramo. Uno que dobla pisa dos: su cola todavía estorba en el primero. */
function ubicarCuerpos(red: Red, vehiculos: Vehiculos, carros: readonly Carro[]): Cuerpos {
  const cuerpos: Cuerpos = new Map();
  for (const carro of carros) if (carro.espera <= 0) anotar(red, vehiculos, cuerpos, carro);
  return cuerpos;
}

function anotar(red: Red, vehiculos: Vehiculos, cuerpos: Cuerpos, carro: Carro): void {
  const medio = (vehiculos[carro.vehiculo]?.largo ?? 0) / 2;
  for (const { tramo, inicio } of pasosEntre(
    red,
    carro.ruta,
    carro.avance - medio,
    carro.avance + medio,
  )) {
    const centro = carro.avance - inicio;
    const cuerpo = { id: carro.id, centro, trasera: centro - medio };
    const lista = cuerpos.get(tramo);
    if (lista) lista.push(cuerpo);
    else cuerpos.set(tramo, [cuerpo]);
  }
}

/** Dónde empieza el carro más cercano que va adelante, en metros de la ruta. */
function traseraDeAdelante(red: Red, { id, ruta, avance }: Carro, cuerpos: Cuerpos): number {
  for (const { tramo, inicio } of pasosEntre(red, ruta, avance, avance + VISTA)) {
    const traseras = (cuerpos.get(tramo) ?? [])
      .filter((otro) => otro.id !== id && inicio + otro.centro > avance)
      .map(({ trasera }) => inicio + trasera);
    if (traseras.length > 0) return Math.min(...traseras);
  }
  return Number.POSITIVE_INFINITY;
}

/** Los cruces que el carro tiene cerca y no ha terminado de pasar, en orden. */
function crucesDe(red: Red, { ruta, avance }: Carro, largo: number): CruceCercano[] {
  const despues = TRAS_EL_CRUCE + largo / 2;
  return pasosEntre(red, ruta, avance - despues, avance + VISTA).flatMap(({ tramo, fin }) => {
    const nodo = red.tramos[tramo]?.hasta ?? -1;
    if (!red.nodos[nodo]?.cruce || fin + despues <= avance) return [];
    return [{ nodo, parada: fin - ANTES_DEL_CRUCE - largo / 2, salida: fin + despues }];
  });
}

type Turnos = Readonly<Record<number, Reserva>>;

const esSuyo = (turno: Reserva | undefined, { id, viaje }: Carro, { salida }: CruceCercano) =>
  turno?.carro === id && turno.viaje === viaje && Math.abs(turno.hasta - salida) < 0.01;

/** Da los cruces libres. Pasa primero quien lleva más tiempo esperando. */
function repartirTurnos(
  red: Red,
  enLaCalle: readonly EnLaCalle[],
  cuerpos: Cuerpos,
  antes: Turnos,
): Turnos {
  const turnos: Record<number, Reserva> = { ...antes };
  const enOrden = enLaCalle.toSorted(
    ({ carro: a }, { carro: b }) => b.quieto - a.quieto || a.id - b.id,
  );
  for (const { carro, largo, cruces } of enOrden) {
    const primero = cruces.findIndex((cruce) => !esSuyo(turnos[cruce.nodo], carro, cruce));
    const pedido = cruces[primero];
    if (!pedido || pedido.parada - carro.avance > PEDIR_TURNO) continue;
    // Si entre dos cruces no cabe el carro, los pide juntos.
    const juntos = [pedido];
    for (const otro of cruces.slice(primero + 1)) {
      if (otro.parada >= (juntos.at(-1)?.salida ?? 0)) break;
      juntos.push(otro);
    }
    if (juntos.some(({ nodo }) => turnos[nodo])) continue;
    // Así nadie pide el cruce antes que el de adelante, ni se queda parado en la mitad.
    const alOtroLado = (juntos.at(-1)?.salida ?? 0) + largo / 2 + HUECO;
    if (traseraDeAdelante(red, carro, cuerpos) < alOtroLado) continue;
    for (const { nodo, salida } of juntos) {
      turnos[nodo] = { carro: carro.id, viaje: carro.viaje, hasta: salida };
    }
  }
  return turnos;
}

/**
 * Suelta los cruces que ya quedaron atrás. Mira cuánto recorrió el carro y no dónde está: una ruta
 * puede pasar dos veces por la misma esquina.
 */
function soltarTurnos(turnos: Turnos, carros: readonly Carro[]): Turnos {
  const porId = new Map(carros.map((carro) => [carro.id, carro]));
  return Object.fromEntries(
    Object.entries(turnos).filter(([, { carro, viaje, hasta }]) => {
      const quien = porId.get(carro);
      return quien?.viaje === viaje && quien.avance < hasta;
    }),
  );
}

/** Dónde debe parar el carro: en su primer cruce sin turno. */
const paradaDe = (carro: Carro, cruces: readonly CruceCercano[], turnos: Turnos) =>
  cruces.find((cruce) => !esSuyo(turnos[cruce.nodo], carro, cruce))?.parada;

/** Lo más rápido que puede ir el carro con lo que tiene adelante. */
function topeDe(
  red: Red,
  carro: Carro,
  { largo, velocidad }: Medidas,
  cuerpos: Cuerpos,
  parada: number | undefined,
): number {
  const { ruta, avance } = carro;
  const trompa = avance + largo / 2;
  const pasos = pasosEntre(red, ruta, avance, avance + VISTA);
  const enLaCalle = red.tramos[pasos[0]?.tramo ?? -1]?.velocidad ?? velocidad;
  const enLasEsquinas = pasos.map(({ tramo, fin }, i) => {
    const [a, b] = [red.tramos[tramo], red.tramos[pasos[i + 1]?.tramo ?? -1]];
    if (!a || !b) return Number.POSITIVE_INFINITY;
    const recto = a.rumbo.x * b.rumbo.x + a.rumbo.z * b.rumbo.z;
    const alLlegar = recto < CURVA_SUAVE ? Math.min(AL_DOBLAR, b.velocidad) : b.velocidad;
    return aproximacion(fin - avance, alLlegar);
  });
  return Math.min(
    velocidad,
    enLaCalle,
    ...enLasEsquinas,
    aproximacion(traseraDeAdelante(red, carro, cuerpos) - HUECO - trompa),
    parada === undefined ? Number.POSITIVE_INFINITY : aproximacion(parada - avance),
  );
}

/** Metros de la trompa a quien esté a pie en su camino. Es negativo si ya lo tiene al lado. */
function alEstorbo(
  red: Red,
  { ruta, avance }: Carro,
  { largo, ancho }: Medidas,
  estorbos: readonly Punto[],
): number {
  if (estorbos.every((punto) => quedaLejos(red, ruta, avance, punto, VISTA_DE_ESTORBO))) {
    return Number.POSITIVE_INFINITY;
  }
  const aqui = dondeVa(red, ruta, avance);
  const cerca = estorbos.filter(
    ({ x, z }) => Math.hypot(x - aqui.x, z - aqui.z) < VISTA_DE_ESTORBO,
  );
  if (cerca.length === 0) return Number.POSITIVE_INFINITY;
  const PASO = 0.5;
  for (let metros = -largo / 2; metros < VISTA_DE_ESTORBO; metros += PASO) {
    const { x, z, rumbo } = dondeVa(red, ruta, avance + metros);
    const [sen, cos] = [Math.sin(rumbo), Math.cos(rumbo)];
    const enElCamino = cerca.some((estorbo) => {
      const [dx, dz] = [estorbo.x - x, estorbo.z - z];
      const lado = Math.abs(dx * cos + dz * sen);
      return Math.abs(dx * sen - dz * cos) <= PASO && lado < ancho / 2 + RESPETO;
    });
    if (enElCamino) return metros - PASO - largo / 2;
  }
  return Number.POSITIVE_INFINITY;
}

/** Si ahí no se monta sobre otro carro ni queda dentro de un cruce. */
function cabe(red: Red, vehiculos: Vehiculos, cuerpos: Cuerpos, carro: Carro): boolean {
  const largo = vehiculos[carro.vehiculo]?.largo ?? 0;
  if (crucesDe(red, carro, largo).some(({ parada }) => parada <= carro.avance)) return false;
  const margen = largo + HUECO * 2;
  return pasosEntre(red, carro.ruta, carro.avance - margen, carro.avance + margen).every(
    ({ tramo, inicio }) =>
      (cuerpos.get(tramo) ?? []).every(({ centro, trasera }) => {
        const lejos = centro - trasera + largo / 2 + HUECO * 2;
        return Math.abs(inicio + centro - carro.avance) > lejos;
      }),
  );
}
