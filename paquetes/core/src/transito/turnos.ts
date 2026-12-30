import { type Carro, pasosEntre } from './carro.ts';
import { type Cuerpos, enSuCarril, FRENADO_SUAVE, HUECO, VISTA } from './cuerpos.ts';
import type { Red } from './red.ts';

/** Por dónde pasa un carro en un cruce: de qué tramo a cuál. */
interface Paso {
  readonly de: number;
  readonly a: number;
  readonly adelanta: boolean;
}

/** El turno de un carro en un cruce. */
export interface Reserva extends Paso {
  readonly carro: number;
  readonly viaje: number;
  /** Metros de su ruta en que lo suelta. */
  readonly hasta: number;
}

/** Por índice en `Red.nodos`. Varios lo comparten si sus caminos no se cruzan. */
export type Turnos = Readonly<Record<number, readonly Reserva[]>>;

/** Un cruce en el camino de un carro. */
interface CruceCercano extends Paso {
  readonly nodo: number;
  /** Metros de la ruta en que el centro del carro debe parar, y en que ya lo dejó libre. */
  readonly parada: number;
  readonly salida: number;
}

/** Un carro que ya está en la calle y los cruces que tiene cerca: se buscan una sola vez por paso. */
export interface EnLaCalle {
  readonly carro: Carro;
  readonly largo: number;
  readonly cruces: readonly CruceCercano[];
}

/** Del centro de un cruce a la trompa de quien espera, y a la cola de quien ya pasó. Metros. */
const ANTES_DEL_CRUCE = 6;
const TRAS_EL_CRUCE = 4;
/** Metros de sobra entre dos cruces para esperar ahí: si cabe justo, el de atrás queda atravesado. */
const HOLGURA = 4;
/** Metros antes de la parada, para pedir el turno sin tener que frenar. Quien va rápido, desde antes. */
const PEDIR_TURNO = 14;
const pedirDesde = (marcha: number) => Math.max(PEDIR_TURNO, marcha ** 2 / (2 * FRENADO_SUAVE) + 2);
/** Radianes. Si quien va en la fila gira más, nadie pasa a su lado. */
const GIRO_A_LA_PAR = 0.3;
/** Segundos. Quien lleva más en un cruce corta la fila de la otra calle. */
const PACIENCIA = 4;
/** Segundos. Una fila normal avanza antes: quien lleva más está en una espera cruzada. */
const SIN_SALIDA = 40;
/** Metros que le faltan hasta la parada a quien ya es el primero de su fila. */
const EN_LA_RAYA = 0.5;
/** Metros por segundo. */
const ANDANDO = 1.5;
/** Segundos que se cuenta con que siga quien ya pasó. Si para, quien venía devuelve su turno. */
const SIGUE_ANDANDO = 1;
/** Metros por segundo al cuadrado: con esto se calcula lo mínimo que avanza quien va andando. */
const FRENADA = 7.8;

/** Metros que alcanza a andar, como mínimo, quien va a esa velocidad. */
const frenaEn = (marcha: number) => marcha ** 2 / (2 * FRENADA);

/** Si entre un cruce y la parada del siguiente no hay dónde esperar. */
const vanJuntos = (antes: CruceCercano | undefined, parada: number) =>
  antes !== undefined && parada < antes.salida + HOLGURA;

/** Los cruces que el carro tiene cerca y no ha terminado de pasar, en orden. */
export function crucesDe(
  red: Red,
  { ruta, avance }: Pick<Carro, 'ruta' | 'avance'>,
  largo: number,
  adelanta: boolean,
): CruceCercano[] {
  const despues = TRAS_EL_CRUCE + largo / 2;
  const pasos = pasosEntre(red, ruta, avance - despues, avance + VISTA * 2);
  const cerca: CruceCercano[] = [];
  for (const [i, { tramo, fin }] of pasos.entries()) {
    const nodo = red.tramos[tramo]?.hasta ?? -1;
    if (!red.nodos[nodo]?.cruce || fin + despues <= avance) continue;
    const parada = fin - ANTES_DEL_CRUCE - largo / 2;
    // Los pegados se piden juntos: si la vista cortara el grupo, el carro quedaría encerrado en la mitad.
    if (fin > avance + VISTA && !vanJuntos(cerca.at(-1), parada)) break;
    const a = pasos[i + 1]?.tramo ?? -1;
    cerca.push({ nodo, de: tramo, a, adelanta, parada, salida: fin + despues });
  }
  return cerca;
}

const esSuyo = (
  turnos: readonly Reserva[] | undefined,
  { id, viaje }: Carro,
  { salida }: CruceCercano,
) =>
  turnos?.some(
    (turno) => turno.carro === id && turno.viaje === viaje && Math.abs(turno.hasta - salida) < 0.01,
  ) ?? false;

/** Si ya pasó la parada de un cruce que es suyo: está en la mitad y le estorba a los demás. */
const estaAdentro = ({ carro, cruces }: EnLaCalle, turnos: Turnos) =>
  cruces.some(
    (cruce) => carro.avance > cruce.parada + 0.5 && esSuyo(turnos[cruce.nodo], carro, cruce),
  );

