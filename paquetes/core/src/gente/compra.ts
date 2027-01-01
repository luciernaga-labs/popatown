import { crearAzar } from '../azar/azar.ts';
import type { Ciudad, Venta } from '../ciudad/contrato.ts';
import type { Proyeccion, Punto } from '../mapa/proyeccion.ts';
import { nivelEn } from '../suelo/nivel.ts';
import type { ParteDeSuelo } from '../suelo/repartir.ts';
import { EN_REPOSO, type Gesto } from './gesto.ts';
import { type Caminante, dondeEsta, type Lugar, suavizar } from './persona.ts';
import type { Ocupante } from './sitio.ts';
import { crearTrayecto, emprender, enTramo, pedazoDe, type Tramo } from './tramo.ts';

/** Una venta con todo en metros. */
export interface VentaPuesta {
  readonly id: string;
  readonly negocio: string;
  readonly venta: Venta;
  readonly nivel: number;
  /** Empieza y termina en la ventana. */
  readonly vuelta: readonly Punto[];
  readonly largo: number;
  readonly vendedor: Punto;
  readonly clientes: readonly {
    readonly id: string;
    readonly personaje: string;
    readonly descansa: Punto & { readonly rumbo: number };
    /** Metros de la vuelta que le quedan más cerca. */
    readonly junto: number;
    readonly velocidad: number;
  }[];
  /** Si vende un ambulante: los segundos de su paseo en que llega a donde atiende, y cada cuánto vuelve. */
  readonly ronda?: { readonly primera: number; readonly cada: number };
}

type Etapa = 'descansa' | 'va' | 'fila' | 'atendido' | 'vuelve';

interface Cliente {
  etapa: Etapa;
  /** Hacia qué puesto de la fila va, o en cuál está: 0 es la ventana. */
  puesto: number;
  tramo: Tramo | undefined;
  /** El segundo en que le dan ganas de comprar. */
  antojo: number;
  /** El segundo en que recibió lo suyo. */
  recibio: number | undefined;
  compras: number;
  /** Si encontró el paso ocupado, el segundo en que vuelve a mirar. */
  reintenta: number;
}

/** Lo que va cambiando. Se guarda por dentro para no crear nada en cada cuadro. */
export interface EnVenta {
  readonly puesta: VentaPuesta;
  ahora: number;
  readonly clientes: Cliente[];
  /** Quiénes hacen fila o van hacia ella, en orden. */
  cola: number[];
  /** El segundo en que empezó a atender al primero. */
  atiende: number | undefined;
  /** Segundos del paseo de quien empuja un carrito: se detiene mientras atiende. */
  reloj: number;
  /** El segundo en que se paró a atender, y en que siguió. */
  paro: number | undefined;
  siguio: number | undefined;
}

export interface Alrededor {
  readonly abierto: boolean;
  /** De 0 a 1. */
  readonly lluvia: number;
  /** Si ese cliente salió hoy a esta hora. */
  readonly esta: (cual: number) => boolean;
}

/** Metros entre uno y otro en la fila. */
const SEPARACION = 0.85;
/** Metros antes y después de su descanso en los que deja la vuelta y la vuelve a tomar. */
const DESVIO = 1;
/** Metros entre dos que se cruzan. */
const ESPACIO = 0.7;
const CADA_MUESTRA = 0.2;
/** Segundos de la entrega. */
export const ENTREGA = 2;
const CAMBIO = 0.5;
/** Segundos entre una mirada y otra a ver si ya puede pasar. */
const VUELVE_A_MIRAR = 0.4;
/** Segundos entre una compra y el antojo que sigue, después de acabarse lo que lleva. */
const SIN_GANAS = { minimo: 15, mas: 60 };
/** El primer antojo del día llega antes. */
const AL_LLEGAR = 25;
/** Con lluvia fuerte, qué parte de los antojos se le pasan. */
const SE_ARREPIENTEN = 0.85;
/** Segundos que para quien empuja un carrito, así no le compre nadie. */
const PARADA = 50;
/** Segundos que quien acaba de comprar alcanza a alejarse antes de que el carrito arranque. */
const SE_ALEJA = 4;
const VELOCIDAD = { minima: 1, mas: 0.2 };

const rumboA = (desde: Punto, hasta: Punto) => Math.atan2(hasta.x - desde.x, desde.z - hasta.z);

