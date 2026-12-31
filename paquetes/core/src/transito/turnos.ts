import type { Punto } from '../mapa/proyeccion.ts';
import { type Carro, caminoEnElCruce, type Giro, pasosEntre } from './carro.ts';
import { type Cuerpos, enSuCarril, FRENADO_SUAVE, HUECO, VISTA } from './cuerpos.ts';
import { giroEntre, tieneDosFilas, vaPorLaIzquierda } from './filas.ts';
import { ANTES_DEL_CRUCE, type Red, type Tramo } from './red.ts';

/** El turno de un carro en un cruce. */
export interface Reserva extends Giro {
  readonly carro: number;
  readonly viaje: number;
  /** Metros de su ruta en que lo suelta. */
  readonly hasta: number;
}

/** Por índice en `Red.nodos`. Varios lo comparten si sus caminos no se cruzan. */
export type Turnos = Readonly<Record<number, readonly Reserva[]>>;

/** Un cruce en el camino de un carro. */
interface CruceCercano extends Giro {
  readonly nodo: number;
  /** Metros de la ruta en que el centro del carro debe parar, y en que ya lo dejó libre. */
  readonly parada: number;
  readonly salida: number;
}

/** Un carro que ya está en la calle y los cruces que tiene cerca: se buscan una sola vez por paso. */
export interface EnLaCalle {
  readonly carro: Carro;
  readonly largo: number;
  readonly adelanta: boolean;
  readonly cruces: readonly CruceCercano[];
}

