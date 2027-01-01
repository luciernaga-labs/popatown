import type { Punto } from '../mapa/proyeccion.ts';
import { parteEn } from './nivel.ts';
import type { Relieve } from './relieve.ts';
import type { ParteDeSuelo } from './repartir.ts';

/** Parte de la velocidad que deja cada piso. En la calzada y el andén, toda. */
const RITMOS: Partial<Record<ParteDeSuelo['superficie'], number>> = {
  piedra: 0.85,
  tierra: 0.75,
  pasto: 0.65,
  base: 0.65,
};

/** Lo que siente una llanta en cada punto. */
export const crearFirme = ({ partes, alturaEn }: Pick<Relieve, 'partes' | 'alturaEn'>) => ({
  alturaEn,
  ritmoEn: (punto: Punto) => RITMOS[parteEn(partes, punto)?.superficie ?? 'base'] ?? 1,
});