/** Quienes compran, en el sitio donde descansan. Empiezan y terminan ahí cada compra. */
export function sacarCompradores(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
): Ocupante[] {
  return (ciudad.gente?.ventas ?? []).flatMap((venta) =>
    clientesDe(venta, proyeccion).map(({ id, personaje, descansa }, cual) => ({
      id,
      personaje,
      recorrido: { tipo: 'sitio' as const, ...descansa, nivel: nivelEn(suelo, descansa) },
      negocio: venta.negocio,
      compra: { venta: venta.id, cual },
    })),
  );
}

function clientesDe({ id, clientes, vuelta }: Venta, proyeccion: Proyeccion) {
  const sitios = clientes.map(({ descansa }) => proyeccion.aMetros(descansa));
  const linea = vuelta.map(proyeccion.aMetros);
  const medio = (cual: 'x' | 'z') =>
    sitios.reduce((suma, sitio) => suma + sitio[cual], 0) / Math.max(sitios.length, 1);
  const centro = { x: medio('x'), z: medio('z') };
  return clientes.flatMap(({ personaje }, i) => {
    const sitio = sitios[i];
    const [primero] = linea;
    if (!sitio || !primero) return [];
    // Quedan de frente, como quien se para a conversar.
    const rumbo = rumboA(sitio, sitios.length > 1 ? centro : primero);
    return [{ id: `compra-${id}-${i + 1}`, personaje, descansa: { ...sitio, rumbo } }];
  });
}

export function ponerVentas(
  ciudad: Ciudad,
  suelo: readonly ParteDeSuelo[],
  proyeccion: Proyeccion,
  ambulantes: readonly Caminante[],
): VentaPuesta[] {
  const { gente } = ciudad;
  return (gente?.ventas ?? []).flatMap((venta) => {
    const { id, vende, negocio } = venta;
    const linea = venta.vuelta.map(proyeccion.aMetros);
    const [ventana] = linea;
    const puesto = gente?.puestos?.find((uno) => uno.id === vende);
    const ambulante = ambulantes.find((uno) => uno.id === vende);
    const ronda = ambulante && rondaDe(ambulante);
    const vendedor = puesto
      ? proyeccion.aMetros(puesto.en)
      : ambulante && ronda && dondeEsta(ambulante, ronda.primera);
    if (!ventana || !vendedor) return [];
    const vuelta = [...linea, ventana];
    const { largo } = medir(vuelta);
    const clientes = clientesDe(venta, proyeccion).map((cliente) => ({
      ...cliente,
      junto: masCerca(vuelta, cliente.descansa),
      velocidad:
        VELOCIDAD.minima + crearAzar(0, 'velocidad al comprar', cliente.id)() * VELOCIDAD.mas,
    }));
    const nivel = nivelEn(suelo, ventana);
    return [
      { id, negocio, venta, nivel, vuelta, largo, vendedor, clientes, ...(ronda && { ronda }) },
    ];
  });
}

/** Cuándo llega a `hasta`, la punta donde atiende. */
function rondaDe({ recorrido: { largo }, velocidad, fase }: Caminante) {
  const ida = largo / velocidad;
  const primera = (1 - fase) * ida;
  return { primera: primera < 0 ? primera + 2 * ida : primera, cada: 2 * ida };
}

function medir(linea: readonly Punto[]) {
  let largo = 0;
  const lados = linea.slice(1).map((b, i) => {
    const a = linea[i] ?? b;
    const lado = { a, b, desde: largo, mide: Math.hypot(b.x - a.x, b.z - a.z) };
    largo += lado.mide;
    return lado;
  });
  return { lados, largo };
}

function masCerca(linea: readonly Punto[], { x, z }: Punto): number {
  let mejor = { lejos: Number.POSITIVE_INFINITY, metros: 0 };
  for (const { a, b, desde, mide } of medir(linea).lados) {
    const avance = ((x - a.x) * (b.x - a.x) + (z - a.z) * (b.z - a.z)) / (mide || 1);
    const t = Math.min(Math.max(avance, 0), mide);
    const parte = t / (mide || 1);
    const lejos = Math.hypot(a.x + (b.x - a.x) * parte - x, a.z + (b.z - a.z) * parte - z);
    if (lejos < mejor.lejos) mejor = { lejos, metros: desde + t };
  }
  return mejor.metros;
}

export function abrirVenta(puesta: VentaPuesta): EnVenta {
  return {
    puesta,
    ahora: 0,
    clientes: puesta.clientes.map(({ id }) => ({
      etapa: 'descansa',
      puesto: 0,
      tramo: undefined,
      antojo: crearAzar(0, 'primer antojo', id)() * AL_LLEGAR,
      recibio: undefined,
      compras: 0,
      reintenta: 0,
    })),
    cola: [],
    atiende: undefined,
    reloj: 0,
    paro: undefined,
    siguio: undefined,
  };
}