/** Metros del centro de un cruce a la cola de quien ya pasó. */
const TRAS_EL_CRUCE = 4;
/** Lo que se suma si por ahí pasan dos filas de carros: la calle es más ancha. */
const TRAS_DOS_FILAS = 2.5;
/** Metros de sobra entre dos cruces para esperar ahí: si cabe justo, el de atrás queda atravesado. */
const HOLGURA = 4;
/** Metros antes de la parada, para pedir el turno sin tener que frenar. Quien va rápido, desde antes. */
const PEDIR_TURNO = 14;
const pedirDesde = (marcha: number) => Math.max(PEDIR_TURNO, marcha ** 2 / (2 * FRENADO_SUAVE) + 2);
/** Radianes. Si quien va en la fila gira más, nadie pasa a su lado. */
const GIRO_A_LA_PAR = 0.3;
/** Segundos. Quien lleva más en un cruce corta la fila de la otra calle. */
const PACIENCIA = 4;
/** Segundos. Quien va a entrar a una glorieta espera más: adentro tienen la vía. */
const PACIENCIA_AL_ENTRAR = 12;
/** Metros. A quien viene por la glorieta desde más cerca se le cede. */
const VIENE_CERCA = 22;
/** Metros del eje de una calle hasta donde se sabe que alguien va por ella. */
const A_LO_ANCHO = 4;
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
  const atras = TRAS_EL_CRUCE + TRAS_DOS_FILAS + largo / 2;
  const pasos = pasosEntre(red, ruta, avance - atras, avance + VISTA * 2);
  const cerca: CruceCercano[] = [];
  for (const [i, { tramo, indice, fin }] of pasos.entries()) {
    const { hasta: nodo = -1, alto = ANTES_DEL_CRUCE } = red.tramos[tramo] ?? {};
    const cruce = red.nodos[nodo];
    if (!cruce?.cruce) continue;
    const ancho = cruce.entradas.some((i) => tieneDosFilas(red.tramos[i])) ? TRAS_DOS_FILAS : 0;
    const despues = TRAS_EL_CRUCE + ancho + largo / 2;
    if (fin + despues <= avance) continue;
    const parada = fin - alto - largo / 2;
    // Los pegados se piden juntos: si la vista cortara el grupo, el carro quedaría encerrado en la mitad.
    if (fin > avance + VISTA && !vanJuntos(cerca.at(-1), parada)) break;
    const a = pasos[i + 1]?.tramo ?? -1;
    cerca.push({
      nodo,
      de: tramo,
      a,
      adelanta: vaPorLaIzquierda(red, ruta, indice, adelanta),
      sale: vaPorLaIzquierda(red, ruta, indice + 1, adelanta),
      parada,
      salida: fin + despues,
    });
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
  /** Alguien que no lleva ruta y también va andando por la calle. */
  sueltos: readonly Punto[] = [],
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
  const parados = new Set(
    enLaCalle.flatMap(({ carro }) => (carro.quieto > PACIENCIA ? [carro.id] : [])),
  );
  const adentro = new Set(enLaCalle.filter((uno) => estaAdentro(uno, turnos)));
  const ceden = (nodo: number) =>
    red.nodos[nodo]?.entradas.some((i) => red.tramos[i]?.prioridad) ?? false;
  /** Cuánto espera antes de que nadie más se le pueda meter. */
  const pacienciaPara = ({ de, nodo }: CruceCercano) =>
    ceden(nodo) && !red.tramos[de]?.prioridad ? PACIENCIA_AL_ENTRAR : PACIENCIA;
  const esAmplio = ({ nodo }: CruceCercano) => red.nodos[nodo]?.amplio === true;
  /** Las esquinas de una glorieta por las que está por pasar alguien que ya va adentro. */
  const conPaso = new Set([
    ...enLaCalle.flatMap(({ carro, cruces }) =>
      cruces.flatMap(({ nodo, de, parada }) =>
        red.tramos[de]?.prioridad && parada - carro.avance < VIENE_CERCA ? [nodo] : [],
      ),
    ),
    ...sueltos.flatMap((punto) => porDondePasa(red, punto)),
  ]);
  const turno = (uno: EnLaCalle) => {
    if (adentro.has(uno)) return 2;
    const cruce = uno.cruces[0];
    if (!cruce || !ceden(cruce.nodo)) return 0;
    return red.tramos[cruce.de]?.prioridad || uno.carro.quieto > PACIENCIA_AL_ENTRAR ? 1 : 0;
  };
  const rangos = new Map(enLaCalle.map((uno) => [uno, turno(uno)]));
  const enOrden = enLaCalle.toSorted(
    (a, b) =>
      (rangos.get(b) ?? 0) - (rangos.get(a) ?? 0) ||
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
    const entra = ceden(pedido.nodo) && !red.tramos[pedido.de]?.prioridad;
    if (entra && conPaso.has(pedido.nodo) && carro.quieto <= PACIENCIA_AL_ENTRAR) continue;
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
      const seLeMeten = campo === 'va detrás' || (juntos.length > 1 && juntos.some(esAmplio));
      if (seLeMeten && enLaRaya && carro.quieto > SIN_SALIDA) apartar();
      continue;
    }
    const estorban = juntos.flatMap((paso) =>
      (turnos[paso.nodo] ?? []).filter((otro) => seCruzan(red, paso, otro)),
    );
    if (estorban.length > 0) {
      if (carro.quieto > pacienciaPara(pedido)) {
        apartar();
        // Si uno de su misma calle le estorba y tampoco se mueve, puede estar detrás de otro que no ha salido. Solo
        // como último recurso: si se hace siempre, una calle sale completa y las demás esperan el doble.
        const trabado = estorban.some(
          ({ de, carro: cual }) => de === pedido.de && (parados.has(cual) || !esAmplio(pedido)),
        );
        if (carro.quieto > SIN_SALIDA && trabado) {
          enSuCamino.add(pedido.de);
        }
      }
      continue;
    }
    for (const { nodo, de, a, adelanta, sale: porLaIzquierda, salida } of juntos) {
      const { id, viaje } = carro;
      const turno = { carro: id, viaje, hasta: salida, de, a, adelanta, sale: porLaIzquierda };
      turnos[nodo] = [...(turnos[nodo] ?? []), turno];
    }
  }
  return turnos;
}

