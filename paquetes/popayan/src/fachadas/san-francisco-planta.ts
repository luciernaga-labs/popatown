import type { Coordenada } from '@popatown/core';
import { sobreLaCalle } from './piezas.ts';

// Medidas que comparten las partes de San Francisco. La planta es la de OpenStreetMap; cómo se reparte por dentro
// es estimado.

const ESQUINA: Coordenada = [-76.6085958, 2.4431946];
const alNorte = sobreLaCalle(ESQUINA, [-76.6085248, 2.4434036]);
/** Metros hacia el norte por el frente, desde la calle 4, y metros hacia el occidente desde el frente. */
export const enSanFrancisco = (norte: number, hondo: number): Coordenada => alNorte(norte, -hondo);

export const lote = (puntos: readonly (readonly [norte: number, hondo: number])[]): Coordenada[] =>
  puntos.map(([norte, hondo]) => enSanFrancisco(norte, hondo));

export const rectangulo = (
  [sur, norte]: readonly [number, number],
  [frente, fondo]: readonly [number, number],
): Coordenada[] =>
  lote([
    [sur, frente],
    [norte, frente],
    [norte, fondo],
    [sur, fondo],
  ]);

/** El eje de la puerta grande. Los puntos del frente se miden desde ahí. */
export const EJE = 9.7;
/** Medio ancho del frente de la iglesia, sin la torre. */
export const MEDIO_FRENTE = 9.7;
/** Medio ancho de la nave alta. */
export const MEDIA_NAVE = 4.8;
/** Hasta dónde se ve la torre: después sigue la casa del despacho parroquial. */
export const FIN_DE_LA_TORRE = 24.5;
export const LADO_DE_LA_TORRE = FIN_DE_LA_TORRE - MEDIO_FRENTE * 2;
/** Grueso del muro de piedra del frente, que asoma en la esquina de la calle 4. */
export const GRUESO = 0.9;
export const FONDO_DEL_REMATE = 1.8;
/** Donde termina la capilla de la calle 4, y donde termina el ábside. */
export const FIN_DE_LA_CAPILLA = 56.5;
/** Donde empieza. */
export const CAPILLA = 49.6;
export const FIN = 61.13;

/** Lo que sube el muro bajo, con su cornisa. */
export const ALTO_BAJO = 8.1;
export const ALTO_DE_LA_NAVE = 13;

/**
 * Los puntos que toca otra casa van iguales a los del mapa. En la esquina del occidente, el mapa trae un rectángulo:
 * en las fotos se ve la capilla, y detrás el ábside de ocho lados.
 */
export const CONTORNO: readonly Coordenada[] = [
  [-76.6090825, 2.44347],
  [-76.6090197, 2.4436557],
  [-76.6089815, 2.4436428],
  [-76.6089141, 2.4436198],
  [-76.6087857, 2.4435764],
  [-76.6086084, 2.4435161],
  [-76.6084992, 2.4434791],
  [-76.6085248, 2.4434036],
  ESQUINA,
  ...lote([
    [0, FIN_DE_LA_CAPILLA],
    [EJE - MEDIA_NAVE, FIN_DE_LA_CAPILLA],
    [EJE - MEDIA_NAVE, FIN - MEDIA_NAVE + MEDIA_NAVE * Math.tan(Math.PI / 8)],
    [EJE - MEDIA_NAVE * Math.tan(Math.PI / 8), FIN],
  ]),
];

export const CREMA = 0xf1ebd0;
/** La pared larga de la calle 4 es más pálida que sus pilastras, la capilla y el ábside. */
export const CREMA_PALIDA = 0xe9e6d5;
export const AMARILLA = 0xf0e1b1;
export const CREMA_CLARA = 0xf7f3e2;
export const PIEDRA = 0xa39f96;
export const PIEDRA_CLARA = 0xb7b2a7;
export const PIEDRA_GRIS = 0x8e8980;
export const PIEDRA_OSCURA = 0x6a645b;
/** La de los pináculos y el borde de las cornisas, negra de lluvia. */
export const NEGRUZCA = 0x47433f;
export const HOJA = 0x57352a;
export const HUECO = 0x24201e;
export const VIDRIO = 0x3d444c;
/** Hasta donde sube la piedra al pie de la calle 4. */
export const ALTO_DEL_ZOCALO = 1.3;
export const TEJA = 0x6f5143;
