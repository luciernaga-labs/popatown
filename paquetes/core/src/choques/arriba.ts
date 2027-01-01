import type { Punto } from '../mapa/proyeccion.ts';
import type { Relieve } from '../suelo/relieve.ts';
import { type Choques, crearChoques } from './choques.ts';
import { SUBIDA_MAXIMA } from './reunir.ts';

/** Lo que rodea a quien va por encima de un puente. */
export interface Arriba {
  /** Solo las barandas: lo de abajo no estorba. */
  readonly choques: Choques;
  /**
   * Si en ese punto va por el puente. A un puente se sube por donde está a ras; quien ya iba encima sigue
   * encima hasta salir, y quien va por debajo sigue debajo.
   */
  quedaArriba(en: Punto, iba: boolean): boolean;
}

/** Los de algo largo que entra o sale de un puente: cada parte choca con lo que tiene a su altura. */
export function aLasDosAlturas(arriba: Arriba, abajo: Choques): Choques {
  const enPuente = (en: Punto) => arriba.quedaArriba(en, true);
  return {
    mover: (desde, hacia, radio, otros) =>
      enPuente(desde)
        ? arriba.choques.mover(desde, hacia, radio)
        : abajo.mover(desde, hacia, radio, otros),
    cabe: (en, radio, otros) =>
      enPuente(en) ? arriba.choques.cabe(en, radio) : abajo.cabe(en, radio, otros),
    alcance: (desde, hacia, radio) =>
      (enPuente(desde) ? arriba.choques : abajo).alcance(desde, hacia, radio),
  };
}

export function crearArriba({
  puentes,
  alturaEn,
}: Pick<Relieve, 'puentes' | 'alturaEn'>): Arriba | undefined {
  if (puentes.length === 0) return undefined;
  return {
    choques: crearChoques({ muros: puentes.flatMap(({ barandas }) => barandas), postes: [] }),
    quedaArriba(en, iba) {
      const altura = puentes.map((puente) => puente.alturaEn(en)).find((una) => una !== undefined);
      if (altura === undefined) return false;
      return iba || altura - alturaEn(en) <= SUBIDA_MAXIMA;
    },
  };
}
