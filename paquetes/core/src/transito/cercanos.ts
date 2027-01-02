import { crearAzar } from '../azar/azar.ts';
import { giroCorto } from '../mapa/medir.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { Circulacion } from './avanzar.ts';
import type { Calles } from './calles.ts';
import { type Carro, dondeVa, largoDe, type Pose } from './carro.ts';
import { ALCANCE } from './reparto.ts';

/** Un carro que se dibuja. */
export interface Visible extends Pose {
  readonly id: number;
  readonly viaje: number;
  /** Clave en `Ciudad.vehiculos`. */
  readonly vehiculo: string;
  /** De 0 a 1: encoge al llegar al borde de lo que se dibuja. */
  readonly escala: number;
  /** Metros al centro de lo que se mira. */
  readonly lejos: number;
  readonly ruta: readonly number[];
  /** Metros de la ruta que lleva, y metros por segundo. */
  readonly avance: number;
  readonly marcha: number;
}

/**
 * Cuántos llevan todo el detalle, entre los que andan y los parqueados, y desde qué distancia en metros.
 * Quien ya lo lleva lo suelta un poco más lejos: si no, en el borde cambiaría a cada paso.
 */
export const DETALLE = { cupo: 10, entra: 28, sale: 34, ventaja: 4 };

/** Metros en que un carro crece al entrar a lo que se dibuja, y encoge al salir del mapa. */
export const BORDE = 20;

/**
 * Los carros que se dibujan, del más cerca al más lejos. `parte` dice cuánto va del estado anterior al
 * nuevo, de 0 a 1. Aparecen y se van encogiendo: si no, saltarían a la vista.
 */
export function carrosCercanos(
  antes: Circulacion,
  ahora: Circulacion,
  parte: number,
  { red, vehiculos }: Calles,
  centro: Punto,
): Visible[] {
  const { entradas } = red;
  return ahora.carros
    .flatMap((carro, i) => {
      if (carro.espera > 0) return [];
      const { id, viaje, vehiculo, ruta } = carro;
      const avance = entre(antes.carros[i], carro, parte);
      const pose = dondeVa(red, ruta, avance, vehiculos[vehiculo]?.adelanta);
      const lejos = Math.hypot(pose.x - centro.x, pose.z - centro.z);
      const entrando = entradas.includes(ruta[0] ?? -1) ? avance : BORDE;
      const alBorde = Math.min(ALCANCE - lejos, entrando, largoDe(red, ruta) - avance);
      if (alBorde <= 0) return [];
      const suya = antes.carros[i];
      const marcha =
        suya?.viaje === viaje ? suya.marcha + (carro.marcha - suya.marcha) * parte : carro.marcha;
      const escala = Math.min(1, alBorde / BORDE);
      return [{ ...pose, id, viaje, vehiculo, lejos, escala, ruta, avance, marcha }];
    })
    .toSorted((a, b) => a.lejos - b.lejos);
}

/** Al volver a entrar al mapa no viaja desde donde salió. */
const entre = (antes: Carro | undefined, { viaje, avance }: Carro, parte: number) =>
  antes?.viaje === viaje && antes.espera <= 0
    ? antes.avance + (avance - antes.avance) * parte
    : avance;

/** Metros antes y después de un carro en que se mide la curva por la que va. */
const PARA_LA_CURVA = 1.2;

/** Cuánto tuercen las llantas para seguir la calle por ahí. En radianes, positivo a la derecha. */
export function timonDe(
  { red, vehiculos }: Calles,
  { ruta, avance, vehiculo }: Pick<Visible, 'ruta' | 'avance' | 'vehiculo'>,
  entreEjes: number,
): number {
  const [antes = 0, despues = 0] = [-PARA_LA_CURVA, PARA_LA_CURVA].map(
    (metros) => dondeVa(red, ruta, avance + metros, vehiculos[vehiculo]?.adelanta).rumbo,
  );
  const gira = giroCorto(despues - antes);
  return Math.atan((entreEjes * gira) / (2 * PARA_LA_CURVA));
}

/** Metros antes de la esquina en que se prende la direccional, y radianes desde los que ya es doblar. */
const AVISA = 14;
const ES_DOBLAR = 0.6;

/** Hacia dónde va a doblar: 1 es a la derecha, -1 a la izquierda y 0 si sigue derecho. */
export function doblaHacia(
  { red, vehiculos }: Calles,
  { ruta, avance, vehiculo, rumbo }: Pick<Visible, 'ruta' | 'avance' | 'vehiculo' | 'rumbo'>,
): number {
  const hasta = Math.min(avance + AVISA, largoDe(red, ruta) - 0.1);
  const luego = dondeVa(red, ruta, hasta, vehiculos[vehiculo]?.adelanta).rumbo;
  const gira = giroCorto(luego - rumbo);
  return Math.abs(gira) > ES_DOBLAR ? Math.sign(gira) : 0;
}

/** Uno que podría llevar todo el detalle. */
export interface Candidato {
  readonly quien: string;
  /** Metros a quien mira. */
  readonly lejos: number;
}

/** A quiénes les toca todo el detalle. `antes` son los que ya lo llevaban. */
export function repartirDetalle(
  candidatos: readonly Candidato[],
  antes: ReadonlySet<string>,
): ReadonlySet<string> {
  const { cupo, entra, sale, ventaja } = DETALLE;
  return new Set(
    candidatos
      .filter(({ quien, lejos }) => lejos < (antes.has(quien) ? sale : entra))
      .map(({ quien, lejos }) => ({ quien, turno: lejos - (antes.has(quien) ? ventaja : 0) }))
      .toSorted((a, b) => a.turno - b.turno)
      .slice(0, cupo)
      .map(({ quien }) => quien),
  );
}

/** De qué color va: el mismo durante todo el viaje, y otro cuando vuelve a entrar. */
export const pinturaDe = (
  { semilla }: Circulacion,
  { id, viaje }: Pick<Visible, 'id' | 'viaje'>,
  pinturas: readonly number[],
) => pinturas[Math.floor(crearAzar(semilla, 'pintura', `${id}-${viaje}`)() * pinturas.length)] ?? 0;
