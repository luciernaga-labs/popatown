import { desdeElVehiculo, sacarDelBulto, type VehiculoCerca } from '../mapa/bulto.ts';
import type { Punto } from '../mapa/proyeccion.ts';

/**
 * Cuánto se ha quitado alguien y hace cuánto se asustó. Se cambia ahí mismo, sin crear nada: se calcula en cada
 * cuadro.
 */
export interface Susto {
  /** Metros que va corrido de donde iría. */
  x: number;
  z: number;
  /** El segundo en que se asustó por última vez. */
  desde: number;
}

/** Metros entre el costado del vehículo y el centro de quien se quita. */
const ESPACIO = 0.55;
/** Metros a los que ya no cabe duda de que lo tocaría: de ahí sale de una. */
const ENCIMA = 0.3;
/** Metros delante de la trompa, y segundos de ventaja con que lo ven venir. */
const AL_FRENTE = 0.6;
const LO_VEN_VENIR = 1.1;
/** Cuántas veces más allá todavía se corren un poco, para no montarse en los que se quitan. */
const SE_APRIETAN = 1.6;
/** Metros por segundo al quitarse y al volver a lo suyo. */
const SE_QUITA = 2.8;
const VUELVE = 1.1;
/** Metros por segundo. Más lento no asusta: solo se corren. */
const ASUSTA = 2.5;
/** Segundos antes de volver a asustarse, los del salto y los que se queda mirando. */
const SE_REPONE = 4;
const SALTO = 0.36;
const MIRA = 1.5;
/** Metros. */
const ALTO_DEL_SALTO = 0.13;

export const crearSusto = (): Susto => ({ x: 0, z: 0, desde: Number.NEGATIVE_INFINITY });

export const estaCorrido = ({ x, z }: Susto) => x !== 0 || z !== 0;
export const sigueMirando = ({ desde }: Susto, segundos: number) => segundos - desde < MIRA;

/** Metros que sus pies van del piso. */
export function saltar({ desde }: Susto, segundos: number): number {
  const parte = (segundos - desde) / SALTO;
  return parte > 0 && parte < 1 ? 4 * ALTO_DEL_SALTO * parte * (1 - parte) : 0;
}

/** Dónde queda alguien frente al vehículo, y si está en su camino. */
function mirarVenir(vehiculo: VehiculoCerca, en: Punto) {
  const { largo, ancho, velocidad, curva } = vehiculo;
  const { adelante, derecha } = desdeElVehiculo(vehiculo, curva, en);
  const sentido = velocidad < 0 ? -1 : 1;
  const llega = largo / 2 + AL_FRENTE + Math.abs(velocidad) * LO_VEN_VENIR;
  const viene = adelante * sentido < llega && adelante * sentido > -(largo / 2 + AL_FRENTE);
  return { derecha, viene, medio: ancho / 2 + ESPACIO };
}

/** Si el vehículo le viene encima y rápido. */
export function seLeViene(vehiculo: VehiculoCerca, en: Punto): boolean {
  if (Math.abs(vehiculo.velocidad) < ASUSTA) return false;
  const { derecha, viene, medio } = mirarVenir(vehiculo, en);
  return viene && Math.abs(derecha) <= medio;
}

/** Lo asusta si el vehículo le viene rápido. Dice si se asustó en este momento. */
export function asustar(
  susto: Susto,
  en: Punto,
  vehiculo: VehiculoCerca,
  segundos: number,
): boolean {
  if (segundos - susto.desde < SE_REPONE || !seLeViene(vehiculo, en)) return false;
  susto.desde = segundos;
  return true;
}

/**
 * Corre a alguien para dejar pasar el vehículo, y lo devuelve a lo suyo cuando pasó. `va` es por donde iría. Nunca lo
 * deja donde no cabe: si no hay para dónde, se queda y es el vehículo el que frena.
 */
export function quitarse(
  susto: Susto,
  va: Punto,
  vehiculo: VehiculoCerca | undefined,
  pasaron: number,
  /** Si cabe ahí. Con `sinBajar`, sin bajarse a la calle. */
  cabe: (en: Punto, sinBajar: boolean) => boolean,
): void {
  const ahora = { x: va.x + susto.x, z: va.z + susto.z };
  const meta = vehiculo && buscarLado(susto, va, ahora, vehiculo, cabe);
  const { x, z } = meta ?? { x: 0, z: 0 };
  const [dx, dz] = [x - susto.x, z - susto.z];
  const falta = Math.hypot(dx, dz);
  const parte = Math.min(((meta ? SE_QUITA : VUELVE) * pasaron) / Math.max(falta, 1e-6), 1);
  susto.x += dx * parte;
  susto.z += dz * parte;
  // Sigue caminando mientras tanto: por donde va ahora puede haber un muro.
  for (let vez = 0; vez < 4 && estaCorrido(susto); vez++) {
    if (cabe({ x: va.x + susto.x, z: va.z + susto.z }, false)) break;
    const queda = vez < 3 ? 0.6 : 0;
    susto.x *= queda;
    susto.z *= queda;
  }
  if (!vehiculo) return;
  const en = { x: va.x + susto.x, z: va.z + susto.z };
  const afuera = sacarDelBulto(en, vehiculo, ENCIMA);
  if (afuera === en || !cabe(afuera, false)) return;
  susto.x = afuera.x - va.x;
  susto.z = afuera.z - va.z;
}

/** Cuánto correrse, hacia el lado en que ya está. Falta si no estorba. */
function buscarLado(
  susto: Susto,
  va: Punto,
  ahora: Punto,
  vehiculo: VehiculoCerca,
  cabe: (en: Punto, sinBajar: boolean) => boolean,
): Punto | undefined {
  const { derecha, viene, medio } = mirarVenir(vehiculo, va);
  const borde = medio * SE_APRIETAN;
  if (!viene || Math.abs(derecha) >= borde) return undefined;
  const esta = mirarVenir(vehiculo, ahora).derecha;
  const suyo = (Math.abs(esta) > 0.05 ? esta : derecha) < 0 ? -1 : 1;
  const [cos, sen] = [Math.cos(vehiculo.rumbo), Math.sin(vehiculo.rumbo)];
  for (const sinBajar of [true, false]) {
    for (const lado of [suyo, -suyo]) {
      const lejos = Math.max(derecha * lado, 0) / borde;
      const mueve = lado * (medio + (borde - medio) * lejos) - derecha;
      const meta = { x: cos * mueve, z: sen * mueve };
      if (cabe({ x: va.x + meta.x, z: va.z + meta.z }, sinBajar)) return meta;
    }
  }
  return cabe(ahora, false) ? { x: susto.x, z: susto.z } : undefined;
}
