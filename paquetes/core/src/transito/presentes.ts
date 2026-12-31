import { crearAzar } from '../azar/azar.ts';
import type { Punto } from '../mapa/proyeccion.ts';
import type { Parqueado } from './parqueados.ts';

/** Metros. De cualquier carro parqueado de día, a no más de esto queda uno toda la noche. */
export const SIEMPRE_CERCA = 60;
/** Metros. Tan cerca de un carro que alguien dejó o que maneja no vuelve a parquear otro. */
const LIBRE = 8;

/** Los que puede haber y a cuál le toca primero, de 0 a 1. */
export interface Parqueo {
  readonly todos: readonly Parqueado[];
  readonly turnos: ReadonlyMap<number, number>;
}

/**
 * Le da a cada uno su turno: con menos vehículos se quedan los de turno más bajo. Unos cuantos, repartidos por
 * toda la ciudad, no se van nunca: así siempre hay a cuál subirse.
 */
export function turnarParqueados(todos: readonly Parqueado[], semilla: number): Parqueo {
  const enOrden = todos
    .map((carro) => ({ carro, turno: crearAzar(semilla, 'se queda', `${carro.id}`)() }))
    .sort((a, b) => a.turno - b.turno);
  const fijos: Parqueado[] = [];
  const turnos = new Map<number, number>();
  for (const { carro, turno } of enOrden) {
    const sobra = fijos.some((otro) => distancia(otro, carro) < SIEMPRE_CERCA);
    if (!sobra) fijos.push(carro);
    turnos.set(carro.id, sobra ? turno : -1);
  }
  return { todos, turnos };
}

/**
 * Los que quedan parqueados con esa parte. Llegan y se van solo donde nadie los ve. El que alguien movió no se
 * vuelve a tocar: ni se va ni aparece otro igual en su puesto. Si nada cambia devuelve la misma lista.
 */
export function ajustarParqueados(
  { todos, turnos }: Parqueo,
  estan: readonly Parqueado[],
  parte: number,
  /** El que maneja quien juega. */
  propio?: Punto & { readonly id: number },
  seVe: (carro: Parqueado) => boolean = () => false,
): readonly Parqueado[] {
  const suyos = estan.filter(({ movido }) => movido);
  const usados = new Set([...suyos, ...(propio ? [propio] : [])].map(({ id }) => id));
  const quietos = new Set(estan.filter(({ movido }) => !movido).map(({ id }) => id));
  const estorba = (carro: Punto) =>
    [...suyos, ...(propio ? [propio] : [])].some((otro) => distancia(otro, carro) < LIBRE);
  let cambio = false;
  const nuevos = todos.filter((carro) => {
    if (usados.has(carro.id)) return false;
    const estaba = quietos.has(carro.id);
    const debe = (turnos.get(carro.id) ?? 0) < parte;
    if (debe === estaba || seVe(carro) || (debe && estorba(carro))) return estaba;
    cambio = true;
    return debe;
  });
  return cambio ? [...nuevos, ...suyos] : estan;
}

const distancia = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.z - b.z);
