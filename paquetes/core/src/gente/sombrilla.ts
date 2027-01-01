import { crearAzar } from '../azar/azar.ts';
import type { Postura } from './andar.ts';
import { alzarMano, delHombro } from './mano.ts';
import type { Caminante } from './persona.ts';
import type { Ocupante } from './sitio.ts';

export interface Sombrilla {
  /** Con cuánta lluvia la abre, de 0 a 1. */
  readonly desde: number;
  readonly color: number;
}

/** Qué parte de quienes caminan lleva una. Los demás se mojan. Es estimado. */
const LLEVAN = 0.6;
/** Con la primera llovizna la abren unos, y los demás esperan a que apriete. */
const ESPERAN = 0.3;
/** Cuánta lluvia más hace falta para que quede abierta del todo: así no aparece de golpe. */
const SE_ABRE = 0.06;
/** La mayoría son negras o azules oscuras. */
const COLORES = [0x24262b, 0x24262b, 0x24262b, 0x2b3a5c, 0x2b3a5c, 0x8c2f36, 0x3e6b57, 0xc9b24a];

/** La que lleva alguien, si lleva. Quien empuja un carrito tiene las dos manos ocupadas. */
export function llevaSombrilla(
  persona: Caminante | Ocupante,
  semilla: number,
): Sombrilla | undefined {
  if (!('velocidad' in persona) || persona.empuja !== undefined) return undefined;
  const azar = crearAzar(semilla, 'sombrilla', persona.id);
  if (azar() >= LLEVAN) return undefined;
  const desde = 0.02 + azar() * ESPERAN;
  return { desde, color: COLORES[Math.floor(azar() * COLORES.length)] ?? 0x24262b };
}

/** De 0, cerrada y sin dibujarse, a 1. */
export const cuantoAbre = ({ desde }: Sombrilla, lluvia: number): number =>
  Math.min(Math.max((lluvia - desde) / SE_ABRE, 0), 1);

/** Dónde va la mano desde el hombro derecho, en partes de la altura. */
const MANO = { adelante: 0.19, abajo: 0.1, adentro: 0.05 };

/** Sube la mano derecha para sostenerla, y dice dónde queda. El mango sale de la mano, derecho hacia arriba. */
export const sostener = (postura: Postura, altura: number, abre: number) =>
  alzarMano(postura, altura, abre, delHombro(postura, altura, MANO));
