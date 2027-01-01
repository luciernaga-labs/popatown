import { crearAzar } from '../azar/azar.ts';
import { giroCorto } from '../mapa/medir.ts';
import { suavizar } from './persona.ts';

/** Un punto en metros, con su altura. */
interface Lugar {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Quién puede voltear a mirar. */
export interface Curioso {
  readonly id: string;
  /** En metros. */
  readonly altura: number;
  /** Va pendiente de otra cosa, como el celular o una conversación: voltea menos. */
  readonly distraido: boolean;
}

/**
 * A qué le pone atención alguien. Se cambia ahí mismo, sin crear nada: son muchos y se calcula en cada
 * cuadro. Solo al empezar y al terminar de mirar se saca al azar lo que sigue.
 */
export interface Atencion {
  readonly quien: Curioso;
  /** De 0, en lo suyo, a 1, mirando. */
  parte: number;
  /** Hacia dónde gira la cabeza frente al cuerpo, en radianes. */
  giro: number;
  /** Cuánto baja la cara, en radianes. */
  baja: number;
  mirando: boolean;
  /** Cuántas veces ha tenido a alguien cerca. Con el número se saca al azar lo que hace. */
  numero: number;
  /** Lo que hará la próxima vez: si voltea, a cuántos metros, a quién y por cuántos segundos. */
  voltea: boolean;
  metros: number;
  alCompanero: boolean;
  dura: number;
  /** Hasta qué segundo mira, o hasta cuál no vuelve a fijarse en nadie. */
  hasta: number;
}

/** Entre todos: dos no voltean en el mismo momento. */
export interface Turno {
  /** Desde qué segundo puede voltear otro. */
  desde: number;
}

/** Parte de la gente que alguna vez voltea. */
const CURIOSOS = 0.5;
/** De las veces que pasan cerca, en cuántas voltea. */
const VECES = { atento: 0.75, distraido: 0.3 };
/** Metros a los que se fija. Cambia cada vez. */
const SE_FIJA = { minimo: 2.4, maximo: 6.5 };
/** Metros de más antes de dejar de mirar a quien se aleja. */
const SE_ALEJA = 2;
/** Segundos. */
const MIRA = { minimo: 1.1, maximo: 2.3 };
const DESCANSA = { minimo: 22, maximo: 50 };
const ENTRE_UNO_Y_OTRO = 1.6;
/** Segundos en girar la cabeza del todo, y radianes por segundo para seguir a quien pasa. */
const CAMBIO = 0.45;
const SEGUIR = 4;
/** Segundos en voltear cuando algo lo asusta. */
const AL_ASUSTARSE = 0.15;
/** Radianes: hasta dónde ve sin girar el cuerpo, y hasta dónde da el cuello. */
const ALCANZA_A_VER = 1.6;
const CUELLO = 1.1;
const ARRIBA_Y_ABAJO = { arriba: 0.35, abajo: 0.45 };
/** Metros. Más bajitos son niños: siempre les llama la atención un perro. */
const NINO = 1.35;

export function crearAtencion(quien: Curioso): Atencion {
  const atencion: Atencion = {
    quien,
    parte: 0,
    giro: 0,
    baja: 0,
    mirando: false,
    numero: 0,
    voltea: false,
    metros: 0,
    alCompanero: false,
    dura: 0,
    hasta: 0,
  };
  preparar(atencion);
  return atencion;
}

/** Saca al azar qué hará la próxima vez que alguien le pase cerca. */
function preparar(atencion: Atencion): void {
  const { id, altura, distraido } = atencion.quien;
  const azar = crearAzar(atencion.numero, 'notar', id);
  const entre = ({ minimo, maximo }: typeof MIRA) => minimo + azar() * (maximo - minimo);
  const nino = altura < NINO;
  const curioso = nino || crearAzar(0, 'curioso', id)() < CURIOSOS;
  atencion.voltea = azar() < VECES[distraido ? 'distraido' : 'atento'] && curioso;
  atencion.metros = entre(SE_FIJA);
  atencion.alCompanero = azar() < 0.5 || nino;
  atencion.dura = entre(MIRA);
}

/** Vuelve a lo suyo de una, como quien ya nadie ve. */
export function desatender(atencion: Atencion, segundos: number): void {
  if (atencion.mirando) descansar(atencion, segundos);
  atencion.parte = 0;
}

function descansar(atencion: Atencion, segundos: number): void {
  const { numero, quien } = atencion;
  const pausa = crearAzar(numero, 'descansar', quien.id)();
  atencion.mirando = false;
  atencion.hasta = segundos + DESCANSA.minimo + pausa * (DESCANSA.maximo - DESCANSA.minimo);
  atencion.numero++;
  preparar(atencion);
}

/**
 * Decide si voltea a mirar a quien juega o a quien lo acompaña, y cuánto lleva girada la cabeza. Mira un
 * momento y no vuelve a fijarse en un buen rato, aunque se le queden al lado.
 */
export function notar(
  atencion: Atencion,
  segundos: number,
  /** Desde la última vez. */
  pasaron: number,
  ojos: Lugar,
  /** Hacia dónde va su cuerpo, en radianes. */
  rumbo: number,
  jugador: Lugar | undefined,
  companero: Lugar | undefined,
  turno: Turno,
): void {
  const aQuien = (atencion.alCompanero ? companero : undefined) ?? jugador;
  if (aQuien) {
    const [dx, dz] = [aQuien.x - ojos.x, aQuien.z - ojos.z];
    const plano = Math.hypot(dx, dz);
    const lejos = Math.hypot(plano, aQuien.y - ojos.y);
    const giro = giroCorto(Math.atan2(dx, -dz) - rumbo);
    const loVe = Math.abs(giro) < ALCANZA_A_VER;
    const baja = Math.atan2(ojos.y - aQuien.y, plano);
    if (atencion.mirando) {
      if (!loVe || segundos >= atencion.hasta || lejos > atencion.metros + SE_ALEJA) {
        descansar(atencion, segundos);
      } else {
        apuntar(atencion, giro, baja, SEGUIR * pasaron);
      }
    } else if (
      loVe &&
      atencion.parte === 0 &&
      segundos >= atencion.hasta &&
      lejos < atencion.metros
    ) {
      if (!atencion.voltea) descansar(atencion, segundos);
      else if (segundos >= turno.desde) {
        turno.desde = segundos + ENTRE_UNO_Y_OTRO;
        atencion.mirando = true;
        atencion.hasta = segundos + atencion.dura;
        apuntar(atencion, giro, baja, Number.POSITIVE_INFINITY);
      }
    }
  } else if (atencion.mirando) descansar(atencion, segundos);
  const cambio = pasaron / CAMBIO;
  atencion.parte = atencion.mirando
    ? Math.min(atencion.parte + cambio, 1)
    : Math.max(atencion.parte - cambio, 0);
}

/** Voltea de una a mirar lo que lo asustó, aunque estuviera en otra cosa. */
export function sobresaltar(
  atencion: Atencion,
  ojos: Lugar,
  rumbo: number,
  { x, y, z }: Lugar,
  pasaron: number,
): void {
  const [dx, dz] = [x - ojos.x, z - ojos.z];
  atencion.parte = Math.min(atencion.parte + pasaron / AL_ASUSTARSE, 1);
  const giro = giroCorto(Math.atan2(dx, -dz) - rumbo);
  apuntar(atencion, giro, Math.atan2(ojos.y - y, Math.hypot(dx, dz)), Number.POSITIVE_INFINITY);
}

function apuntar(atencion: Atencion, giro: number, baja: number, tope: number): void {
  const hasta = limitar(giro, -CUELLO, CUELLO);
  const { arriba, abajo } = ARRIBA_Y_ABAJO;
  atencion.giro += limitar(hasta - atencion.giro, -tope, tope);
  atencion.baja += limitar(limitar(baja, -arriba, abajo) - atencion.baja, -tope, tope);
}

const limitar = (valor: number, minimo: number, maximo: number) =>
  Math.min(Math.max(valor, minimo), maximo);

/** De lo que haría en lo suyo a lo que pide la atención. */
export const atender = (suyo: number, aQuien = suyo, atencion?: Atencion): number =>
  suyo + (aQuien - suyo) * suavizar(atencion?.parte ?? 0);