/** Los próximos cruces sin turno. Si entre dos no cabe con holgura, los pide juntos. */
export function enUnaSolaPasada({ carro, cruces }: EnLaCalle, turnos: Turnos): CruceCercano[] {
  const primero = cruces.findIndex((cruce) => !esSuyo(turnos[cruce.nodo], carro, cruce));
  const juntos: CruceCercano[] = [];
  for (const otro of primero === -1 ? [] : cruces.slice(primero)) {
    if (juntos.length > 0 && !vanJuntos(juntos.at(-1), otro.parada)) break;
    juntos.push(otro);
  }
  return juntos;
}

/** Da los cruces libres. Pasa primero quien lleva más tiempo esperando, y detrás de él su fila. */
export function repartirTurnos(
  red: Red,
  enLaCalle: readonly EnLaCalle[],
  cuerpos: Cuerpos,
  antes: Turnos,
  /** Si el semáforo del final de un tramo no está en verde. */
  cerrado: (tramo: number) => boolean = () => false,
): Turnos {
  const turnos: Record<number, readonly Reserva[]> = { ...antes };
  for (const uno of enLaCalle) devolverTurnos(red, uno, cuerpos, turnos, cerrado);
  /** Los cruces en que alguien ya esperó mucho: nadie más entra hasta que pase. */
  const apartados = new Set<number>();
  /** Los carriles en que alguien espera hace rato a que le quepa el carro: nadie más se le mete. */
  const salidasApartadas = new Set<string>();
  /** Los tramos en que hay carros que le estorban a quien apartó: los de ahí salen primero. */
  const enSuCamino = new Set<number>();
  // Quien ya está adentro de un cruce va primero y no respeta lo apartado: si no sale, tampoco entra quien espera.
  const adentro = new Set(enLaCalle.filter((uno) => estaAdentro(uno, turnos)));
  const enOrden = enLaCalle.toSorted(
    (a, b) =>
      Number(adentro.has(b)) - Number(adentro.has(a)) ||
      b.carro.quieto - a.carro.quieto ||
      a.carro.id - b.carro.id,
  );
  for (const uno of enOrden) {
    const { carro } = uno;
    const juntos = enUnaSolaPasada(uno, turnos);
    const pedido = juntos[0];
    if (!pedido || pedido.parada - carro.avance > pedirDesde(carro.marcha)) continue;
    const sale = adentro.has(uno) || enSuCamino.has(pedido.de);
    if (juntos.some(({ nodo, de }) => (!sale && apartados.has(nodo)) || cerrado(de))) continue;
    const salida = carrilDeSalida(red, juntos);
    if (!sale && salidasApartadas.has(salida)) continue;
    const campo = hayCampo(red, uno, juntos, cuerpos, turnos);
    if (campo === 'lleno' && carro.quieto > PACIENCIA) salidasApartadas.add(salida);
    const apartar = () => {
      for (const { nodo } of juntos) apartados.add(nodo);
      for (const { de } of juntos.slice(1)) enSuCamino.add(de);
    };
    if (campo !== 'libre') {
      // Una buseta pide varios cruces de una vez y siempre se le mete alguien adelante: se le aparta el paso.
      const enLaRaya = pedido.parada - carro.avance < EN_LA_RAYA;
      if (campo === 'va detrás' && enLaRaya && carro.quieto > SIN_SALIDA) apartar();
      continue;
    }
    const estorban = juntos.flatMap((paso) =>
      (turnos[paso.nodo] ?? []).filter((otro) => seCruzan(red, paso, otro)),
    );
    if (estorban.length > 0) {
      if (carro.quieto > PACIENCIA) {
        apartar();
        // Si le estorba uno de su misma calle, puede estar detrás de otro que tampoco ha salido. Solo como último
        // recurso: si se hace siempre, una calle sale completa y las demás esperan el doble.
        if (carro.quieto > SIN_SALIDA && estorban.some(({ de }) => de === pedido.de)) {
          enSuCamino.add(pedido.de);
        }
      }
      continue;
    }
    for (const { nodo, de, a, adelanta, salida } of juntos) {
      const turno = { carro: carro.id, viaje: carro.viaje, hasta: salida, de, a, adelanta };
      turnos[nodo] = [...(turnos[nodo] ?? []), turno];
    }
  }
  return turnos;
}

/**
 * Si al otro lado se llenó o cambió el semáforo, y todavía alcanza a frenar, no se mete: el cruce queda
 * para los demás.
 */
function devolverTurnos(
  red: Red,
  uno: EnLaCalle,
  cuerpos: Cuerpos,
  turnos: Record<number, readonly Reserva[]>,
  cerrado: (tramo: number) => boolean,
): void {
  const { carro, cruces } = uno;
  const suyos = cruces.filter((cruce) => esSuyo(turnos[cruce.nodo], carro, cruce));
  const falta = (suyos[0]?.parada ?? 0) - carro.avance;
  if (falta <= frenaEn(carro.marcha)) return;
  // Con el semáforo cerrado solo para quien alcanza a frenar sin afán.
  const sePara =
    falta > carro.marcha ** 2 / (2 * FRENADO_SUAVE) && suyos.some(({ de }) => cerrado(de));
  if (!sePara && hayCampo(red, uno, suyos, cuerpos, turnos) === 'libre') return;
  for (const { nodo } of suyos) {
    turnos[nodo] = (turnos[nodo] ?? []).filter((turno) => turno.carro !== carro.id);
  }
}

