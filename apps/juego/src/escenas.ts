/** Una imagen de la carga. Están en `public/carga`, una parada y otra acostada, y salen del mismo juego. */
export interface EscenaDeCarga {
  readonly archivo: string;
  readonly lugar: string;
  readonly donde: string;
  /** El del cielo de la imagen: se ve mientras llega, o si no llega. */
  readonly color: string;
  readonly consejo: { readonly teclas: string; readonly dedos: string };
}

export const ESCENAS: readonly EscenaDeCarga[] = [
  {
    archivo: 'catedral',
    lugar: 'La Catedral',
    donde: 'Parque Caldas',
    color: '#39435f',
    consejo: {
      teclas: 'Con Shift corres, y con V cambias la vista.',
      dedos: 'Dos toques a la derecha cambian la vista.',
    },
  },
  {
    archivo: 'reloj',
    lugar: 'Torre del Reloj',
    donde: 'Parque Caldas',
    color: '#171f4a',
    consejo: {
      teclas: 'Con M quitas y pones el sonido.',
      dedos: 'Lleva el pulgar izquierdo hasta el borde para correr.',
    },
  },
  {
    archivo: 'puente',
    lugar: 'Puente del Humilladero',
    donde: 'Sobre el río Molino',
    color: '#414c60',
    consejo: {
      teclas: 'Junto a un monopatín, oprime E para subirte.',
      dedos: 'Toca un monopatín para subirte.',
    },
  },
  {
    archivo: 'calle',
    lugar: 'Calle 4',
    donde: 'Entre las carreras 5 y 6',
    color: '#5d4a50',
    consejo: {
      teclas: 'Junto a una moto quieta, oprime E para subirte.',
      dedos: 'Toca una moto quieta para subirte.',
    },
  },
];

/** Cualquiera, menos la de la visita anterior. `azar` va de 0 a 1, sin llegar a 1. */
export function escogerEscena<Una extends Pick<EscenaDeCarga, 'archivo'>>(
  escenas: readonly Una[],
  anterior: unknown,
  azar: number,
): Una | undefined {
  const otras = escenas.filter(({ archivo }) => archivo !== anterior);
  return otras[Math.floor(azar * otras.length)];
}
