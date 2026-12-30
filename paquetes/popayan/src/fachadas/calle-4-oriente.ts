import type { Detalle, Fachada } from '@popatown/core';
import { frenteDe } from '../oriente.ts';
import { canal } from './calle-4.ts';
import { casona } from './casona.ts';
import type { Receta } from './receta.ts';

// Lo que comparten las cuadras de la calle 4 de la carrera 3 a la 1 Este. OpenStreetMap no tiene sus casas: su
// contorno sale de `filas` en `oriente.ts`.

/** Alturas del alero. Estimadas: en las fotos una casa baja mide 1,6 veces su puerta. */
export const UN_PISO = 4.5;
export const DOS_PISOS = 7.2;

const MURO = 0xf3f1ec;
export const OCRE = 0xb08d5c;
export const NARANJA = 0xa9754a;
export const PIEDRA_GRIS = 0x8d8578;

/** Pasa metros desde la primera esquina de la cuadra, como se midieron, a metros desde el centro del frente. */
type Puestos = (...metros: readonly number[]) => readonly number[];

interface Vecina {
  readonly fila: string;
  readonly numero: number;
  readonly altura?: number;
  /** Si falta, de teja. */
  readonly techo?: 'teja' | 'plano';
  readonly colores?: Fachada['colores'];
  /** Si falta, el canal no se ve en las fotos o no lo hay. */
  readonly canal?: number;
  readonly detalles: (en: Puestos) => readonly Detalle[];
}

export function vecina({
  fila,
  numero,
  altura = UN_PISO,
  techo = 'teja',
  colores,
  canal: color,
  detalles,
}: Vecina): readonly [id: string, receta: Receta] {
  const [desde, hasta] = frenteDe(fila, numero);
  const alNorte = fila.includes('-norte-');
  // Quien mira al norte tiene el oriente a la derecha; quien mira al sur, a la izquierda.
  const lado = alNorte ? 1 : -1;
  const en: Puestos = (...metros) => metros.map((m) => (m - (desde + hasta) / 2) * lado);
  const todos = [
    ...detalles(en),
    ...(color === undefined ? [] : [canal(hasta - desde, altura, color)]),
  ];
  const receta = casona(
    altura,
    { muro: MURO, ...colores },
    alNorte ? { sur: todos } : { norte: todos },
  );
  return [`estimada-${fila}-${numero}`, { ...receta, fachada: { ...receta.fachada, techo } }];
}

/** La franja pintada o de piedra al pie del muro. */
export const zocalo = (color: number, alto = 0.9): Detalle => ({
  tipo: 'relieve',
  base: 0,
  alto,
  vuelo: 0.05,
  color,
});
