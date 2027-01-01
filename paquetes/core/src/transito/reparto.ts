import { type Azar, crearAzar } from '../azar/azar.ts';
import { metrosEntre } from '../mapa/medir.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { Calles } from './calles.ts';
import { type Carro, pasosEntre, trazarViaje, type Vehiculos } from './carro.ts';
import { anotar, type Cuerpos, enSuCarril, HUECO, ubicarCuerpos } from './cuerpos.ts';
import { tieneDosFilas, vaPorLaIzquierda } from './filas.ts';
import { CADA_SITIO, type Red, type Sitio } from './red.ts';
import { crucesDe } from './turnos.ts';

/** Alrededor de dónde van los carros. */
export interface Foco extends Punto {
  /** Desde el aire los edificios no tapan nada. */
  readonly desdeElAire?: boolean;
}

/** Los carros que hay a la vez, por mucha calle que haya cerca. Todos se dibujan. */
export const CUPO = 140;
/** Metros. Hasta dónde se dibujan, y a cuántos se le busca otro sitio a quien se alejó. */
export const ALCANCE = 200;
const AFUERA = 215;
/** Metros. Aunque un edificio los tape, más cerca no aparece ninguno. */
export const MUY_CERCA = 50;
/** Metros. Al empezar pueden quedar a la vista, pero no encima de quien juega. */
const AL_LADO = 8;
/** Metros. Tan cerca de un carro que alguien dejó por ahí no aparece otro. */
const JUNTO_A_OTRO = 7;
/** Metros. Si el foco se mueve más en un paso, no caminó: se reparte todo otra vez. */
const SALTO = 20;
/** Segundos para volver a buscar sitio. */
const REINTENTO = 0.5;
/** Segundos quieto. Si nadie lo ve, se lleva a otro lado: así ningún trancón es para siempre. */
const TRANCADO = 12;
/** Segundos quieto en que ya cuenta como fila larga, y por cuántos carros cuenta. */
const HACIENDO_FILA = 6;
const PESO_EN_FILA = 3;
/** Metros a cada lado del sitio que también deben quedar tapados. */
const MEDIO_CARRO = 4;
/** Metros por segundo. */
const AL_APARECER = 4;
/** Cuántos sitios se prueban cada vez. */
const PRUEBAS = 20;
const PRUEBAS_AL_EMPEZAR = 30;
/** Metros. Una calle más lejana, aunque se vea, no cuenta como la que tiene al frente quien juega. */
const AL_FRENTE = 120;
/** Metros de ruta en que un carro nuevo debe pasar por una calle que se vea. */
const PRONTO = 260;
/** Uno de cada tantos no pasa al frente: si no, las otras calles quedarían vacías. */
const POR_OTRO_LADO = 0.05;

export const haySalto = (antes: Punto, ahora: Punto) => metrosEntre(antes, ahora) > SALTO;

/** Reparte los carros alrededor del foco, a la vista o no. */
export function sembrar(
  calles: Calles,
  semilla: number,
  densidad: number,
  foco: Foco,
  viejos: readonly Carro[] = [],
  ocupados: readonly Punto[] = [],
  parte = 1,
): readonly Carro[] {
  const { red, vehiculos } = calles;
  const sitios = red.sitios.filter((sitio) => {
    const lejos = metrosEntre(sitio, foco);
    return lejos < AFUERA && lejos > AL_LADO && estaLibre(sitio, ocupados);
  });
  const cuantos = cuantosCaben(sitios, densidad, parte);
  const cuerpos: Cuerpos = new Map();
  return Array.from({ length: CUPO }, (_, id) => {
    const viaje = (viejos[id]?.viaje ?? -1) + 1;
    const puesto =
      id < cuantos
        ? poner(calles, semilla, { id, viaje }, sitios, cuerpos, PRUEBAS_AL_EMPEZAR)
        : undefined;
    if (!puesto) return afuera({ id, viaje });
    anotar(red, vehiculos, cuerpos, puesto);
    return puesto;
  });
}

/**
 * Lleva a otro lado a los que se alejaron y a los que nadie ve moverse. Siempre los pone donde un
 * edificio los tapa, más allá de lo que se dibuja o en la punta de una calle que viene de fuera del mapa.
 * Ahí se dibuja creciendo desde cero, así que nadie aparece ni desaparece a la vista. Con una `parte` menor
 * que 1 hay menos: los que sobran se van cuando nadie los ve, o al salir del mapa.
 */
