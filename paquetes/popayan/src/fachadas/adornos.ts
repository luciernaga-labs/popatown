import type { Detalle, Medida, Pieza } from '@popatown/core';

const NEGRO = 0x1d1d1f;
/** De día el vidrio se ve casi tan oscuro como el marco. */
const VIDRIO = 0x55544d;
const BLANCO = 0xf2f1f0;

/** Farol negro de caja sobre un brazo corto. `base` es la de la caja. Medidas estimadas. */
export function faroles(en: readonly number[], base: number, alto = 0.6): Detalle {
  const torno = (perfil: readonly (readonly [number, number])[], color: number): Pieza => ({
    forma: 'torno',
    pie: [0, 0, 0],
    perfil: perfil.map(([radio, y]) => [radio * alto, y * alto] as const),
    lados: 4,
    color,
  });
  return {
    tipo: 'adorno',
    en,
    base,
    separacion: alto * 0.45,
    piezas: [
      torno(
        [
          [0, 0],
          [0.22, 0.08],
        ],
        NEGRO,
      ),
      torno(
        [
          [0.22, 0.08],
          [0.34, 0.65],
        ],
        VIDRIO,
      ),
      torno(
        [
          [0.42, 0.65],
          [0.08, 0.92],
          [0, 1],
        ],
        NEGRO,
      ),
      {
        forma: 'tubo',
        puntos: [
          [[0, alto * 0.95, alto * -0.45], 0.03],
          [[0, alto * 0.95, 0], 0.03],
        ],
        lados: 3,
        color: NEGRO,
      },
    ],
  };
}

/**
 * Figura de túnica con los brazos recogidos, de 2,4 m. En la foto no se distingue qué santos son:
 * la forma es genérica y estimada.
 */
export function estatuas(en: readonly number[], base: number, separacion: number): Detalle {
  const brazo = (lado: 1 | -1): Pieza => ({
    forma: 'tubo',
    puntos: [
      [[lado * 0.27, 1.85, 0], 0.11],
      [[lado * 0.36, 1.45, 0.08], 0.11],
      [[lado * 0.08, 1.45, 0.3], 0.07],
    ] satisfies (readonly [Medida, number])[],
    lados: 4,
    color: BLANCO,
  });
  return {
    tipo: 'adorno',
    en,
    base,
    separacion,
    piezas: [
      { forma: 'caja', centro: [0, 0.1, 0], medidas: [0.8, 0.2, 0.7], color: BLANCO },
      {
        forma: 'torno',
        pie: [0, 0.2, 0],
        perfil: [
          [0.36, 0],
          [0.27, 0.9],
          [0.32, 1.55],
          [0.09, 1.72],
          [0.09, 1.8],
          [0.14, 1.95],
          [0.11, 2.12],
          [0, 2.2],
        ],
        lados: 8,
        color: BLANCO,
      },
      brazo(1),
      brazo(-1),
    ],
  };
}

/** Escudo en relieve sobre el muro, sin talla. `ancho` y `alto` son los de afuera. */
export function escudos(
  en: readonly number[],
  base: number,
  ancho: number,
  alto: number,
  color: number,
): Detalle {
  const mitad = ancho / 2;
  return {
    tipo: 'silueta',
    en,
    base,
    puntos: [
      [0, 0],
      [-mitad * 0.7, alto * 0.2],
      [-mitad, alto * 0.5],
      [-mitad, alto],
      [mitad, alto],
      [mitad, alto * 0.5],
      [mitad * 0.7, alto * 0.2],
    ],
    vuelo: 0.12,
    fondo: 0,
    color,
  };
}
