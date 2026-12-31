import { crearProyeccion, engrosar, type Punto, type Suelo, type Via } from '@popatown/core';
import { ORIGEN } from '../origen.ts';

// Lo que comparten todas las señales pintadas en la calzada. En metros desde el parque: x al oriente, z al sur.

const { aMetros, aCoordenada } = crearProyeccion(ORIGEN);

/** Metros. La calzada va hundida: la pintura, a su mismo nivel. */
export const EN_LA_CALZADA = { superficie: 'calzada', nivel: -0.15 } as const;
/** Metros que se dejan sin pintar junto a cada bordillo. */
export const AL_BORDILLO = 0.3;
/** Metros de grueso de una raya de pare. */
export const RAYA_DE_PARE = 0.35;

/** El eje de una calle, aunque al enderezarla haya quedado en pedazos: ver `enderezarCalles`. */
export const lineaEntera = (vias: readonly Via[], id: string): Punto[] =>
  vias
    .filter((via) => via.id === id || via.id.startsWith(`${id}/`))
    .flatMap(({ trazado }, i) => trazado.slice(i === 0 ? 0 : 1).map(aMetros));

export const franja = (
  id: string,
  linea: readonly Punto[],
  ancho: number,
  resto: Partial<Suelo>,
): Suelo[] =>
  engrosar([linea], ancho, 'rectas').map((anillo) => ({
    id,
    ...EN_LA_CALZADA,
    contorno: anillo.map(aCoordenada),
    ...resto,
  }));