export function reubicar(
  carros: readonly Carro[],
  calles: Calles,
  semilla: number,
  densidad: number,
  foco: Foco,
  dt: number,
  ocupados: readonly Punto[] = [],
  parte = 1,
): readonly Carro[] {
  const { red, vehiculos, tapa } = calles;
  const tapado = (sitio: Punto) =>
    !foco.desdeElAire && (tapa?.({ x: foco.x, z: foco.z }, sitio) ?? false);
  /** Si un carro entero puede aparecer o irse de ahí sin que se note. */
  const nadieVe = (sitio: Punto & { readonly tramo: number }) => {
    const lejos = metrosEntre(sitio, foco);
    if (lejos > ALCANCE + MEDIO_CARRO) return true;
    const rumbo = red.tramos[sitio.tramo]?.rumbo;
    if (lejos < MUY_CERCA || !rumbo) return false;
    return [-MEDIO_CARRO, 0, MEDIO_CARRO].every((metros) =>
      tapado({ x: sitio.x + rumbo.x * metros, z: sitio.z + rumbo.z * metros }),
    );
  };
  const retirar = (todos: readonly Carro[], cuantos: number) => {
    let sobran = cuantos;
    return todos.map((carro) => {
      // Sin campo para más, no hace falta volver a mirar en cada paso.
      if (carro.espera > 0) return tocaPonerlo(carro) ? { ...carro, espera: REINTENTO } : carro;
      const en = sobran > 0 ? enSuTramo(red, carro) : undefined;
      if (!en || !nadieVe(en)) return carro;
      sobran--;
      return afuera(carro, REINTENTO);
    });
  };
  const quedan = carros.map((carro) => {
    if (carro.espera > 0) return { ...carro, espera: Math.max(carro.espera - dt, 1e-6) };
    const en = enSuTramo(red, carro);
    if (!en) return afuera(carro);
    const sobra =
      metrosEntre(en, foco) > AFUERA ||
      (carro.quieto > TRANCADO && metrosEntre(en, foco) > MUY_CERCA && tapado(en));
    return sobra ? afuera(carro) : carro;
  });
  const andan = quedan.filter(({ espera }) => espera <= 0).length;
  if (!quedan.some(tocaPonerlo) && andan <= CUPO * parte) return quedan;

  const cerca = red.sitios.filter((sitio) => metrosEntre(sitio, foco) < AFUERA);
  // Con filas largas no se meten más: cada uno que lleva rato quieto cuenta por varios.
  const caben = cuantosCaben(cerca, densidad, parte);
  if (parte < 1 && andan >= caben) return retirar(quedan, andan - caben);
  let faltan = caben;
  for (const { espera, quieto } of quedan) {
    if (espera <= 0) faltan -= quieto > HACIENDO_FILA ? PESO_EN_FILA : 1;
  }
  if (faltan <= 0) return quedan;
  const escondido = (sitio: Sitio) =>
    sitio.avance === 0 ? metrosEntre(sitio, foco) > AL_LADO : nadieVe(sitio);
  const aLaVista = new Set(
    cerca
      .filter((sitio) => metrosEntre(sitio, foco) < AL_FRENTE && !tapado(sitio))
      .map(({ tramo }) => tramo),
  );
  const puntas = puntasDe(red).filter((punta) => metrosEntre(punta, foco) < AFUERA);
  const puestos = [...cerca, ...puntas].filter((sitio) => estaLibre(sitio, ocupados));
  const cuerpos = ubicarCuerpos(red, vehiculos, quedan);
  return quedan.map((carro) => {
    if (faltan <= 0 || !tocaPonerlo(carro)) return carro;
    const nuevo = { id: carro.id, viaje: carro.viaje + 1 };
    const puesto = poner(calles, semilla, nuevo, puestos, cuerpos, PRUEBAS, escondido, aLaVista);
    if (!puesto) return afuera(nuevo, REINTENTO);
    anotar(red, vehiculos, cuerpos, puesto);
    faltan--;
    return puesto;
  });
}

/** Donde empiezan las calles que vienen de fuera del mapa. En la orilla puede no haber otro escondite. */
const puntasDe = ({ entradas, tramos, nodos }: Red): Sitio[] =>
  entradas.flatMap((tramo) => {
    const nodo = nodos[tramos[tramo]?.desde ?? -1];
    return nodo ? [{ tramo, avance: 0, x: nodo.x, z: nodo.z }] : [];
  });

const tocaPonerlo = ({ espera }: Carro) => espera > 0 && espera <= 1e-6;

/** La parte se toma de los que caben: así con la mitad se ven la mitad, también donde el cupo se llena. */
const cuantosCaben = (sitios: readonly Sitio[], densidad: number, parte: number) =>
  Math.round(Math.min(CUPO, Math.round((sitios.length * CADA_SITIO * densidad) / 1000)) * parte);

