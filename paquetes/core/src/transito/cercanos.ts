import { crearAzar } from '../azar/azar.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { Circulacion } from './avanzar.ts';
import { type Carro, dondeVa, largoDe, type Pose } from './carro.ts';
import type { Calles } from './esquivar.ts';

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
}

/** Cuántos se dibujan. */
export const CUPO = 20;
/** Metros. */
const ALCANCE = 250;
const BORDE = 10;

/**
 * Los carros más cercanos a un punto, del más cerca al más lejos. `parte` dice cuánto va del estado
 * anterior al nuevo, de 0 a 1. Aparecen y se van encogiendo: si no, saltarían a la vista.
 */
export function carrosCercanos(
  antes: Circulacion,
  ahora: Circulacion,
  parte: number,
  { red }: Pick<Calles, 'red'>,
  centro: Punto,
): Visible[] {
  const todos = ahora.carros
    .flatMap((carro, i) => {
      if (carro.espera > 0) return [];
      const avance = entre(antes.carros[i], carro, parte);
      const pose = dondeVa(red, carro.ruta, avance);
      const lejos = Math.hypot(pose.x - centro.x, pose.z - centro.z);
      if (lejos >= ALCANCE) return [];
      const alBorde = Math.min(avance, largoDe(red, carro.ruta) - avance);
      const { id, viaje, vehiculo } = carro;
      return [{ ...pose, id, viaje, vehiculo, lejos, alBorde }];
    })
    .toSorted((a, b) => a.lejos - b.lejos);
  const limite = todos[CUPO]?.lejos ?? ALCANCE;
  return todos.slice(0, CUPO).flatMap(({ alBorde, ...carro }) => {
    const escala = Math.min(1, (limite - carro.lejos) / BORDE, alBorde / BORDE);
    return escala > 0 ? [{ ...carro, escala }] : [];
  });
}

/** Al volver a entrar al mapa no viaja desde donde salió. */
const entre = (antes: Carro | undefined, { viaje, avance }: Carro, parte: number) =>
  antes?.viaje === viaje && antes.espera <= 0
    ? antes.avance + (avance - antes.avance) * parte
    : avance;

/** De qué color va: el mismo durante todo el viaje, y otro cuando vuelve a entrar. */
export const pinturaDe = (
  { semilla }: Circulacion,
  { id, viaje }: Pick<Visible, 'id' | 'viaje'>,
  pinturas: readonly number[],
) => pinturas[Math.floor(crearAzar(semilla, 'pintura', `${id}-${viaje}`)() * pinturas.length)] ?? 0;