/** Las próximas esquinas de una calle con prioridad para quien va por ella sin ruta. */
function porDondePasa(red: Red, punto: Punto): number[] {
  let actual = red.tramos.find(({ prioridad, desde, rumbo, largo }) => {
    const nodo = red.nodos[desde];
    if (!prioridad || !nodo) return false;
    const [dx, dz] = [punto.x - nodo.x, punto.z - nodo.z];
    const avance = dx * rumbo.x + dz * rumbo.z;
    return avance >= 0 && avance <= largo && Math.abs(dz * rumbo.x - dx * rumbo.z) < A_LO_ANCHO;
  });
  const nodos: number[] = [];
  let lejos = 0;
  while (actual && lejos < VIENE_CERCA) {
    const { hasta, largo, siguientes }: Tramo = actual;
    nodos.push(hasta);
    lejos += largo;
    actual = siguientes.map((i) => red.tramos[i]).find((tramo) => tramo?.prioridad);
  }
  return nodos;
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
  { carro: { id, ruta, avance }, largo, adelanta }: EnLaCalle,
  juntos: readonly CruceCercano[],
  cuerpos: Cuerpos,
  turnos: Turnos,
): Campo {
  const ultimo = juntos.at(-1);
  if (!ultimo) return 'libre';
  const { nodo, a, salida } = ultimo;
  const libre = salida - largo / 2;
  let ocupan = 0;
  /** Quien va doblando pisa dos tramos: se cuenta una sola vez. */
  const contados = new Set<number>();
  for (const { tramo, indice, inicio } of pasosEntre(
    red,
    ruta,
    avance,
    Math.max(avance + VISTA, salida + VISTA / 2),
  )) {
    const adelante = enSuCarril(red, cuerpos, tramo, vaPorLaIzquierda(red, ruta, indice, adelanta))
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

/** Metros a cada lado del centro del cruce en que se comparan dos caminos. */
const ALREDEDOR = 9;
/** Metros entre los centros de dos que pasan a la vez: si van derecho, y si alguno dobla y su cola barre más calle. */
const DE_LADO_A_LADO = 2.9;
const AL_LADO_DE_QUIEN_DOBLA = 4;

/** Lo mismo para el mismo par: cada cuadro se pregunta muchas veces. */
const comparados = new WeakMap<Red, Map<string, boolean>>();

/** Si dos que llegan por calles distintas pasan por el mismo sitio. Los de sentidos opuestos, por ejemplo, no. */
function seEncuentran(red: Red, uno: Giro, otro: Giro): boolean {
  if (uno.a === otro.a || uno.a < 0 || otro.a < 0) return true;
  const suyos = comparados.get(red) ?? new Map<string, boolean>();
  comparados.set(red, suyos);
  const [a, b] = uno.de < otro.de ? [uno, otro] : [otro, uno];
  const cuales = [a, b]
    .map(({ de, a: hacia, adelanta, sale }) => `${de},${hacia},${adelanta},${sale}`)
    .join('|');
  const sabido = suyos.get(cuales);
  if (sabido !== undefined) return sabido;
  const doblan = [a, b].some((giro) => Math.abs(giroDe(red, giro)) > GIRO_A_LA_PAR);
  const minimo = doblan ? AL_LADO_DE_QUIEN_DOBLA : DE_LADO_A_LADO;
  const camino = caminoEnElCruce(red, b, ALREDEDOR);
  const seTocan = caminoEnElCruce(red, a, ALREDEDOR).some(({ x, z }) =>
    camino.some((punto) => Math.hypot(punto.x - x, punto.z - z) < minimo),
  );
  suyos.set(cuales, seTocan);
  return seTocan;
}

/** Si dos caminos se tocan. Los que vienen por el mismo carril van en fila: el de atrás cuida al otro. */
function seCruzan(red: Red, uno: CruceCercano, otro: Giro): boolean {
  const amplio = red.nodos[uno.nodo]?.amplio === true;
  if (uno.de !== otro.de) return !amplio || seEncuentran(red, uno, otro);
  // Llegan por el mismo carril y uno sale por el de adentro: si la calle dobla, le corta el paso al que va adelante.
  const seAbren = uno.adelanta === otro.adelanta && uno.a === otro.a && uno.sale !== otro.sale;
  if (amplio && seAbren && Math.abs(giroDe(red, uno)) > GIRO_A_LA_PAR) return true;
  if (uno.adelanta === otro.adelanta || !tieneDos(red, uno.de)) return false;
  const [izquierda, derecha] = uno.adelanta ? [uno, otro] : [otro, uno];
  if (izquierda.a === derecha.a && !(izquierda.sale && !derecha.sale)) return true;
  // Al doblar, la cola de un carro barre el carril del lado.
  const quienes = amplio ? [izquierda, derecha] : [derecha];
  if (quienes.some((giro) => Math.abs(giroDe(red, giro)) > GIRO_A_LA_PAR)) return true;
  if (izquierda.a === derecha.a) return !tieneDos(red, derecha.a);
  return giroDe(red, izquierda) >= giroDe(red, derecha);
}

/** Por dónde sale del último cruce. Una buseta que no cabe en la fila no detiene a quien va por el otro carril. */
function carrilDeSalida(red: Red, juntos: readonly CruceCercano[]): string {
  const { a = -1, sale = false } = juntos.at(-1) ?? {};
  return `${a}${sale && tieneDos(red, a) ? ' al adelantar' : ''}`;
}

const tieneDos = (red: Red, tramo: number) =>
  red.tramos[tramo]?.carril !== red.tramos[tramo]?.alAdelantar;

const giroDe = (red: Red, { de, a }: Giro) => giroEntre(red, de, a);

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