type Campo = 'libre' | 'lleno' | 'va detrás';

/**
 * Si cabe al otro lado, contando a los que van adelante y todavía no terminan de pasar. Así nadie pide
 * el cruce antes que el de adelante, ni se queda parado en la mitad.
 */
export function hayCampo(
  red: Red,
  { carro: { id, ruta, avance }, largo }: EnLaCalle,
  juntos: readonly CruceCercano[],
  cuerpos: Cuerpos,
  turnos: Turnos,
): Campo {
  const ultimo = juntos.at(-1);
  if (!ultimo) return 'libre';
  const { nodo, a, adelanta, salida } = ultimo;
  const libre = salida - largo / 2;
  let ocupan = 0;
  /** Quien va doblando pisa dos tramos: se cuenta una sola vez. */
  const contados = new Set<number>();
  for (const { tramo, inicio } of pasosEntre(
    red,
    ruta,
    avance,
    Math.max(avance + VISTA, salida + VISTA / 2),
  )) {
    const adelante = enSuCarril(red, cuerpos, tramo, adelanta)
      .filter((otro) => otro.id !== id && !contados.has(otro.id) && inicio + otro.centro > avance)
      .toSorted((uno, otro) => uno.centro - otro.centro);
    for (const otro of adelante) {
      contados.add(otro.id);
      const cola = inicio + otro.trasera;
      if (cola >= libre) {
        return cola + otro.marcha * SIGUE_ANDANDO >= salida + largo / 2 + HUECO + ocupan
          ? 'libre'
          : 'lleno';
      }
      const suTurno = turnos[nodo]?.find(({ carro }) => carro === otro.id);
      if (!suTurno) return 'va detrás';
      // Ya pasó la mitad y casi no se mueve: algo lo frena al otro lado.
      if (inicio + otro.centro > libre - TRAS_EL_CRUCE && otro.marcha < ANDANDO) return 'lleno';
      if (suTurno.a === a) ocupan += (otro.centro - otro.trasera) * 2 + HUECO;
    }
  }
  return 'libre';
}

/** Si dos caminos se tocan. Los que vienen por el mismo carril van en fila: el de atrás cuida al otro. */
function seCruzan(red: Red, uno: Paso, otro: Paso): boolean {
  if (uno.de !== otro.de) return true;
  if (uno.adelanta === otro.adelanta || !tieneDos(red, uno.de)) return false;
  const [izquierda, derecha] = uno.adelanta ? [uno, otro] : [otro, uno];
  // Al doblar, la cola de un carro barre el carril de la izquierda.
  if (Math.abs(giroDe(red, derecha)) > GIRO_A_LA_PAR) return true;
  if (izquierda.a === derecha.a) return !tieneDos(red, derecha.a);
  return giroDe(red, izquierda) >= giroDe(red, derecha);
}

/** Por dónde sale del último cruce. Una buseta que no cabe en la fila no detiene a quien va por el otro carril. */
function carrilDeSalida(red: Red, juntos: readonly CruceCercano[]): string {
  const { a = -1, adelanta = false } = juntos.at(-1) ?? {};
  return `${a}${adelanta && tieneDos(red, a) ? ' al adelantar' : ''}`;
}

const tieneDos = (red: Red, tramo: number) =>
  red.tramos[tramo]?.carril !== red.tramos[tramo]?.alAdelantar;

/** En radianes, positivo a la derecha. */
function giroDe(red: Red, { de, a }: Paso): number {
  const [antes, despues] = [red.tramos[de]?.rumbo, red.tramos[a]?.rumbo];
  if (!antes || !despues) return 0;
  return Math.atan2(
    antes.x * despues.z - antes.z * despues.x,
    antes.x * despues.x + antes.z * despues.z,
  );
}

/**
 * Suelta los cruces que ya quedaron atrás. Mira cuánto recorrió el carro y no dónde está: una ruta
 * puede pasar dos veces por la misma esquina.
 */
export function soltarTurnos(turnos: Turnos, carros: readonly Carro[]): Turnos {
  const porId = new Map(carros.map((carro) => [carro.id, carro]));
  return Object.fromEntries(
    Object.entries(turnos).flatMap(([nodo, reservas]) => {
      const quedan = reservas.filter(({ carro, viaje, hasta }) => {
        const quien = porId.get(carro);
        return quien?.viaje === viaje && quien.espera <= 0 && quien.avance < hasta;
      });
      return quedan.length > 0 ? [[nodo, quedan]] : [];
    }),
  );
}

/** Dónde debe parar el carro: en su primer cruce sin turno. */
export const paradaDe = ({ carro, cruces }: EnLaCalle, turnos: Turnos) =>
  cruces.find((cruce) => !esSuyo(turnos[cruce.nodo], carro, cruce))?.parada;
