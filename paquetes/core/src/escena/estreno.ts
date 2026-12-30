import type { Material } from 'three';

/**
 * Para lo que solo se ve a ciertas horas. En el primer cuadro hay que dibujarlo aunque no toque, y
 * sale sin color: así la tarjeta arma su programa al cargar y no a mitad del paseo. Se llama antes de
 * cada cuadro y dice si eso ya pasó.
 */
export function crearEstreno(materiales: readonly Material[]): () => boolean {
  let cuadros = 0;
  return () => {
    if (cuadros < 2) {
      cuadros++;
      for (const material of materiales) material.colorWrite = cuadros > 1;
    }
    return cuadros > 1;
  };
}
