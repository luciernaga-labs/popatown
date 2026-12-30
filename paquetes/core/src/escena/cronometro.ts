import type { WebGLRenderer } from 'three';

/**
 * Mide cuánto tarda un trabajo de la tarjeta, en milisegundos. Pedirle algo no espera a que lo haga: con
 * `aFondo` se lee un punto del lienzo, y para responder tiene que terminar lo pendiente.
 */
export function crearCronometro(pintor: WebGLRenderer, aFondo = false) {
  const gl = pintor.getContext();
  const punto = new Uint8Array(4);
  return async (trabajo: () => unknown): Promise<number> => {
    const antes = performance.now();
    await trabajo();
    if (aFondo) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, punto);
    return performance.now() - antes;
  };
}
