/** Metros por segundo. Hasta aquí alguien va caminando y no asusta más. */
const CAMINANDO = 1.8;
/** Segundos de ventaja con que ven venir a quien va rápido. */
const VENTAJA = 0.8;

/** Cuántos metros antes se espantan unas aves de quien llega rápido. */
export const prisa = (rapidez = 0, tope: number): number =>
  Math.min(Math.max(rapidez - CAMINANDO, 0) * VENTAJA, tope);