/** Dónde está cada puesto de la fila, y hacia dónde se mira en él. En la ventana, a quien vende. */
function enLaFila({ vuelta, largo, vendedor }: VentaPuesta, puesto: number) {
  const aqui = largo - puesto * SEPARACION;
  const [a, b] = pedazoDe(vuelta, aqui - 0.1, aqui);
  const punto = b ?? vendedor;
  const rumbo = puesto === 0 || !a ? rumboA(punto, vendedor) : rumboA(a, punto);
  return { ...punto, rumbo };
}

/** Dónde está un cliente en este momento. */
export function lugarDeCliente({ puesta, clientes, ahora }: EnVenta, cual: number): Lugar {
  const cliente = clientes[cual];
  if (cliente?.tramo) return enTramo(cliente.tramo, ahora);
  const sitio =
    !cliente || cliente.etapa === 'descansa'
      ? puesta.clientes[cual]?.descansa
      : enLaFila(puesta, cliente.puesto);
  const { x, z, rumbo } = sitio ?? { ...puesta.vendedor, rumbo: 0 };
  return { x, y: puesta.nivel, z, rumbo, ritmo: 0 };
}

/** Desde que sale hacia la fila hasta que se le acaba lo que compró. */
export function estaComprando({ clientes }: EnVenta, cual: number): boolean {
  const cliente = clientes[cual];
  return cliente !== undefined && (cliente.etapa !== 'descansa' || cliente.recibio !== undefined);
}

/** Avanza la venta. Cada quien va, espera su turno, recibe y se va, siempre en ese orden. */
export function avanzarVenta(venta: EnVenta, segundos: number, alrededor: Alrededor): void {
  venta.ahora += segundos;
  const { puesta, clientes } = venta;
  const { abierto, esta } = alrededor;
  for (const [cual, cliente] of clientes.entries()) {
    if (abierto && esta(cual)) continue;
    // Solo se va cuando nadie lo ve: al volver, empieza desde su descanso.
    if (cliente.etapa === 'descansa' && cliente.recibio === undefined) continue;
    if (venta.cola[0] === cual) venta.atiende = undefined;
    venta.cola = venta.cola.filter((otro) => otro !== cual);
    Object.assign(cliente, { etapa: 'descansa', tramo: undefined, recibio: undefined });
    cliente.antojo = venta.ahora + cuantoEspera(puesta, cual, cliente.compras);
  }
  const atiende = pasear(venta, segundos, abierto);
  if (!abierto) return;
  entregar(venta);
  for (const [cual, cliente] of clientes.entries()) {
    if (esta(cual)) mover(venta, cual, cliente, atiende, alrededor);
  }
  const [primero] = venta.cola;
  const suyo = primero === undefined ? undefined : clientes[primero];
  if (suyo?.etapa === 'fila' && suyo.puesto === 0 && atiende) {
    suyo.etapa = 'atendido';
    venta.atiende = venta.ahora;
  }
}

/** Lleva el paseo de quien empuja un carrito. Dice si en este momento hay quien atienda. */
function pasear(venta: EnVenta, segundos: number, abierto: boolean): boolean {
  const { puesta, cola, clientes, ahora } = venta;
  const { ronda } = puesta;
  if (!ronda) return abierto;
  if (venta.paro !== undefined) {
    const cerca = clientes.some(
      ({ etapa, tramo }) => etapa === 'vuelve' && tramo && ahora - tramo.empieza < SE_ALEJA,
    );
    if (cola.length > 0 || cerca || ahora - venta.paro < PARADA) return true;
    venta.paro = undefined;
    venta.siguio = ahora;
  }
  const sigue = venta.reloj + segundos;
  const vueltas = Math.floor((sigue - ronda.primera) / ronda.cada);
  const llega = ronda.primera + vueltas * ronda.cada;
  if (vueltas >= 0 && llega > venta.reloj) {
    venta.reloj = llega;
    venta.paro = ahora;
    return true;
  }
  venta.reloj = sigue;
  return false;
}

