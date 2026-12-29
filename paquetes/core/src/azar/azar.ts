/** Da un número entre 0 y 1, sin llegar a 1. Cada llamada sigue la secuencia. */
export type Azar = () => number;

/**
 * Azar que se repite: la misma semilla, uso e id dan siempre la misma secuencia. Como cada decisión
 * tiene la suya, agregar una no cambia las demás.
 */
export function crearAzar(semilla: number, uso: string, id: string): Azar {
  let estado = resumir(`${semilla}|${uso}|${id}`);
  // Mulberry32
  return () => {
    estado = (estado + 0x6d2b79f5) | 0;
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** FNV-1a: convierte un texto en un número. */
function resumir(texto: string): number {
  let suma = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    suma = Math.imul(suma ^ texto.charCodeAt(i), 0x01000193);
  }
  return suma;
}
