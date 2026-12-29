// Las medidas de una reja de óvalos. Van aquí porque las usan quien la dibuja y quien revisa la receta.

/** Metros. `cada` es lo que hay entre los centros de dos aros. */
export const OVALO = { radio: 0.11, barra: 0.028, cada: 0.3 };
/** Alto en metros del pasamanos de hierro. */
export const PASAMANOS = 0.06;

export const cuantosOvalos = (ancho: number) => Math.max(1, Math.round(ancho / OVALO.cada));

interface Reja {
  readonly ancho: number;
  readonly alto: number;
  readonly cantidad?: number;
}

/** Si los aros no se pisan y alcanzan a ser más altos que anchos. */
export const cabenOvalos = ({ ancho, alto, cantidad = cuantosOvalos(ancho) }: Reja) =>
  ancho / cantidad >= OVALO.radio * 2 && alto - PASAMANOS > OVALO.radio * 2;