export const afuera = ({ id, viaje }: Pick<Carro, 'id' | 'viaje'>, espera = 1e-6): Carro => ({
  id,
  viaje,
  vehiculo: '',
  ruta: [],
  avance: 0,
  marcha: 0,
  quieto: 0,
  espera,
});

const estaLibre = (sitio: Punto, ocupados: readonly Punto[]) =>
  ocupados.every((otro) => metrosEntre(sitio, otro) > JUNTO_A_OTRO);

/** Sobre el eje de la calle: para saber si está lejos no hace falta más. */
function enSuTramo(
  red: Red,
  { ruta, avance }: Carro,
): (Punto & { readonly tramo: number }) | undefined {
  const paso = pasosEntre(red, ruta, avance, avance)[0];
  const tramo = red.tramos[paso?.tramo ?? -1];
  const nodo = red.nodos[tramo?.desde ?? -1];
  if (!paso || !tramo || !nodo) return undefined;
  const metros = avance - paso.inicio;
  return {
    tramo: paso.tramo,
    x: nodo.x + tramo.rumbo.x * metros,
    z: nodo.z + tramo.rumbo.z * metros,
  };
}

function poner(
  { red, vehiculos }: Calles,
  semilla: number,
  { id, viaje }: Pick<Carro, 'id' | 'viaje'>,
  sitios: readonly Sitio[],
  cuerpos: Cuerpos,
  pruebas: number,
  sirve: (sitio: Sitio) => boolean = () => true,
  /** Tramos que ve quien juega. Se prefiere a quien pasa por ahí. */
  aLaVista?: ReadonlySet<number>,
): Carro | undefined {
  const azar = crearAzar(semilla, 'sitio', `${id}-${viaje}`);
  const vehiculo = escogerVehiculo(vehiculos, azar);
  const alFrente = azar() >= POR_OTRO_LADO ? aLaVista : undefined;
  for (let i = 0; i < pruebas; i++) {
    const sitio = sitios[Math.floor(azar() * sitios.length)];
    if (!sitio) return undefined;
    const carro = { ...afuera({ id, viaje }, 0), vehiculo, marcha: AL_APARECER };
    const { tramo, avance } = sitio;
    // La fila depende de para dónde va. Donde hay una sola no hace falta trazar el viaje para saber si cabe.
    const conFila = tieneDosFilas(red.tramos[tramo]);
    const corta = conFila ? trazarViaje(red, semilla, id, viaje, tramo) : [tramo];
    if (!cabe(red, vehiculos, cuerpos, { ...carro, ruta: corta, avance })) continue;
    if (!sirve(sitio)) continue;
    const ruta = conFila ? corta : trazarViaje(red, semilla, id, viaje, tramo);
    const pasa = () =>
      pasosEntre(red, ruta, avance, PRONTO).some((paso) => alFrente?.has(paso.tramo));
    if (!alFrente || pasa()) return { ...carro, avance, ruta };
  }
  return undefined;
}

function escogerVehiculo(vehiculos: Vehiculos, azar: Azar): string {
  const todos = Object.entries(vehiculos).filter(([, { peso }]) => peso > 0);
  let queda = azar() * todos.reduce((suma, [, { peso }]) => suma + peso, 0);
  const cual = todos.find(([, { peso }]) => {
    queda -= peso;
    return queda < 0;
  });
  return cual?.[0] ?? todos.at(-1)?.[0] ?? '';
}

/** Si ahí no se monta sobre otro carro ni queda dentro de un cruce o encima de una cebra. */
function cabe(red: Red, vehiculos: Vehiculos, cuerpos: Cuerpos, carro: Carro): boolean {
  const { ruta, avance } = carro;
  const { largo = 0, adelanta = false } = vehiculos[carro.vehiculo] ?? {};
  const tramo = ruta[0] ?? -1;
  const deAqui = red.tramos[tramo];
  if (!deAqui) return false;
  // Cerca de las puntas del tramo puede haber una curva o un cruce con alguien pasando.
  if ((avance > 0 && avance < largo + HUECO) || avance > deAqui.largo - largo - HUECO) return false;
  if (crucesDe(red, carro, largo, adelanta).some(({ parada }) => parada <= avance)) return false;
  // Aparece andando: pegado a una cebra no alcanzaría a frenar ante quien cruza.
  const enUnaCebra = deAqui.cebras?.some(
    ({ empieza, termina }) => avance + largo / 2 + HUECO > empieza && avance - largo / 2 < termina,
  );
  if (enUnaCebra) return false;
  return enSuCarril(red, cuerpos, tramo, vaPorLaIzquierda(red, ruta, 0, adelanta)).every(
    ({ centro, trasera }) => Math.abs(centro - avance) > centro - trasera + largo / 2 + HUECO * 2,
  );
}
