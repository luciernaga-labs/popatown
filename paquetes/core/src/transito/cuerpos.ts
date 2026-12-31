import { type Carro, pasosEntre, type Vehiculos } from './carro.ts';
import { vaPorLaIzquierda } from './filas.ts';
import type { Red } from './red.ts';

/** Un carro sobre un tramo, en metros desde el inicio del tramo. */
export interface Cuerpo {
  readonly id: number;
  readonly centro: number;
  readonly trasera: number;
  readonly marcha: number;
  /** Si en ese tramo va por la izquierda. */
  readonly adelanta: boolean;
}

/** Qué carros pisan cada tramo. Uno que dobla pisa dos: su cola todavía estorba en el primero. */
export type Cuerpos = Map<number, Cuerpo[]>;

/** Metros. Hasta dónde mira hacia adelante quien maneja. */
export const VISTA = 40;
/** Metros por segundo al cuadrado: con esto se frena sin afán. */
export const FRENADO_SUAVE = 3.25;
/** Metros entre dos carros detenidos. La curva de una esquina acorta el camino: con 1,5 se alcanzaban a tocar. */
export const HUECO = 2.5;

/** Metros que la cola de quien dobla sigue asomada en la calle que deja: quien viene detrás todavía no pasa. */
const COLA_ASOMADA = 1.5;

export function ubicarCuerpos(red: Red, vehiculos: Vehiculos, carros: readonly Carro[]): Cuerpos {
  const cuerpos: Cuerpos = new Map();
  for (const carro of carros) if (carro.espera <= 0) anotar(red, vehiculos, cuerpos, carro);
  return cuerpos;
}

export function anotar(red: Red, vehiculos: Vehiculos, cuerpos: Cuerpos, carro: Carro): void {
  const { id, vehiculo, ruta, avance, marcha } = carro;
  const { largo = 0, adelanta = false } = vehiculos[vehiculo] ?? {};
  const medio = largo / 2;
  for (const { tramo, indice, inicio } of pasosEntre(
    red,
    ruta,
    avance - medio - COLA_ASOMADA,
    avance + medio,
  )) {
    const centro = avance - inicio;
    const cuerpo = {
      id,
      centro,
      trasera: centro - medio,
      marcha,
      adelanta: vaPorLaIzquierda(red, ruta, indice, adelanta),
    };
    const lista = cuerpos.get(tramo);
    if (lista) lista.push(cuerpo);
    else cuerpos.set(tramo, [cuerpo]);
  }
}

/** Los que ocupan el mismo carril en un tramo. Donde no caben dos en fila, son todos. */
export function enSuCarril(
  red: Red,
  cuerpos: Cuerpos,
  tramo: number,
  adelanta: boolean,
): readonly Cuerpo[] {
  const todos = cuerpos.get(tramo) ?? [];
  const { carril, alAdelantar } = red.tramos[tramo] ?? {};
  return carril === alAdelantar ? todos : todos.filter((otro) => otro.adelanta === adelanta);
}

/** El que va adelante: dónde empieza, en metros de la ruta, y a cuánto va. */
export interface DeAdelante {
  readonly trasera: number;
  readonly marcha: number;
}

/** El carro más cercano que va adelante por el mismo carril. */
export function elDeAdelante(
  red: Red,
  { id, ruta, avance }: Carro,
  adelanta: boolean,
  cuerpos: Cuerpos,
): DeAdelante | undefined {
  for (const { tramo, indice, inicio } of pasosEntre(red, ruta, avance, avance + VISTA)) {
    let primero: DeAdelante | undefined;
    const izquierda = vaPorLaIzquierda(red, ruta, indice, adelanta);
    for (const { id: otro, centro, trasera, marcha } of enSuCarril(
      red,
      cuerpos,
      tramo,
      izquierda,
    )) {
      if (otro === id || inicio + centro <= avance) continue;
      if (!primero || inicio + trasera < primero.trasera) {
        primero = { trasera: inicio + trasera, marcha };
      }
    }
    if (primero) return primero;
  }
  return undefined;
}