/** Cuando termina, el primero de la fila ya tiene lo suyo y se va apenas el paso esté libre. */
function entregar(venta: EnVenta): void {
  const { puesta, clientes, cola, atiende, ahora } = venta;
  const [cual] = cola;
  const cliente = cual === undefined ? undefined : clientes[cual];
  const quien = cual === undefined ? undefined : puesta.clientes[cual];
  if (!cliente || !quien || cual === undefined || atiende === undefined) return;
  const lista = atiende + puesta.venta.segundos.prepara;
  if (ahora < lista + ENTREGA || ahora < cliente.reintenta) return;
  cliente.recibio ??= lista + ENTREGA;
  const sitio = enLaFila(puesta, 0);
  const sale = quien.junto - DESVIO;
  const linea = [...pedazoDe(puesta.vuelta, 0, Math.max(sale, 0.1)), quien.descansa];
  const tramo = emprender(crearTrayecto(linea), {
    nivel: puesta.nivel,
    empieza: ahora,
    velocidad: quien.velocidad,
    rumbos: [sitio.rumbo, quien.descansa.rumbo],
  });
  if (!puedeIr(venta, cual, cliente, tramo)) return;
  cliente.etapa = 'vuelve';
  cliente.tramo = tramo;
  cliente.compras++;
  cliente.antojo =
    ahora +
    Math.max(tramo.dura, puesta.venta.segundos.dura) +
    cuantoEspera(puesta, cual, cliente.compras);
  venta.cola = cola.slice(1);
  venta.atiende = undefined;
}

function mover(
  venta: EnVenta,
  cual: number,
  cliente: Cliente,
  atiende: boolean,
  { lluvia }: Alrededor,
): void {
  const { puesta, cola, ahora } = venta;
  const { tramo } = cliente;
  const quien = puesta.clientes[cual];
  if (!quien) return;
  if (ahora < cliente.reintenta) return;
  const { etapa, recibio } = cliente;
  const seAcabo = recibio !== undefined && ahora - recibio > puesta.venta.segundos.dura;
  if (seAcabo && etapa !== 'atendido') cliente.recibio = undefined;
  if (tramo) {
    if (ahora < tramo.empieza + tramo.dura) return;
    cliente.tramo = undefined;
    cliente.etapa = cliente.etapa === 'vuelve' ? 'descansa' : 'fila';
  }
  if (cliente.etapa === 'fila') {
    const turno = cola.indexOf(cual);
    if (turno < 0 || turno >= cliente.puesto) return;
    const [desde, hasta] = [cliente.puesto, turno].map(
      (puesto) => puesta.largo - puesto * SEPARACION,
    );
    const linea = pedazoDe(puesta.vuelta, desde ?? 0, hasta ?? 0);
    const avance = emprender(crearTrayecto(linea), {
      nivel: puesta.nivel,
      empieza: ahora,
      velocidad: quien.velocidad,
      rumbos: [enLaFila(puesta, cliente.puesto).rumbo, enLaFila(puesta, turno).rumbo],
    });
    if (!puedeIr(venta, cual, cliente, avance)) return;
    cliente.tramo = avance;
    cliente.puesto = turno;
    return;
  }
  if (cliente.etapa !== 'descansa' || ahora < cliente.antojo || !atiende) return;
  if (cola.length >= puesta.venta.fila) return;
  const suerte = crearAzar(Math.floor(cliente.antojo), 'se arrepiente', quien.id)();
  if (suerte < lluvia * SE_ARREPIENTEN) {
    cliente.antojo = ahora + cuantoEspera(puesta, cual, Math.floor(ahora));
    return;
  }
  const puesto = cola.length;
  const hasta = puesta.largo - puesto * SEPARACION;
  const linea = pedazoDe(puesta.vuelta, Math.min(quien.junto + DESVIO, hasta - 0.1), hasta);
  const camino = emprender(crearTrayecto([quien.descansa, ...linea]), {
    nivel: puesta.nivel,
    empieza: ahora,
    velocidad: quien.velocidad,
    rumbos: [quien.descansa.rumbo, enLaFila(puesta, puesto).rumbo],
  });
  if (!puedeIr(venta, cual, cliente, camino)) return;
  Object.assign(cliente, { etapa: 'va', puesto, tramo: camino });
  cola.push(cual);
}

const cuantoEspera = ({ clientes }: VentaPuesta, cual: number, vez: number) =>
  SIN_GANAS.minimo + crearAzar(vez, 'antojo', clientes[cual]?.id ?? '')() * SIN_GANAS.mas;

function puedeIr(venta: EnVenta, cual: number, cliente: Cliente, tramo: Tramo): boolean {
  const libre = estaLibre(venta, cual, tramo);
  if (!libre) cliente.reintenta = venta.ahora + VUELVE_A_MIRAR;
  return libre;
}

