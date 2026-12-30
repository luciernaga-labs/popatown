import type { Punto } from '../mapa/proyeccion.ts';
import type { Caja } from './cajas.ts';

/** Metros que una casa se sale de su contorno: el alero, un balcón. */
const SOBRA = 3;

/**
 * Dice si una caja puede verse desde un punto mirando hacia `rumbo` (radianes; 0 es el norte y crece hacia
 * el oriente), con una vista de `abertura` radianes de lado a lado, menos de media vuelta. No mira si algo la
 * tapa. Más cerca que `siempre` metros cuenta aunque quede de espaldas: su sombra sí puede verse.
 */
export function crearALaVista(
  en: Punto,
  rumbo: number,
  abertura: number,
  siempre: number,
): (caja: Caja) => boolean {
  // Hacia adentro de la vista desde cada una de sus dos orillas.
  const orillas = [rumbo - abertura / 2 + Math.PI / 2, rumbo + abertura / 2 - Math.PI / 2].map(
    (hacia) => ({ x: Math.sin(hacia), z: -Math.cos(hacia) }),
  );
  return ({ x0, x1, z0, z1 }) => {
    const lejos = Math.hypot(Math.max(x0 - en.x, 0, en.x - x1), Math.max(z0 - en.z, 0, en.z - z1));
    if (lejos < siempre) return true;
    const puntas = [x0 - SOBRA, x1 + SOBRA].flatMap((x) =>
      [z0 - SOBRA, z1 + SOBRA].map((z) => ({ x: x - en.x, z: z - en.z })),
    );
    return orillas.every((adentro) => puntas.some(({ x, z }) => x * adentro.x + z * adentro.z > 0));
  };
}