/** Si al caminar eso no se encuentra con nadie, aunque los demás lleguen después que él. */
function estaLibre({ clientes, ahora, puesta }: EnVenta, cual: number, tramo: Tramo): boolean {
  return clientes.every((otro, i) => {
    if (i === cual) return true;
    const fin = Math.max(tramo.dura, otro.tramo ? otro.tramo.empieza + otro.tramo.dura - ahora : 0);
    const quieto = otro.tramo
      ? undefined
      : otro.etapa === 'descansa'
        ? puesta.clientes[i]?.descansa
        : enLaFila(puesta, otro.puesto);
    for (let t = 0; t <= fin + CADA_MUESTRA; t += CADA_MUESTRA) {
      const mio = enTramo(tramo, ahora + t);
      const suyo = otro.tramo ? enTramo(otro.tramo, ahora + t) : quieto;
      if (suyo && Math.hypot(mio.x - suyo.x, mio.z - suyo.z) < ESPACIO) return false;
    }
    return true;
  });
}

const rampa = (t: number, dura = CAMBIO) => suavizar(Math.min(Math.max(t / dura, 0), 1));

/** Qué hace quien vende: preparar lo del primero de la fila y entregárselo. */
export function gestoDeVendedor({ puesta, atiende, ahora }: EnVenta, mirada: number): Gesto {
  const base = { ...EN_REPOSO, segundos: ahora, mirada };
  if (atiende === undefined) return base;
  const { prepara } = puesta.venta.segundos;
  const pasaron = ahora - atiende;
  if (pasaron >= prepara) return base;
  const fuerza = rampa(Math.min(pasaron, prepara - pasaron));
  return { ...base, movimiento: puesta.venta.prepara, pasaron, fuerza };
}

/** De 0, caminando, a 1, parado atendiendo. Quien no empuja un carrito siempre está parado. */
export function cuantoAtiende({ puesta, paro, siguio, ahora }: EnVenta): number {
  if (!puesta.ronda) return 1;
  if (paro !== undefined) return rampa(ahora - paro);
  return siguio === undefined ? 0 : 1 - rampa(ahora - siguio);
}

/** Lo que pasa de una mano a la otra. Todo va de 0 a 1. */
export interface Entrega {
  /** Cuánto estiran el brazo los dos. */
  readonly estira: number;
  /** Lo que se ve, desde que aparece en la mano de quien vende. */
  readonly tamano: number;
  /** 0 es la mano de quien vende, y 1, la de quien compra. */
  readonly pasa: number;
}

export function entregaEnCurso({ puesta, atiende, ahora }: EnVenta): Entrega | undefined {
  if (atiende === undefined) return undefined;
  const t = ahora - atiende - puesta.venta.segundos.prepara;
  if (t < 0 || t > ENTREGA) return undefined;
  return {
    estira: Math.min(rampa(t, 0.7), rampa(ENTREGA - t, 0.6)),
    tamano: rampa(t, 0.3),
    pasa: rampa(t - 0.8, 0.35),
  };
}

/** Cómo lleva lo que compró. Todo va de 0 a 1. */
export interface EnLaMano {
  readonly alza: number;
  /** Cuánto se lo acerca a la boca. */
  readonly muerde: number;
  /** Lo que le queda. */
  readonly tamano: number;
}

const BOCADO = { cada: 5.5, dura: 1.8 };
/** Segundos en que se le acaba. */
const SE_ACABA = 1;

export function loQueLleva(venta: EnVenta, cual: number): EnLaMano | undefined {
  const { puesta, clientes, cola, ahora } = venta;
  const recibio = clientes[cual]?.recibio;
  if (recibio === undefined) {
    // Ya la tiene en la mano, aunque apenas esté recogiendo el brazo.
    const entrega = cola[0] === cual ? entregaEnCurso(venta) : undefined;
    return entrega && entrega.pasa > 0 ? { alza: entrega.pasa, muerde: 0, tamano: 0 } : undefined;
  }
  const pasaron = ahora - recibio;
  const queda = puesta.venta.segundos.dura - pasaron;
  const t = (pasaron + cual * 1.3) % BOCADO.cada;
  const muerde =
    pasaron < 1.5 || queda < BOCADO.dura + SE_ACABA
      ? 0
      : Math.min(rampa(t), rampa(BOCADO.dura - t)) * rampa(pasaron - 1.5);
  return { alza: rampa(queda, 0.7), muerde, tamano: rampa(queda - 0.3, SE_ACABA) };
}
